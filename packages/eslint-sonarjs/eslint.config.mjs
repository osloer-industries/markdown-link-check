// Tooling rationale: ADR 0009 (../../docs/adr/0009-tooling-and-quality-gate-stack.md)
import path from "node:path";
import { fileURLToPath } from "node:url";

import tsParser from "@typescript-eslint/parser";
import sonarjs from "eslint-plugin-sonarjs";

import { buildSonarjsFlatRules } from "./sonarjs-rules.mjs";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const recommended = sonarjs.configs.recommended;
const sonarRules = buildSonarjsFlatRules();

const libraryTs = ["extract-markdown-links.mts", "extract-html-links.mts", "extract-safe-markdown-shim.mts"];
const libraryJs = ["index.mjs", "check-repo.mjs", "check-repo-cli.mjs"];
const tsFiles = [
  "scripts/**/*.ts",
  "scripts/dependency-cruiser.ts",
  "scripts/knip.config.ts",
  "scripts/vitest.config.ts",
  ...libraryTs,
];
const jsFiles = ["scripts/**/*.mjs", "packages/**/*.mjs", ...libraryJs];

const extractorTs = [
  "extract-markdown-links.mts",
  "extract-html-links.mts",
  "extract-safe-markdown-shim.mts",
];

export default [
  {
    ignores: ["dist/**", "coverage/**", "node_modules/**"],
  },
  {
    name: "sonarjs/shift-left-extractors",
    files: extractorTs,
    plugins: recommended.plugins,
    rules: sonarRules,
    settings: recommended.settings ?? {},
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: [path.join(repoRoot, "tsconfig.extractors.json")],
        tsconfigRootDir: repoRoot,
      },
    },
  },
  {
    name: "sonarjs/shift-left-ts",
    files: tsFiles.filter((file) => !extractorTs.includes(file)),
    plugins: recommended.plugins,
    rules: sonarRules,
    settings: recommended.settings ?? {},
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: repoRoot,
      },
    },
  },
  {
    name: "sonarjs/shift-left-js",
    files: jsFiles,
    plugins: recommended.plugins,
    rules: sonarRules,
    settings: recommended.settings ?? {},
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
    },
  },
];
