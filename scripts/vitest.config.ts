import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["scripts/vitest-global-setup.mjs"],
    isolate: true,
    fileParallelism: false,
    include: [
      "scripts/**/*.test.ts",
      "scripts/**/*.test.mjs",
      "packages/eslint-sonarjs/**/*.test.mjs",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html", "lcov"],
      include: [
        "scripts/**/*.mjs",
        "scripts/**/*.ts",
        "packages/eslint-sonarjs/eslint.config.mjs",
        "packages/eslint-sonarjs/run.mjs",
        "packages/eslint-sonarjs/list-enabled-rules.mjs",
        "packages/eslint-sonarjs/sonarjs-rules.mjs",
      ],
      exclude: [
        "scripts/**/*.test.ts",
        "scripts/**/*.test.mjs",
        "scripts/vitest-global-setup.mjs",
        "packages/**/*.test.mjs",
      ],
      thresholds: { branches: 80, functions: 80, lines: 80, statements: 80 },
    },
  },
});