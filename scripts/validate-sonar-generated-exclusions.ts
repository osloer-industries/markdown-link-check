import {
  loadTypescriptBuildOutputPaths,
  readUtf8FileOrNull,
} from "./check-ts-only.ts";

const SONAR_PROPERTIES_PATH = "sonar-project.properties";
const SONARCLOUD_PROPERTIES_PATH = ".sonarcloud.properties";

/** Source roots Sonar analyzes (generated root stubs and build/ are omitted). */
export const EXPECTED_SONAR_SOURCES = [
  "check-repo.mjs",
  "check-repo-cli.mjs",
  "scripts",
  "src",
] as const;

/** Baseline analysis exclusions; no library or emit escape hatches. */
export const EXPECTED_SONAR_EXCLUSIONS = ["**/node_modules/**", "**/test/**"] as const;

const FORBIDDEN_EXCLUSION_GLOBS = [
  "src/**",
  "build/**",
  "**/*.js",
  "**/index.d.mts",
  "**/index.mjs",
  "**/*.test.ts",
] as const;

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

function sortedListsMatch(left: string[], right: readonly string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  const leftSorted = left.toSorted((a, b) => a.localeCompare(b));
  const rightSorted = [...right].toSorted((a, b) => a.localeCompare(b));
  return leftSorted.every((entry, index) => entry === rightSorted[index]);
}

function sonarPropertyValuesMatch(
  leftText: string,
  rightText: string,
  property: "sonar.sources" | "sonar.exclusions",
): boolean {
  const left = parseCommaList(readSonarProperty(leftText, property));
  const right = parseCommaList(readSonarProperty(rightText, property));
  return sortedListsMatch(left, right);
}

function assertSourcesAndExclusions(
  propertiesRelativePath: string,
  propertiesText: string,
  buildOutputs: ReadonlySet<string>,
): void {
  const sources = parseCommaList(readSonarProperty(propertiesText, "sonar.sources"));
  if (!sortedListsMatch(sources, EXPECTED_SONAR_SOURCES)) {
    throw new Error(
      `${propertiesRelativePath} sonar.sources must be ${[...EXPECTED_SONAR_SOURCES].join(",")} (committed emit stays out of sources); got ${sources.join(",")}`,
    );
  }

  for (const path of buildOutputs) {
    if (sources.includes(path)) {
      throw new Error(`${propertiesRelativePath} sonar.sources must not list committed build output ${path}`);
    }
    const parent = path.includes("/") ? path.slice(0, path.indexOf("/")) : path;
    if (sources.includes(parent) && parent !== "scripts" && parent !== "src") {
      throw new Error(
        `${propertiesRelativePath} sonar.sources must not include directory ${parent} that contains committed emit ${path}`,
      );
    }
  }

  const exclusions = parseCommaList(readSonarProperty(propertiesText, "sonar.exclusions"));
  if (!sortedListsMatch(exclusions, EXPECTED_SONAR_EXCLUSIONS)) {
    throw new Error(
      `${propertiesRelativePath} sonar.exclusions must stay ${[...EXPECTED_SONAR_EXCLUSIONS].join(",")}; got ${exclusions.join(",")}`,
    );
  }

  for (const forbidden of FORBIDDEN_EXCLUSION_GLOBS) {
    if (exclusions.includes(forbidden)) {
      throw new Error(
        `${propertiesRelativePath} sonar.exclusions must not include ${forbidden} (scope sources instead of excluding library or emit)`,
      );
    }
  }

  const cpdExclusions = readSonarProperty(propertiesText, "sonar.cpd.exclusions");
  if (cpdExclusions !== undefined && cpdExclusions.trim().length > 0) {
    throw new Error(
      `${propertiesRelativePath} must not set sonar.cpd.exclusions; committed emit is omitted from sonar.sources`,
    );
  }
}

/** Keeps Sonar scoped to TypeScript sources while committed tsc emit stays out of analysis. */
export function assertSonarGeneratedExclusions(rootDir: string): void {
  const buildOutputs = loadTypescriptBuildOutputPaths(rootDir);
  if (buildOutputs.size === 0) {
    return;
  }

  const propertiesText = readUtf8FileOrNull(rootDir, SONAR_PROPERTIES_PATH);
  if (propertiesText === null) {
    return;
  }
  assertSourcesAndExclusions(SONAR_PROPERTIES_PATH, propertiesText, buildOutputs);

  const sonarcloudText = readUtf8FileOrNull(rootDir, SONARCLOUD_PROPERTIES_PATH);
  if (sonarcloudText === null) {
    throw new Error(
      `${SONARCLOUD_PROPERTIES_PATH} is required while committed TypeScript emit exists; SonarCloud automatic analysis ignores ${SONAR_PROPERTIES_PATH}`,
    );
  }
  assertSourcesAndExclusions(SONARCLOUD_PROPERTIES_PATH, sonarcloudText, buildOutputs);
  for (const property of ["sonar.sources", "sonar.exclusions"] as const) {
    if (!sonarPropertyValuesMatch(propertiesText, sonarcloudText, property)) {
      throw new Error(
        `${SONAR_PROPERTIES_PATH} and ${SONARCLOUD_PROPERTIES_PATH} must match for ${property} (automatic vs CI analysis)`,
      );
    }
  }
}