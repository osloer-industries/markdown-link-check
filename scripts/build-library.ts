import { execFileSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildExtractors } from "./build-extractors.ts";

const repoRoot = join(fileURLToPath(new URL("../", import.meta.url)));

const CJS_OUT = join(repoRoot, "build/lib-cjs");
const ESM_OUT = join(repoRoot, "build/lib-esm");
const TYPESCRIPT_BUILD_OUTPUTS_PATH = join(repoRoot, "quality/typescript-build-outputs.json");

const ROOT_ENTRY_STUB = "index.js";
const CLI_ENTRY_STUB = "markdown-link-check.js";

/** Former root copies of tsc emit; removed when artifacts live under build/lib-cjs/. */
const LEGACY_ROOT_CJS_ARTIFACTS = [
  "api-types.js",
  "apply-loaded-config.js",
  "cli-require.js",
  "junit-state.js",
  "link-check-mapper.js",
  "parse-loaded-config.js",
] as const;

function runTsc(project: string): void {
  execFileSync(process.execPath, [join(repoRoot, "node_modules/typescript/bin/tsc"), "-p", project], {
    cwd: repoRoot,
    stdio: "inherit",
  });
}

function removeLegacyRootCjsCopies(): void {
  for (const fileName of LEGACY_ROOT_CJS_ARTIFACTS) {
    const target = join(repoRoot, fileName);
    if (existsSync(target)) {
      unlinkSync(target);
    }
  }
}

function writeRootEntryStubs(): void {
  const indexStubPath = join(repoRoot, ROOT_ENTRY_STUB);
  writeFileSync(indexStubPath, "module.exports = require('./build/lib-cjs/index.js');\n", "utf8");

  const cliStubPath = join(repoRoot, CLI_ENTRY_STUB);
  writeFileSync(
    cliStubPath,
    "#!/usr/bin/env node\nrequire('./build/lib-cjs/markdown-link-check.js');\n",
    "utf8",
  );
  chmodSync(cliStubPath, 0o755);
}

function syncTypescriptBuildOutputsManifest(): void {
  const paths: string[] = [];
  for (const fileName of readdirSync(CJS_OUT).toSorted((a, b) => a.localeCompare(b))) {
    if (fileName.endsWith(".js")) {
      paths.push(`build/lib-cjs/${fileName}`);
    }
  }
  paths.push(ROOT_ENTRY_STUB, CLI_ENTRY_STUB, "index.mjs");
  const manifest = { version: 1 as const, paths };
  writeFileSync(TYPESCRIPT_BUILD_OUTPUTS_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

function copyEsmEmitToRoot(replaceExistingTarget: boolean): void {
  const emitted = join(ESM_OUT, "repo-link-api.mjs");
  const target = join(repoRoot, "index.mjs");
  if (!existsSync(emitted)) {
    throw new Error(`Expected ${emitted} after ESM build`);
  }
  if (replaceExistingTarget && existsSync(target)) {
    unlinkSync(target);
  }
  let emittedSource = readFileSync(emitted, "utf8");
  const patched = emittedSource.replace(
    'from "../dist/extractors/extract-markdown-links.mjs"',
    'from "./dist/extractors/extract-markdown-links.mjs"',
  );
  if (patched === emittedSource) {
    throw new Error(
      "Expected build/lib-esm/repo-link-api.mjs to import ../dist/extractors/extract-markdown-links.mjs",
    );
  }
  writeFileSync(target, patched, "utf8");

  const emittedTypes = join(ESM_OUT, "repo-link-api.d.mts");
  const typesTarget = join(repoRoot, "index.d.mts");
  if (!existsSync(emittedTypes)) {
    throw new Error(`Expected ${emittedTypes} after ESM build`);
  }
  copyFileSync(emittedTypes, typesTarget);
}

function publishEsmArtifact(): void {
  copyEsmEmitToRoot(false);
}

function runBuildLibraryCli(): void {
  mkdirSync(CJS_OUT, { recursive: true });
  mkdirSync(ESM_OUT, { recursive: true });
  runTsc("tsconfig.build.cjs.json");
  buildExtractors();
  runTsc("tsconfig.build.esm.json");
  removeLegacyRootCjsCopies();
  writeRootEntryStubs();
  publishEsmArtifact();
  syncTypescriptBuildOutputsManifest();
}

function finalizeEsmOutput(): void {
  copyEsmEmitToRoot(true);
}

const isMain =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === join(process.argv[1]);

if (isMain) {
  runBuildLibraryCli();
}

export { finalizeEsmOutput, runBuildLibraryCli, runTsc };