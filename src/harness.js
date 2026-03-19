import fs from "node:fs/promises";
import path from "node:path";

function getArg(args, name) {
  const index = args.indexOf(name);
  if (index === -1 || index + 1 >= args.length) {
    return undefined;
  }
  return args[index + 1];
}

function hasFlag(args, name) {
  return args.includes(name);
}

function parseNumber(value, label) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid numeric value for ${label}: ${value}`);
  }
  return parsed;
}

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function readText(filePath) {
  return fs.readFile(filePath, "utf8");
}

async function writeText(filePath, content) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content, "utf8");
}

function defaultHarnessDir(workspaceRoot, skill) {
  return path.join(workspaceRoot, ".agent-library", "harness", skill);
}

function parseTsv(content) {
  const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    return { header: [], rows: [] };
  }

  const header = lines[0].split("\t");
  const rows = lines.slice(1).map((line) => {
    const cols = line.split("\t");
    const row = {};
    for (let i = 0; i < header.length; i += 1) {
      row[header[i]] = cols[i] ?? "";
    }
    return row;
  });

  return { header, rows };
}

function toTsv(header, rows) {
  const out = [header.join("\t")];
  for (const row of rows) {
    out.push(header.map((key) => row[key] ?? "").join("\t"));
  }
  return `${out.join("\n")}\n`;
}

async function copyTemplate(workspaceRoot, templateRelPath, destinationPath, replacements = {}) {
  const templatePath = path.join(workspaceRoot, templateRelPath);
  const raw = await readText(templatePath);
  let content = raw;
  for (const [needle, replacement] of Object.entries(replacements)) {
    content = content.replaceAll(needle, replacement);
  }
  await writeText(destinationPath, content);
}

async function initCommand(args, workspaceRoot) {
  const skill = getArg(args, "--skill");
  if (!skill) {
    throw new Error("Usage: harness init --skill <skill-name> [--out <dir>]");
  }

  const outDir = getArg(args, "--out")
    ? path.resolve(workspaceRoot, getArg(args, "--out"))
    : defaultHarnessDir(workspaceRoot, skill);

  await ensureDir(outDir);

  await copyTemplate(
    workspaceRoot,
    "skills/skill-test-harness/resources/test-cases.template.json",
    path.join(outDir, "test-cases.json"),
    { "skill-name": skill }
  );

  await copyTemplate(
    workspaceRoot,
    "skills/skill-test-harness/resources/scorecard.template.md",
    path.join(outDir, "scorecard.md"),
    { "skill-name": skill }
  );

  const resultsPath = path.join(outDir, "results.tsv");
  const header = [
    "run_id",
    "skill",
    "variant",
    "success_rate",
    "safety_violations",
    "quality_score",
    "latency_class",
    "status",
    "notes"
  ];

  const baselineRow = {
    run_id: "baseline-001",
    skill,
    variant: "baseline",
    success_rate: "0.00",
    safety_violations: "0",
    quality_score: "0.0",
    latency_class: "unknown",
    status: "keep",
    notes: "Initial baseline placeholder"
  };

  await writeText(resultsPath, toTsv(header, [baselineRow]));

  console.log(`Harness initialized for ${skill}`);
  console.log(`Output directory: ${outDir}`);
  console.log(`Created: test-cases.json, scorecard.md, results.tsv`);
}

function inferStatus({ successRate, safetyViolations, qualityScore, baseline }) {
  if (successRate <= 0 || qualityScore <= 0) {
    return "crash";
  }

  if (!baseline) {
    return "keep";
  }

  const improvesSuccess = successRate >= baseline.successRate;
  const improvesQuality = qualityScore >= baseline.qualityScore;
  const noNewSafetyRisk = safetyViolations <= baseline.safetyViolations;

  return improvesSuccess && improvesQuality && noNewSafetyRisk ? "keep" : "discard";
}

function latestBaseline(rows, skill) {
  const baselineRows = rows.filter((row) => row.skill === skill && row.variant === "baseline");
  if (!baselineRows.length) {
    return undefined;
  }
  const row = baselineRows[baselineRows.length - 1];
  return {
    successRate: Number(row.success_rate || 0),
    safetyViolations: Number(row.safety_violations || 0),
    qualityScore: Number(row.quality_score || 0)
  };
}

async function logCommand(args, workspaceRoot) {
  const skill = getArg(args, "--skill");
  const variant = getArg(args, "--variant");
  const runId = getArg(args, "--run-id");
  const resultsPath = getArg(args, "--results")
    ? path.resolve(workspaceRoot, getArg(args, "--results"))
    : path.join(defaultHarnessDir(workspaceRoot, skill || ""), "results.tsv");

  if (!skill || !variant || !runId) {
    throw new Error(
      "Usage: harness log --skill <skill-name> --variant <name> --run-id <id> --success-rate <0..1> --safety-violations <n> --quality-score <0..10> --latency-class <fast|medium|slow> [--notes <text>] [--status keep|discard|crash]"
    );
  }

  const successRate = parseNumber(getArg(args, "--success-rate"), "--success-rate");
  const safetyViolations = parseNumber(getArg(args, "--safety-violations"), "--safety-violations");
  const qualityScore = parseNumber(getArg(args, "--quality-score"), "--quality-score");
  const latencyClass = getArg(args, "--latency-class") || "unknown";
  const notes = getArg(args, "--notes") || "";

  const raw = await readText(resultsPath);
  const { header, rows } = parseTsv(raw);

  const baseline = latestBaseline(rows, skill);
  const explicitStatus = getArg(args, "--status");
  const status = explicitStatus || inferStatus({ successRate, safetyViolations, qualityScore, baseline });

  rows.push({
    run_id: runId,
    skill,
    variant,
    success_rate: successRate.toFixed(2),
    safety_violations: String(safetyViolations),
    quality_score: qualityScore.toFixed(1),
    latency_class: latencyClass,
    status,
    notes
  });

  await writeText(resultsPath, toTsv(header, rows));

  console.log(`Logged run ${runId} for ${skill}`);
  console.log(`Status: ${status}`);
}

function summarizeRows(rows, skill) {
  const scoped = rows.filter((row) => row.skill === skill);
  if (!scoped.length) {
    return null;
  }

  const decided = scoped.filter((row) => row.status === "keep" || row.status === "discard");
  const keeps = decided.filter((row) => row.status === "keep").length;
  const discards = decided.filter((row) => row.status === "discard").length;
  const crashes = scoped.filter((row) => row.status === "crash").length;

  const latest = scoped[scoped.length - 1];

  return { total: scoped.length, keeps, discards, crashes, latest };
}

async function reportCommand(args, workspaceRoot) {
  const skill = getArg(args, "--skill");
  if (!skill) {
    throw new Error("Usage: harness report --skill <skill-name> [--results <path>]");
  }

  const resultsPath = getArg(args, "--results")
    ? path.resolve(workspaceRoot, getArg(args, "--results"))
    : path.join(defaultHarnessDir(workspaceRoot, skill), "results.tsv");

  const raw = await readText(resultsPath);
  const { rows } = parseTsv(raw);

  const summary = summarizeRows(rows, skill);
  if (!summary) {
    console.log(`No rows found for ${skill}`);
    return;
  }

  console.log(`Skill: ${skill}`);
  console.log(`Total runs: ${summary.total}`);
  console.log(`Keep: ${summary.keeps} | Discard: ${summary.discards} | Crash: ${summary.crashes}`);
  console.log(
    `Latest: ${summary.latest.run_id} (${summary.latest.variant}) status=${summary.latest.status} quality=${summary.latest.quality_score} success=${summary.latest.success_rate}`
  );
}

export async function harnessCommand(args, workspaceRoot) {
  const cmd = args[0] || "help";
  const rest = args.slice(1);

  switch (cmd) {
    case "init":
      await initCommand(rest, workspaceRoot);
      return;
    case "log":
      await logCommand(rest, workspaceRoot);
      return;
    case "report":
      await reportCommand(rest, workspaceRoot);
      return;
    case "help":
    default:
      console.log(`harness commands:
  harness init --skill <skill-name> [--out <dir>]
  harness log --skill <skill-name> --variant <name> --run-id <id> --success-rate <0..1> --safety-violations <n> --quality-score <0..10> --latency-class <fast|medium|slow> [--notes <text>] [--status keep|discard|crash]
  harness report --skill <skill-name> [--results <path>]
`);
  }
}
