import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const builtExtractor = join(repoRoot, "extract-markdown-links.mjs");

function gitExecutable(): string {
  return process.env.TS_ONLY_GIT_PATH ?? "git";
}

export function assertExtractorsBuilt(): void {
  execFileSync(process.execPath, [join(repoRoot, "scripts/build-extractors.ts")], {
    cwd: repoRoot,
    stdio: "pipe",
  });
  try {
    execFileSync(
      gitExecutable(),
      [
        "diff",
        "--exit-code",
        "HEAD",
        "--",
        "dist/extractors/extract-markdown-links.mjs",
        "dist/extractors/extract-markdown-links.d.mts",
        "dist/extractors/extract-html-links.mjs",
        "dist/extractors/extract-html-links.d.mts",
      ],
      { cwd: repoRoot, stdio: "pipe" },
    );
  } catch {
    throw new Error(
      "Committed extractor .mjs outputs are out of date. Run `npm run build:extractors` and commit the results.",
    );
  }
}

function isDirectExecution(moduleUrl: string, argvEntry: string | undefined): boolean {
  if (argvEntry === undefined) return false;
  return moduleUrl === pathToFileURL(resolve(argvEntry)).href;
}

if (isDirectExecution(import.meta.url, process.argv[1])) {
  assertExtractorsBuilt();
  process.stdout.write(`Verified ${builtExtractor} is up to date.\n`);
}