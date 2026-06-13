import fs from "node:fs";
import path from "node:path";

export const rootDir = process.cwd();

export function resolvePath(relativePath) {
  return path.join(rootDir, relativePath);
}

export function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(resolvePath(relativePath), "utf8"));
}

export function readFirstJson(relativePaths) {
  for (const relativePath of relativePaths) {
    if (!relativePath) {
      continue;
    }
    if (fs.existsSync(resolvePath(relativePath))) {
      return {
        data: readJson(relativePath),
        path: relativePath,
      };
    }
  }
  throw new Error(`None of these JSON files exist: ${relativePaths.join(", ")}`);
}

export function writeJson(relativePath, data) {
  const fullPath = resolvePath(relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, `${JSON.stringify(data, null, 2)}\n`);
}
