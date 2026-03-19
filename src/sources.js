import fs from "node:fs/promises";
import path from "node:path";

async function copyRecursive(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });

  await Promise.all(
    entries.map(async (entry) => {
      const sourcePath = path.join(src, entry.name);
      const targetPath = path.join(dest, entry.name);

      if (entry.isDirectory()) {
        await copyRecursive(sourcePath, targetPath);
      } else {
        await fs.copyFile(sourcePath, targetPath);
      }
    })
  );
}

function toRawGithubUrl(sourceUrl) {
  const blobPattern = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i;
  const match = sourceUrl.match(blobPattern);
  if (!match) {
    return sourceUrl;
  }

  const [, org, repo, branch, filePath] = match;
  return `https://raw.githubusercontent.com/${org}/${repo}/${branch}/${filePath}`;
}

async function downloadText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  }

  return response.text();
}

export async function installFromSource({ sourcePathOrUrl, targetDir }) {
  if (/^https?:\/\//i.test(sourcePathOrUrl)) {
    const rawUrl = toRawGithubUrl(sourcePathOrUrl);
    const content = await downloadText(rawUrl);
    await fs.mkdir(targetDir, { recursive: true });
    const fileName = path.basename(new URL(rawUrl).pathname) || "SKILL.md";
    await fs.writeFile(path.join(targetDir, fileName), content, "utf8");
    return { mode: "url", detail: rawUrl };
  }

  const sourceFile = sourcePathOrUrl;
  const sourceDir = path.dirname(sourceFile);
  await copyRecursive(sourceDir, targetDir);
  return { mode: "local", detail: sourceDir };
}
