import type { KnipConfig } from "knip";

const config: KnipConfig = {
  "dependency-cruiser": true,
  workspaces: {
    ".": {
      entry: [
        "markdown-link-check.js",
        "index.js",
        "index.mjs",
        "extract-markdown-links.mts",
        "extract-html-links.mts",
        "check-repo-cli.mjs",
        "check-repo.mjs",
        "test/extract-markdown-links.test.js",
        "scripts/**/*.{mjs,ts}",
      ],
      project: [
        "scripts/**/*.{ts,mjs}",
        "index.mjs",
        "check-repo.mjs",
        "check-repo-cli.mjs",
        "index.js",
        "extract-markdown-links.mts",
        "extract-html-links.mts",
        "safe-markdown-parse.js",
        "markdown-link-check.js",
        "knip.config.ts",
        "dependency-cruiser.ts",
      ],
    },
    "packages/eslint-sonarjs": {
      entry: ["**/*.test.mjs"],
      project: ["**/*.{mjs,ts}"],
    },
  },
};

export default config;