import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const projectPath = join(repoRoot, "tsconfig.build-extractors.json");

function patchShimImport(): void {
  const shimPath = join(repoRoot, "dist/extractors/extract-safe-markdown-shim.mjs");
  const source = readFileSync(shimPath, "utf8");
  const patched = source.replace(
    'from "./build/lib-cjs/safe-markdown-parse.js"',
    'from "../../build/lib-cjs/safe-markdown-parse.js"',
  );
  if (patched === source) {
    throw new Error(
      "Expected dist/extractors/extract-safe-markdown-shim.mjs to import ./build/lib-cjs/safe-markdown-parse.js",
    );
  }
  writeFileSync(shimPath, patched, "utf8");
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
  patchShimImport();
  for (const strayDir of ["build", "src"]) {
    rmSync(join(repoRoot, "dist/extractors", strayDir), { recursive: true, force: true });
  }
  for (const strayName of [
    "extract-safe-markdown-shim.d.ts",
    "extract-safe-markdown-shim.d.mts",
    "safe-markdown-parse.js",
    "safe-markdown-parse.d.ts",
  ]) {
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