import {
  loadTypescriptBuildOutputPaths,
  readUtf8FileOrNull,
} from "./check-ts-only.ts";

const SONAR_PROPERTIES_PATH = "sonar-project.properties";
const SONARCLOUD_PROPERTIES_PATH = ".sonarcloud.properties";
const BUILD_OUTPUT_GLOB = "build/**";
const CPD_ALL_JAVASCRIPT_GLOB = "**/*.js";
const LIBRARY_SOURCES_GLOB = "src/**";
const EXTRA_SONAR_GENERATED_PATHS = ["index.d.mts"] as const;

export function sonarGlobForRepoPath(repoRelativePath: string): string {
  return `**/${repoRelativePath}`;
}

function buildSonarExclusionGlobs(
  buildOutputPaths: Iterable<string>,
  includeDeclarationEmitPathGlobs: boolean,
): string[] {
  const globs = new Set<string>([LIBRARY_SOURCES_GLOB, BUILD_OUTPUT_GLOB, CPD_ALL_JAVASCRIPT_GLOB]);
  for (const repoRelativePath of buildOutputPaths) {
    const includePath =
      repoRelativePath.endsWith(".mjs") ||
      (includeDeclarationEmitPathGlobs && repoRelativePath.endsWith(".d.mts"));
    if (includePath) {
      globs.add(sonarGlobForRepoPath(repoRelativePath));
    }
  }
  for (const extra of EXTRA_SONAR_GENERATED_PATHS) {
    globs.add(sonarGlobForRepoPath(extra));
  }
  return [...globs].toSorted((a, b) => a.localeCompare(b));
}

export interface SonarExclusionSets {
  readonly analysis: string[];
  readonly cpd: string[];
}

export function expectedSonarExclusionSets(rootDir: string): SonarExclusionSets | null {
  const buildOutputs = loadTypescriptBuildOutputPaths(rootDir);
  if (buildOutputs.size === 0) {
    return null;
  }
  return {
    analysis: buildSonarExclusionGlobs(buildOutputs, true),
    cpd: buildSonarExclusionGlobs(buildOutputs, false),
  };
}

/** Globs that keep generated emit out of Sonar analysis (not CPD-only). */
export function expectedSonarAnalysisExclusions(rootDir: string): string[] {
  return expectedSonarExclusionSets(rootDir)?.analysis ?? [];
}

/** Globs that keep tsc JavaScript emit from cross-language CPD against src/*.ts. */
export function expectedSonarCpdExclusions(rootDir: string): string[] {
  return expectedSonarExclusionSets(rootDir)?.cpd ?? [];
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

function sonarPropertyValuesMatch(
  leftText: string,
  rightText: string,
  property: "sonar.sources" | "sonar.exclusions" | "sonar.cpd.exclusions",
): boolean {
  const left = parseCommaList(readSonarProperty(leftText, property));
  const right = parseCommaList(readSonarProperty(rightText, property));
  if (left.length !== right.length) {
    return false;
  }
  const leftSorted = left.toSorted((a, b) => a.localeCompare(b));
  const rightSorted = right.toSorted((a, b) => a.localeCompare(b));
  return leftSorted.every((entry, index) => entry === rightSorted[index]);
}

function assertPropertyIncludesGlobs(
  propertiesRelativePath: string,
  propertiesText: string,
  property: "sonar.exclusions" | "sonar.cpd.exclusions",
  expected: Iterable<string>,
): void {
  const actual = new Set(parseCommaList(readSonarProperty(propertiesText, property)));
  for (const glob of expected) {
    if (!actual.has(glob)) {
      throw new Error(
        `${propertiesRelativePath} ${property} must include ${glob} for committed TypeScript build outputs`,
      );
    }
  }
}

function assertLibrarySourcesOmittedFromSonarSources(
  propertiesRelativePath: string,
  propertiesText: string,
): void {
  const sources = parseCommaList(readSonarProperty(propertiesText, "sonar.sources"));
  for (const entry of sources) {
    const normalized = entry.replace(/\/$/, "");
    if (normalized === "src" || normalized.endsWith("/src")) {
      throw new Error(
        `${propertiesRelativePath} sonar.sources must not list ${entry} while committed TypeScript emit is present; library coverage uses eslint, jscpd, and tests`,
      );
    }
  }
}

function assertSonarScopeProperties(
  propertiesRelativePath: string,
  propertiesText: string,
  exclusionSets: SonarExclusionSets,
): void {
  assertLibrarySourcesOmittedFromSonarSources(propertiesRelativePath, propertiesText);
  assertPropertyIncludesGlobs(
    propertiesRelativePath,
    propertiesText,
    "sonar.exclusions",
    exclusionSets.analysis,
  );
  assertPropertyIncludesGlobs(
    propertiesRelativePath,
    propertiesText,
    "sonar.cpd.exclusions",
    exclusionSets.cpd,
  );
}

/** Ensures Sonar skips committed tsc emit in analysis and CPD (mirrors quality/typescript-build-outputs.json). */
export function assertSonarGeneratedExclusions(rootDir: string): void {
  const exclusionSets = expectedSonarExclusionSets(rootDir);
  if (exclusionSets === null) {
    return;
  }
  const propertiesText = readUtf8FileOrNull(rootDir, SONAR_PROPERTIES_PATH);
  if (propertiesText === null) {
    return;
  }
  assertSonarScopeProperties(SONAR_PROPERTIES_PATH, propertiesText, exclusionSets);

  const sonarcloudText = readUtf8FileOrNull(rootDir, SONARCLOUD_PROPERTIES_PATH);
  if (sonarcloudText === null) {
    throw new Error(
      `${SONARCLOUD_PROPERTIES_PATH} is required while committed TypeScript emit exists; SonarCloud automatic analysis ignores ${SONAR_PROPERTIES_PATH}`,
    );
  }
  assertSonarScopeProperties(SONARCLOUD_PROPERTIES_PATH, sonarcloudText, exclusionSets);
  for (const property of ["sonar.sources", "sonar.exclusions", "sonar.cpd.exclusions"] as const) {
    if (!sonarPropertyValuesMatch(propertiesText, sonarcloudText, property)) {
      throw new Error(
        `${SONAR_PROPERTIES_PATH} and ${SONARCLOUD_PROPERTIES_PATH} must match for ${property} (automatic vs CI analysis)`,
      );
    }
  }
}