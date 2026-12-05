import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { loadTypescriptBuildOutputPaths } from "./check-ts-only.ts";

const SONAR_PROPERTIES_PATH = "sonar-project.properties";
const BUILD_OUTPUT_GLOB = "build/**";
const EXTRA_SONAR_GENERATED_PATHS = ["index.d.mts"] as const;

export function sonarGlobForRepoPath(repoRelativePath: string): string {
  return `**/${repoRelativePath}`;
}

export function expectedGeneratedSonarGlobs(rootDir: string): string[] {
  const paths = [...loadTypescriptBuildOutputPaths(rootDir), ...EXTRA_SONAR_GENERATED_PATHS];
  const globs: string[] = [];
  let hasBuildOutput = false;
  for (const repoRelativePath of paths) {
    if (repoRelativePath.startsWith("build/")) {
      hasBuildOutput = true;
    } else {
      globs.push(sonarGlobForRepoPath(repoRelativePath));
    }
  }
  if (hasBuildOutput) {
    globs.push(BUILD_OUTPUT_GLOB);
  }
  return globs.toSorted((a, b) => a.localeCompare(b));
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

/** Ensures Sonar skips committed tsc emit in analysis and CPD (mirrors quality/typescript-build-outputs.json). */
export function assertSonarGeneratedExclusions(rootDir: string): void {
  const propertiesPath = join(rootDir, SONAR_PROPERTIES_PATH);
  try {
    statSync(propertiesPath);
  } catch (error) {
    if (isEnoent(error)) {
      return;
    }
    throw error;
  }
  if (loadTypescriptBuildOutputPaths(rootDir).size === 0) {
    return;
  }
  const propertiesText = readFileSync(propertiesPath, "utf8");
  const expected = new Set(expectedGeneratedSonarGlobs(rootDir));

  for (const property of ["sonar.exclusions", "sonar.cpd.exclusions"] as const) {
    const actual = new Set(parseCommaList(readSonarProperty(propertiesText, property)));
    for (const glob of expected) {
      if (!actual.has(glob)) {
        throw new Error(
          `${SONAR_PROPERTIES_PATH} ${property} must include ${glob} for committed TypeScript build outputs`,
        );
      }
    }
  }
}