import { readFileSync, realpathSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkMarkdownFileLinks } from "./index.mjs";

const defaultSkipDirs = ["node_modules", "dist", "coverage", ".git"];

/**
 * @param {import('link-check').LinkCheckOptions & { skipDirectories?: string[] }} [repoConfig]
 */
function buildSkipDirs(repoConfig) {
  const extra = repoConfig?.skipDirectories ?? [];
  return new Set([...defaultSkipDirs, ...extra]);
}

/**
 * @param {import('link-check').LinkCheckOptions & { skipDirectories?: string[] }} [repoConfig]
 */
function linkCheckOptionsFromRepoConfig(repoConfig = {}) {
  const linkCheckOptions = { ...repoConfig };
  delete linkCheckOptions.skipDirectories;
  return linkCheckOptions;
}

/**
 * @param {string} dir
 * @param {string[]} files
 * @param {Set<string>} skipDirs
 */
export function collectMarkdownFiles(dir, files, skipDirs = new Set(defaultSkipDirs)) {
  for (const entry of readdirSync(dir)) {
    if (skipDirs.has(entry)) continue;
    const absolutePath = join(dir, entry);
    const stats = statSync(absolutePath);
    if (stats.isDirectory()) collectMarkdownFiles(absolutePath, files, skipDirs);
    else if (entry.endsWith(".md")) files.push(absolutePath);
  }
}

/**
 * @param {string} cwd
 * @param {import('link-check').LinkCheckOptions & { skipDirectories?: string[] }} [repoConfig]
 */
export async function checkRepositoryMarkdownFiles(cwd, repoConfig = {}) {
  const skipDirs = buildSkipDirs(repoConfig);
  const linkCheckOptions = linkCheckOptionsFromRepoConfig(repoConfig);
  /** @type {string[]} */
  const markdownFiles = [];
  collectMarkdownFiles(cwd, markdownFiles, skipDirs);
  markdownFiles.sort((left, right) => left.localeCompare(right));

  const failures = await Promise.all(
    markdownFiles.map(async (filePath) => {
      try {
        const markdown = readFileSync(filePath, "utf8");
        await checkMarkdownFileLinks(markdown, filePath, linkCheckOptions);
        return undefined;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return `${relative(cwd, filePath)}: ${message}`;
      }
    }),
  );

  return failures.filter((message) => message !== undefined);
}

/**
 * @param {string} metaUrl
 * @param {string} argvEntry
 */
export function isCheckRepoCliEntry(metaUrl, argvEntry) {
  if (argvEntry.length === 0) {
    return false;
  }
  try {
    const entryRealPath = realpathSync(argvEntry);
    const moduleRealPath = realpathSync(fileURLToPath(metaUrl));
    return pathToFileURL(entryRealPath).href === pathToFileURL(moduleRealPath).href;
  } catch {
    return metaUrl === pathToFileURL(argvEntry).href;
  }
}

/**
 * @param {readonly string[]} argv
 * @param {string} [cwd]
 */
export async function runCheckRepoCli(argv, cwd = process.cwd()) {
  const configArgIndex = argv.indexOf("--config");
  const configPath = configArgIndex >= 0 ? argv[configArgIndex + 1] : undefined;
  const repoConfig = configPath ? JSON.parse(readFileSync(configPath, "utf8")) : {};
  const failures = await checkRepositoryMarkdownFiles(cwd, repoConfig);
  for (const message of failures) {
    console.error(message);
  }
  if (failures.length > 0) process.exit(1);
}
