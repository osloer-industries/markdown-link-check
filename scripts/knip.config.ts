import type { KnipConfig } from "knip";

const config: KnipConfig = {
  "dependency-cruiser": true,
  workspaces: {
    ".": {
      entry: [
        "build/lib-cjs/index.js",
        "build/lib-cjs/markdown-link-check.js",
        "markdown-link-check.js",
        "index.js",
        "index.mjs",
        "check-repo-cli.mjs",
        "check-repo.mjs",
        "dist/extractors/extract-markdown-links.mjs",
        "dist/extractors/extract-html-links.mjs",
        "extract-markdown-links.mts",
        "scripts/**/*.{mjs,ts}",
      ],
      project: [
        "scripts/**/*.{ts,mjs}",
        "index.mjs",
        "check-repo.mjs",
        "check-repo-cli.mjs",
        "index.js",
        "markdown-link-check.js",
        "dist/extractors/*.mjs",
        "extract-markdown-links.mts",
        "extract-html-links.mts",
      ],
      // cli-require loads these via createRequire() for CJS interop; knip does not trace that.
      ignoreDependencies: ["commander", "needle", "proxy-agent", "xmlbuilder2"],
    },
    "packages/eslint-sonarjs": {
      entry: ["**/*.test.mjs"],
      project: ["**/*.{mjs,ts}"],
    },
  },
};

export default config;