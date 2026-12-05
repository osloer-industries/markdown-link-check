import type { KnipConfig } from "knip";

const config: KnipConfig = {
  "dependency-cruiser": true,
  ignoreDependencies: ["commander", "needle", "proxy-agent", "xmlbuilder2"],
  workspaces: {
    ".": {
      entry: [
        "markdown-link-check.js",
        "src/markdown-link-check.ts",
        "src/index.ts",
        "src/repo-link-api.mts",
        "check-repo-cli.mjs",
        "check-repo.mjs",
        "test/safe-markdown-parse.test.ts",
        "scripts/**/*.{mjs,ts}",
      ],
      project: [
        "scripts/**/*.{ts,mjs}",
        "src/**/*.{ts,mts}",
        "test/**/*.test.ts",
        "check-repo.mjs",
        "check-repo-cli.mjs",
      ],
    },
    "packages/eslint-sonarjs": {
      entry: ["**/*.test.mjs"],
      project: ["**/*.{mjs,ts}"],
    },
  },
};

export default config;