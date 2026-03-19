import fs from "node:fs/promises";
import path from "node:path";
import { APP_DIR, CONFIG_FILE, STATE_FILE } from "./constants.js";

async function ensureAppDir(workspaceRoot) {
  const appDir = path.resolve(workspaceRoot, APP_DIR);
  await fs.mkdir(appDir, { recursive: true });
  return appDir;
}

export async function loadJsonOrDefault(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function readConfig(workspaceRoot) {
  const appDir = await ensureAppDir(workspaceRoot);
  const filePath = path.join(appDir, CONFIG_FILE);
  return loadJsonOrDefault(filePath, {});
}

export async function writeConfig(workspaceRoot, value) {
  const appDir = await ensureAppDir(workspaceRoot);
  const filePath = path.join(appDir, CONFIG_FILE);
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function readState(workspaceRoot) {
  const appDir = await ensureAppDir(workspaceRoot);
  const filePath = path.join(appDir, STATE_FILE);
  return loadJsonOrDefault(filePath, { installed: {} });
}

export async function writeState(workspaceRoot, value) {
  const appDir = await ensureAppDir(workspaceRoot);
  const filePath = path.join(appDir, STATE_FILE);
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}
