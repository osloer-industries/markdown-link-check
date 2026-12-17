import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const JS_EXTENSIONS = [".mjs", ".cjs", ".js", ".jsx", ".d.mts"] as const;
const WALK_SKIP_DIR_NAMES = new Set(["node_modules", "dist", "build", "coverage", ".git"]);

function isJsExtension(fileName: string): boolean {
  return JS_EXTENSIONS.some((suffix) => fileName.endsWith(suffix));
}

export function listJsPathsOnDisk(rootDir: string, relativeDir = "", collected: string[] = []): string[] {
  const absoluteDir = join(rootDir, relativeDir);
  for (const entry of readdirSync(absoluteDir)) {
    const relativePath = relativeDir.length > 0 ? `${relativeDir}/${entry}` : entry;
    const absolutePath = join(rootDir, relativePath);
    const stats = statSync(absolutePath);
    if (stats.isDirectory()) {
      if (WALK_SKIP_DIR_NAMES.has(entry)) continue;
      listJsPathsOnDisk(rootDir, relativePath, collected);
      continue;
    }
    if (isJsExtension(entry)) {
      collected.push(relativePath.replaceAll("\\", "/"));
    }
  }
  return collected;
}