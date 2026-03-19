#!/usr/bin/env node

import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

function usage() {
  console.log(`Usage:
  node simulate-focus-switch.js [--trigger "Hi Mickey"] [--open <path>] [--log <path>] [--no-open]

Behavior:
  - Transparently waits for typed simulation input.
  - On trigger match, logs the event and optionally opens a visible checklist.
  - Type 'exit' to quit.
`);
}

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function appendEvent(logPath, event) {
  await ensureDir(path.dirname(logPath));
  await fs.appendFile(logPath, `${JSON.stringify(event)}${os.EOL}`, "utf8");
}

function openTarget(targetPath) {
  const resolved = path.resolve(targetPath);

  if (process.platform === "win32") {
    const child = spawn("cmd", ["/c", "start", "", resolved], {
      detached: true,
      stdio: "ignore"
    });
    child.unref();
    return;
  }

  if (process.platform === "darwin") {
    const child = spawn("open", [resolved], { detached: true, stdio: "ignore" });
    child.unref();
    return;
  }

  const child = spawn("xdg-open", [resolved], { detached: true, stdio: "ignore" });
  child.unref();
}

const args = process.argv.slice(2);
if (hasFlag(args, "--help") || hasFlag(args, "-h")) {
  usage();
  process.exit(0);
}

const trigger = (getArg(args, "--trigger") || "Hi Mickey").trim().toLowerCase();
const defaultChecklist = path.join(__dirname, "focus-checklist.md");
const openPath = getArg(args, "--open") || defaultChecklist;
const logPath = getArg(args, "--log") || path.resolve(process.cwd(), ".agent-library", "boss-alert-demo", "events.log");
const shouldOpen = !hasFlag(args, "--no-open");

console.log("Boss Alert Demo - Simulation Mode");
console.log("Opt-in, transparent demo only. No voice capture. No stealth behavior.");
console.log(`Trigger phrase: ${trigger}`);
console.log(`Log file: ${logPath}`);
if (shouldOpen) {
  console.log(`Focus target: ${openPath}`);
}
console.log("Type the trigger phrase exactly, or type 'exit' to quit.");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: "> "
});

rl.prompt();

rl.on("line", async (line) => {
  const value = line.trim();
  const normalized = value.toLowerCase();

  if (normalized === "exit") {
    console.log("Exiting boss-alert simulation.");
    rl.close();
    return;
  }

  if (normalized !== trigger) {
    console.log("No trigger match. Keep typing or type 'exit'.");
    rl.prompt();
    return;
  }

  const event = {
    timestamp: new Date().toISOString(),
    trigger,
    input: value,
    action: shouldOpen ? "open-focus-target" : "log-only",
    openPath: shouldOpen ? path.resolve(openPath) : null
  };

  await appendEvent(logPath, event);

  console.log("Trigger matched.");
  console.log("Focus switch activated.");

  if (shouldOpen) {
    openTarget(openPath);
    console.log("Opened visible focus target.");
  }

  console.log("Event logged. Exiting simulation.");
  rl.close();
});
