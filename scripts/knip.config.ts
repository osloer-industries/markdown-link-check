import type { KnipConfig } from "knip";

const config: KnipConfig = {
  "dependency-cruiser": true,
  workspaces: {
    ".": {
      entry: [
        "markdown-link-check.js",
        "index.js",
        "index.mjs",
        "check-repo-cli.mjs",
        "check-repo.mjs",
        "dist/extractors/extract-markdown-links.mjs",
        "extract-markdown-links.mts",
        "scripts/**/*.{mjs,ts}",
      ],
      project: [
        "scripts/**/*.{ts,mjs}",
        "index.mjs",
        "check-repo.mjs",
        "check-repo-cli.mjs",
        "index.js",
        "safe-markdown-parse.js",
        "markdown-link-check.js",
        "dist/extractors/extract-markdown-links.mjs",
        "extract-markdown-links.mts",
        "extract-html-links.mts",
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