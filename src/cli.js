#!/usr/bin/env node
import process from "node:process";
import path from "node:path";
import {
  installCommand,
  listCommand,
  searchCommand,
  useCommand,
  syncCommand,
  helpCommand
} from "./commands.js";
import { harnessCommand } from "./harness.js";

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] || "help";
  const rest = args.slice(1);
  const workspaceRoot = process.cwd();

  switch (cmd) {
    case "install":
      await installCommand(rest, workspaceRoot);
      return;
    case "list":
      await listCommand(rest, workspaceRoot);
      return;
    case "search":
      await searchCommand(rest, workspaceRoot);
      return;
    case "use":
      await useCommand(rest, workspaceRoot);
      return;
    case "sync":
      await syncCommand(rest, workspaceRoot);
      return;
    case "harness":
      await harnessCommand(rest, workspaceRoot);
      return;
    case "help":
    default:
      helpCommand();
  }
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
