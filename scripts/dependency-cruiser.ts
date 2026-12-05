// Module graph gate — TypeScript 7 default parser (org template parity).
import type { IConfiguration } from "dependency-cruiser";

/** Published library modules at the repository root (not under src/). */
const LIBRARY_PATH = "^(index|safe-markdown-parse|check-repo)";

const config: IConfiguration = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment:
        "Break the import cycle by extracting shared types or depending inward; see README.md (Osloer fork).",
      from: {},
      to: { circular: true },
    },
    {
      name: "src-not-scripts",
      severity: "error",
      comment:
        "Library code must not import scripts/; use public package APIs or move shared code next to the library modules.",
      from: { path: LIBRARY_PATH },
      to: { path: "^scripts" },
    },
    {
      name: "not-to-unresolvable",
      severity: "error",
      comment: "Fix the import path or add the dependency; unresolvable edges hide broken builds.",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: "src-not-to-dev-dep",
      severity: "error",
      comment: "Move the package to dependencies when library code needs it at runtime.",
      from: { path: LIBRARY_PATH, pathNot: String.raw`\.test\.` },
      to: { dependencyTypes: ["npm-dev", "npm-no-pkg", "npm-unknown"] },
    },
    {
      name: "no-orphans",
      severity: "warn",
      comment: "Remove unused modules or wire them into the graph from an entrypoint or test.",
      from: {
        orphan: true,
        pathNot: [String.raw`\.test\.`, String.raw`\.d\.m?ts$`],
      },
      to: {},
    },
  ],
  options: {
    tsPreCompilationDeps: true,
    exclude: { path: String.raw`^scripts/.*\.d\.m?ts$` },
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
    },
    doNotFollow: { path: "node_modules" },
  },
};

export default config;