#!/usr/bin/env node
/**
 * git-standup.js
 * Generate a daily standup summary from recent git commits.
 *
 * Options:
 *   --since <date>     Commits since this date (default: "yesterday"). Passed directly to git log.
 *   --author <email>   Filter by author email (default: git config user.email).
 *   --all-authors      Include commits from all authors (skips author filter).
 *   --format <type>    Output format: markdown (default) or text.
 *   --output <mode>    Where to send the result: console (default), clipboard, or file.
 *   --file <path>      File path when --output=file (default: standup.md).
 */

import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";

function getArg(args, name) {
  const idx = args.indexOf(name);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : undefined;
}

function hasFlag(args, name) {
  return args.includes(name);
}

const args = process.argv.slice(2);

const since = getArg(args, "--since") || "yesterday";
const authorArg = getArg(args, "--author");
const format = getArg(args, "--format") || "markdown";
const outputMode = getArg(args, "--output") || "console";
const outputFile = getArg(args, "--file") || "standup.md";
const allAuthors = hasFlag(args, "--all-authors");

// Guard: verify git is available
try {
  execSync("git --version", { stdio: "ignore" });
} catch {
  console.error("Error: git is not installed or not in PATH.");
  process.exit(1);
}

// Resolve author filter
let author = authorArg;
if (!author && !allAuthors) {
  try {
    author = execSync("git config user.email", { encoding: "utf8" }).trim();
  } catch {
    // No default configured; fall back to all authors
  }
}

// Build and run git log
const gitLogParts = [
  "git log",
  `--since="${since}"`,
  "--pretty=format:%ad|%s",
  "--date=short",
  author ? `--author="${author}"` : null,
].filter(Boolean);

let rawOutput;
try {
  rawOutput = execSync(gitLogParts.join(" "), { encoding: "utf8" });
} catch {
  console.error("Error: git log failed. Is this a git repository?");
  process.exit(1);
}

// Parse output lines
const lines = rawOutput.trim().split("\n").filter(Boolean);

if (lines.length === 0) {
  const who = allAuthors ? "anyone" : (author || "you");
  console.log(`No commits found since "${since}" by ${who}.`);
  process.exit(0);
}

// Group commits by date
const byDate = new Map();
for (const line of lines) {
  const pipeIdx = line.indexOf("|");
  const date = line.slice(0, pipeIdx);
  const message = line.slice(pipeIdx + 1);
  if (!byDate.has(date)) byDate.set(date, []);
  byDate.get(date).push(message);
}

// Format output
let result = "";
if (format === "markdown") {
  for (const [date, messages] of byDate) {
    result += `### ${date}\n\n`;
    for (const msg of messages) {
      result += `- ${msg}\n`;
    }
    result += "\n";
  }
} else {
  for (const [date, messages] of byDate) {
    result += `${date}:\n`;
    for (const msg of messages) {
      result += `  * ${msg}\n`;
    }
  }
}

// Deliver output
if (outputMode === "clipboard") {
  try {
    if (process.platform === "win32") {
      execSync(`echo ${result} | clip`);
    } else if (process.platform === "darwin") {
      execSync(`echo ${result} | pbcopy`);
    } else {
      execSync(`echo ${result} | xclip -selection clipboard`);
    }
    console.log("Standup summary copied to clipboard.");
  } catch {
    console.warn("Warning: clipboard copy failed. Printing to console instead.");
    process.stdout.write(result);
  }
} else if (outputMode === "file") {
  writeFileSync(outputFile, result, "utf8");
  console.log(`Standup summary written to ${outputFile}.`);
} else {
  process.stdout.write(result);
}
