import os from "node:os";
import path from "node:path";

export function expandHome(inputPath) {
  if (!inputPath) {
    return inputPath;
  }

  if (inputPath.startsWith("~/") || inputPath === "~") {
    return path.join(os.homedir(), inputPath.slice(2));
  }

  return inputPath;
}

export function resolveTargetPath(profilePath, workspaceRoot) {
  const expanded = expandHome(profilePath);
  if (path.isAbsolute(expanded)) {
    return expanded;
  }

  return path.resolve(workspaceRoot, expanded);
}

export function resolveCatalogPath(catalogArg, workspaceRoot) {
  if (!catalogArg) {
    return path.resolve(workspaceRoot, "library.yaml");
  }

  const expanded = expandHome(catalogArg);
  if (path.isAbsolute(expanded)) {
    return expanded;
  }

  return path.resolve(workspaceRoot, expanded);
}
