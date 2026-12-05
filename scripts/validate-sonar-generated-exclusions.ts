import { readFileSync } from "node:fs";
import { join } from "node:path";

import { loadTypescriptBuildOutputPaths } from "./check-ts-only.ts";

const SONAR_PROPERTIES_PATH = "sonar-project.properties";
const BUILD_OUTPUT_GLOB = "build/**";
const CPD_ALL_JAVASCRIPT_GLOB = "**/*.js";
const EXTRA_SONAR_GENERATED_PATHS = ["index.d.mts"] as const;

export function sonarGlobForRepoPath(repoRelativePath: string): string {
  return `**/${repoRelativePath}`;
}

/** Globs that keep generated emit out of Sonar analysis (not CPD-only). */
export function expectedSonarAnalysisExclusions(rootDir: string): string[] {
  const paths = [...loadTypescriptBuildOutputPaths(rootDir), ...EXTRA_SONAR_GENERATED_PATHS];
  if (paths.length === 0) {
    return [];
  }
  const globs = new Set<string>([BUILD_OUTPUT_GLOB, CPD_ALL_JAVASCRIPT_GLOB]);
  for (const repoRelativePath of paths) {
    if (repoRelativePath.endsWith(".mjs") || repoRelativePath.endsWith(".d.mts")) {
      globs.add(sonarGlobForRepoPath(repoRelativePath));
    }
  }
  for (const extra of EXTRA_SONAR_GENERATED_PATHS) {
    globs.add(sonarGlobForRepoPath(extra));
  }
  return [...globs].toSorted((a, b) => a.localeCompare(b));
}

/** Globs that keep tsc JavaScript emit from cross-language CPD against src/*.ts. */
export function expectedSonarCpdExclusions(rootDir: string): string[] {
  const paths = loadTypescriptBuildOutputPaths(rootDir);
  if (paths.size === 0) {
    return [];
  }
  const globs = new Set<string>([BUILD_OUTPUT_GLOB, CPD_ALL_JAVASCRIPT_GLOB]);
  for (const repoRelativePath of paths) {
    if (repoRelativePath.endsWith(".mjs")) {
      globs.add(sonarGlobForRepoPath(repoRelativePath));
    }
  }
  for (const extra of EXTRA_SONAR_GENERATED_PATHS) {
    globs.add(sonarGlobForRepoPath(extra));
  }
  return [...globs].toSorted((a, b) => a.localeCompare(b));
}

/** @deprecated Use expectedSonarAnalysisExclusions for tests that expect the analysis set. */
export function expectedGeneratedSonarGlobs(rootDir: string): string[] {
  return expectedSonarAnalysisExclusions(rootDir);
}

function readSonarProperty(propertiesText: string, key: string): string | undefined {
  const prefix = `${key}=`;
  for (const line of propertiesText.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }
  return undefined;
}

function parseCommaList(value: string | undefined): string[] {
  if (value === undefined || value.length === 0) {
    return [];
  }
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function isEnoent(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    Reflect.get(error, "code") === "ENOENT"
  );
}

function readSonarPropertiesText(rootDir: string): string | null {
  const propertiesPath = join(rootDir, SONAR_PROPERTIES_PATH);
  try {
    return readFileSync(propertiesPath, "utf8");
  } catch (error) {
    if (isEnoent(error)) {
      return null;
    }
    throw error;
  }
}

function assertPropertyIncludesGlobs(
  propertiesText: string,
  property: "sonar.exclusions" | "sonar.cpd.exclusions",
  expected: Iterable<string>,
): void {
  const actual = new Set(parseCommaList(readSonarProperty(propertiesText, property)));
  for (const glob of expected) {
    if (!actual.has(glob)) {
      throw new Error(
        `${SONAR_PROPERTIES_PATH} ${property} must include ${glob} for committed TypeScript build outputs`,
      );
    }
  }
}

/** Ensures Sonar skips committed tsc emit in analysis and CPD (mirrors quality/typescript-build-outputs.json). */
export function assertSonarGeneratedExclusions(rootDir: string): void {
  if (loadTypescriptBuildOutputPaths(rootDir).size === 0) {
    return;
  }
  const propertiesText = readSonarPropertiesText(rootDir);
  if (propertiesText === null) {
    return;
  }
  assertPropertyIncludesGlobs(propertiesText, "sonar.exclusions", expectedSonarAnalysisExclusions(rootDir));
  assertPropertyIncludesGlobs(propertiesText, "sonar.cpd.exclusions", expectedSonarCpdExclusions(rootDir));
}