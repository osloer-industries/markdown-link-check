import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const projectPath = join(repoRoot, "tsconfig.build-extractors.json");

function patchExtractorPackageImports(): void {
  const htmlExtractorPath = join(repoRoot, "dist/extractors/extract-html-links.mjs");
  const htmlSource = readFileSync(htmlExtractorPath, "utf8");
  const patchedHtml = htmlSource.replace(
    'from "./safe-markdown-parse.js"',
    'from "../../safe-markdown-parse.js"',
  );
  if (patchedHtml === htmlSource) {
    throw new Error("Expected dist/extractors/extract-html-links.mjs to import safe-markdown-parse.js");
  }
  writeFileSync(htmlExtractorPath, patchedHtml, "utf8");
}

export function buildExtractors(): void {
  execFileSync(
    process.execPath,
    [
      join(repoRoot, "node_modules/typescript/bin/tsc"),
      "--project",
      projectPath,
    ],
    { cwd: repoRoot, stdio: "pipe" },
  );
  patchExtractorPackageImports();
  for (const strayName of ["safe-markdown-parse.js", "safe-markdown-parse.d.ts"]) {
    rmSync(join(repoRoot, "dist/extractors", strayName), { force: true });
  }
}

function isDirectExecution(moduleUrl: string, argvEntry: string | undefined): boolean {
  if (argvEntry === undefined) return false;
  return moduleUrl === pathToFileURL(resolve(argvEntry)).href;
}

if (isDirectExecution(import.meta.url, process.argv[1])) {
  buildExtractors();
}