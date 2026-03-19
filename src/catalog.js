import fs from "node:fs/promises";
import path from "node:path";
import yaml from "js-yaml";

export async function loadCatalog(catalogPath) {
  const raw = await fs.readFile(catalogPath, "utf8");
  const parsed = yaml.load(raw);
  if (!parsed || !parsed.library || !parsed.default_profiles) {
    throw new Error("Invalid catalog format: expected default_profiles and library sections");
  }
  return parsed;
}

export function getAllEntries(catalog) {
  const skills = (catalog.library.skills || []).map((x) => ({ ...x, type: "skill" }));
  const agents = (catalog.library.agents || []).map((x) => ({ ...x, type: "agent" }));
  const prompts = (catalog.library.prompts || []).map((x) => ({ ...x, type: "prompt" }));
  return [...skills, ...agents, ...prompts];
}

export function findEntry(catalog, nameOrKeyword) {
  const needle = String(nameOrKeyword || "").toLowerCase();
  const entries = getAllEntries(catalog);

  const exact = entries.find((entry) => entry.name.toLowerCase() === needle);
  if (exact) {
    return [exact];
  }

  return entries.filter((entry) => {
    const hay = `${entry.name} ${entry.description || ""}`.toLowerCase();
    return hay.includes(needle);
  });
}

export function resolveSourcePath(source, catalogPath) {
  if (!source) {
    throw new Error("Catalog entry is missing source");
  }

  if (/^https?:\/\//i.test(source)) {
    return source;
  }

  const catalogDir = path.dirname(catalogPath);
  return path.resolve(catalogDir, source);
}
