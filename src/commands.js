import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_PROFILE, PROFILE_KEYS } from "./profiles.js";
import { loadCatalog, getAllEntries, findEntry, resolveSourcePath } from "./catalog.js";
import { resolveCatalogPath, resolveTargetPath } from "./paths.js";
import { readConfig, writeConfig, readState, writeState } from "./storage.js";
import { installFromSource } from "./sources.js";

function getArg(args, name) {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) {
    return undefined;
  }
  return args[idx + 1];
}

function getActiveProfile(args, config) {
  const profileArg = getArg(args, "--profile");
  if (profileArg) {
    return profileArg;
  }
  return config.profile || DEFAULT_PROFILE;
}

function assertProfileExists(catalog, profile) {
  if (!catalog.default_profiles[profile]) {
    throw new Error(
      `Unknown profile '${profile}'. Valid: ${Object.keys(catalog.default_profiles).join(", ")}`
    );
  }
}

export async function installCommand(args, workspaceRoot) {
  const catalogPath = resolveCatalogPath(getArg(args, "--catalog"), workspaceRoot);
  const catalog = await loadCatalog(catalogPath);

  const profile = getArg(args, "--profile") || DEFAULT_PROFILE;
  assertProfileExists(catalog, profile);

  const targetPath = resolveTargetPath(catalog.default_profiles[profile].path, workspaceRoot);
  await fs.mkdir(targetPath, { recursive: true });

  await writeConfig(workspaceRoot, {
    catalogPath,
    profile,
    installedAt: new Date().toISOString()
  });

  console.log(`Installed library config.`);
  console.log(`Catalog: ${catalogPath}`);
  console.log(`Profile: ${profile}`);
  console.log(`Target directory: ${targetPath}`);
}

export async function listCommand(args, workspaceRoot) {
  const config = await readConfig(workspaceRoot);
  const catalogPath = resolveCatalogPath(getArg(args, "--catalog") || config.catalogPath, workspaceRoot);
  const catalog = await loadCatalog(catalogPath);
  const state = await readState(workspaceRoot);

  const entries = getAllEntries(catalog);
  if (entries.length === 0) {
    console.log("No entries in catalog.");
    return;
  }

  const rows = entries.map((entry) => {
    const status = state.installed[entry.name] ? "installed" : "not-installed";
    return `${entry.type.padEnd(7)} ${entry.name.padEnd(20)} ${status.padEnd(14)} ${entry.description || ""}`;
  });

  console.log("TYPE    NAME                 STATUS         DESCRIPTION");
  console.log("---------------------------------------------------------------");
  for (const row of rows) {
    console.log(row);
  }
}

export async function searchCommand(args, workspaceRoot) {
  const keyword = args[0];
  if (!keyword) {
    throw new Error("Usage: search <keyword>");
  }

  const config = await readConfig(workspaceRoot);
  const catalogPath = resolveCatalogPath(getArg(args, "--catalog") || config.catalogPath, workspaceRoot);
  const catalog = await loadCatalog(catalogPath);

  const matches = findEntry(catalog, keyword);
  if (!matches.length) {
    console.log(`No matches for '${keyword}'.`);
    return;
  }

  for (const match of matches) {
    console.log(`- [${match.type}] ${match.name}: ${match.description || ""}`);
  }
}

async function installEntry(entry, catalog, catalogPath, targetRoot, state) {
  const requires = entry.requires || [];
  for (const dep of requires) {
    const [depType, depName] = String(dep).split(":");
    if (!depType || !depName) {
      continue;
    }

    if (state.installed[depName]) {
      continue;
    }

    const depMatches = findEntry(catalog, depName).filter((x) => x.type === depType);
    if (!depMatches.length) {
      throw new Error(`Missing dependency in catalog: ${dep}`);
    }
    await installEntry(depMatches[0], catalog, catalogPath, targetRoot, state);
  }

  const sourcePathOrUrl = resolveSourcePath(entry.source, catalogPath);
  const targetDir = path.join(targetRoot, entry.name);
  const result = await installFromSource({ sourcePathOrUrl, targetDir });

  state.installed[entry.name] = {
    type: entry.type,
    source: entry.source,
    installedAt: new Date().toISOString(),
    mode: result.mode,
    detail: result.detail
  };

  console.log(`Installed ${entry.type}:${entry.name} -> ${targetDir}`);
}

export async function useCommand(args, workspaceRoot) {
  const name = args[0];
  if (!name) {
    throw new Error("Usage: use <name>");
  }

  const config = await readConfig(workspaceRoot);
  const catalogPath = resolveCatalogPath(getArg(args, "--catalog") || config.catalogPath, workspaceRoot);
  const catalog = await loadCatalog(catalogPath);

  const profile = getActiveProfile(args, config);
  assertProfileExists(catalog, profile);
  const targetRoot = resolveTargetPath(catalog.default_profiles[profile].path, workspaceRoot);
  await fs.mkdir(targetRoot, { recursive: true });

  const state = await readState(workspaceRoot);
  const matches = findEntry(catalog, name);

  if (!matches.length) {
    throw new Error(`No catalog entry found for '${name}'.`);
  }

  await installEntry(matches[0], catalog, catalogPath, targetRoot, state);
  await writeState(workspaceRoot, state);
}

export async function syncCommand(args, workspaceRoot) {
  const config = await readConfig(workspaceRoot);
  const catalogPath = resolveCatalogPath(getArg(args, "--catalog") || config.catalogPath, workspaceRoot);
  const catalog = await loadCatalog(catalogPath);

  const profile = getActiveProfile(args, config);
  assertProfileExists(catalog, profile);

  const targetRoot = resolveTargetPath(catalog.default_profiles[profile].path, workspaceRoot);
  await fs.mkdir(targetRoot, { recursive: true });

  const state = await readState(workspaceRoot);
  const names = Object.keys(state.installed);
  if (!names.length) {
    console.log("No installed entries to sync.");
    return;
  }

  const staleNames = [];

  for (const name of names) {
    const match = findEntry(catalog, name).find((x) => x.name === name);
    if (!match) {
      staleNames.push(name);
      console.log(`Pruning ${name}; not found in catalog anymore.`);
      continue;
    }

    const sourcePathOrUrl = resolveSourcePath(match.source, catalogPath);
    const targetDir = path.join(targetRoot, match.name);
    const result = await installFromSource({ sourcePathOrUrl, targetDir });

    state.installed[name] = {
      ...state.installed[name],
      syncedAt: new Date().toISOString(),
      mode: result.mode,
      detail: result.detail
    };

    console.log(`Synced ${match.type}:${name}`);
  }

  for (const staleName of staleNames) {
    delete state.installed[staleName];
  }

  await writeState(workspaceRoot, state);
}

export function helpCommand() {
  console.log(`agent-library commands:
  install [--profile <profile>] [--catalog <path>]
  list [--catalog <path>]
  search <keyword> [--catalog <path>]
  use <name> [--profile <profile>] [--catalog <path>]
  sync [--profile <profile>] [--catalog <path>]
  harness <init|log|report> [...args]

profiles:
  ${PROFILE_KEYS.join("\n  ")}
`);
}
