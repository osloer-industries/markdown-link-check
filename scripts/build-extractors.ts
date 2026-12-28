import * as esbuild from "esbuild";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

async function bundleExtractor(
  entry: string,
  outfile: string,
): Promise<void> {
  await esbuild.build({
    entryPoints: [join(repoRoot, entry)],
    outfile: join(repoRoot, outfile),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node24",
    packages: "external",
    allowOverwrite: true,
  });
}

export async function buildExtractors(): Promise<void> {
  await bundleExtractor("extract-markdown-links.mts", "extract-markdown-links.mjs");
}

function isDirectExecution(moduleUrl: string, argvEntry: string | undefined): boolean {
  if (argvEntry === undefined) return false;
  return moduleUrl === pathToFileURL(resolve(argvEntry)).href;
}

if (isDirectExecution(import.meta.url, process.argv[1])) {
  await buildExtractors();
}