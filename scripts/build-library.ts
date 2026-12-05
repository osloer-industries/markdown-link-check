import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(fileURLToPath(new URL("../", import.meta.url)));

const CJS_OUT = join(repoRoot, "build/lib-cjs");
const ESM_OUT = join(repoRoot, "build/lib-esm");

function runTsc(project: string): void {
  execFileSync(process.execPath, [join(repoRoot, "node_modules/typescript/bin/tsc"), "-p", project], {
    cwd: repoRoot,
    stdio: "inherit",
  });
}

const CLI_ENTRY = "markdown-link-check.js";

function publishCjsArtifacts(): void {
  for (const fileName of readdirSync(CJS_OUT)) {
    if (!fileName.endsWith(".js")) {
      continue;
    }
    const source = join(CJS_OUT, fileName);
    const target = join(repoRoot, fileName);
    copyFileSync(source, target);
    if (fileName === CLI_ENTRY) {
      chmodSync(target, 0o755);
    }
  }
}

function publishEsmArtifact(): void {
  const emitted = join(ESM_OUT, "repo-link-api.mjs");
  const target = join(repoRoot, "index.mjs");
  if (!existsSync(emitted)) {
    throw new Error(`Expected ${emitted} after ESM build`);
  }
  copyFileSync(emitted, target);
}

function runBuildLibraryCli(): void {
  mkdirSync(CJS_OUT, { recursive: true });
  mkdirSync(ESM_OUT, { recursive: true });
  runTsc("tsconfig.build.cjs.json");
  runTsc("tsconfig.build.esm.json");
  publishCjsArtifacts();
  publishEsmArtifact();
}

function finalizeEsmOutput(): void {
  const emitted = join(ESM_OUT, "repo-link-api.mjs");
  const target = join(repoRoot, "index.mjs");
  if (!existsSync(emitted)) {
    throw new Error(`Expected ${emitted} after ESM build`);
  }
  if (existsSync(target)) {
    unlinkSync(target);
  }
  copyFileSync(emitted, target);
}

const isMain =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === join(process.argv[1]);

if (isMain) {
  runBuildLibraryCli();
}

export { finalizeEsmOutput, runBuildLibraryCli, runTsc };