import { createHash } from "node:crypto";
import type { PathLike } from "node:fs";
import type { ExecFileSyncOptions, SpawnSyncReturns } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return {
    ...actual,
    existsSync: vi.fn<(path: PathLike) => boolean>(),
    readFileSync: vi.fn<(path: PathLike, ...args: never[]) => string | Buffer>(),
    writeFileSync: vi.fn<(file: PathLike, data: string, encoding: BufferEncoding) => void>(),
  };
});

vi.mock("node:child_process", () => ({
  spawnSync: vi.fn<
    (command: string, args: readonly string[], options: { cwd: string; stdio: "inherit" }) => SpawnSyncReturns<Buffer>
  >(),
}));

vi.mock("./run-npm.ts", () => ({
  runNpm: vi.fn<(args: readonly string[], options?: ExecFileSyncOptions) => void>(),
}));

const { existsSync, readFileSync, writeFileSync } = await import("node:fs");
const { spawnSync } = await import("node:child_process");
const { runNpm } = await import("./run-npm.ts");
const { ensureEslintSonarjsDependencies, eslintSonarjsInstallMarker, runLintSonarjs } = await import(
  "./lint-sonarjs.ts",
);

const LOCK_CONTENT = "package-lock";
const HASH_MARKER = ".eslint-sonarjs-lock-sha256";

function mockFreshNestedInstall(): void {
  const hash = createHash("sha256").update(LOCK_CONTENT).digest("hex");
  vi.mocked(existsSync).mockImplementation((target) => {
    const path = String(target);
    return path.includes("eslint/package.json") || path.includes(HASH_MARKER);
  });
  vi.mocked(readFileSync).mockImplementation((target) => {
    const path = String(target);
    if (path.endsWith("package-lock.json")) return LOCK_CONTENT;
    if (path.includes(HASH_MARKER)) return `${hash}\n`;
    return "";
  });
}

describe("eslintSonarjsInstallMarker", () => {
  it("points at nested eslint package.json", () => {
    expect(eslintSonarjsInstallMarker()).toMatch(
      /packages[/\\]eslint-sonarjs[/\\]node_modules[/\\]eslint[/\\]package\.json$/,
    );
  });
});

describe("ensureEslintSonarjsDependencies", () => {
  afterEach(() => {
    vi.mocked(existsSync).mockReset();
    vi.mocked(readFileSync).mockReset();
    vi.mocked(writeFileSync).mockReset();
    vi.mocked(runNpm).mockReset();
  });

  it("runs npm ci when eslint is not installed", () => {
    vi.mocked(existsSync).mockReturnValue(false);
    vi.mocked(readFileSync).mockReturnValue(LOCK_CONTENT);
    const marker = ensureEslintSonarjsDependencies(runNpm);
    expect(runNpm).toHaveBeenCalledWith(["ci", "--ignore-scripts"], expect.objectContaining({ stdio: "inherit" }));
    expect(writeFileSync).toHaveBeenCalled();
    expect(marker).toMatch(/eslint[/\\]package\.json$/);
  });

  it("skips install when marker and lock hash match", () => {
    mockFreshNestedInstall();
    ensureEslintSonarjsDependencies(runNpm);
    expect(runNpm).not.toHaveBeenCalled();
  });
});

describe("runLintSonarjs", () => {
  afterEach(() => {
    vi.mocked(existsSync).mockReset();
    vi.mocked(spawnSync).mockReset();
  });

  it("delegates to nested run.mjs after ensuring deps", () => {
    mockFreshNestedInstall();
    vi.mocked(spawnSync).mockReturnValue({
      status: 0,
      pid: 1,
      output: [],
      stdout: Buffer.from(""),
      stderr: Buffer.from(""),
      signal: null,
    });
    const result = runLintSonarjs(["scripts/setup.ts"], { execPath: "/node" });
    expect(spawnSync).toHaveBeenCalledWith(
      "/node",
      ["run.mjs", "scripts/setup.ts"],
      expect.objectContaining({ stdio: "inherit" }),
    );
    expect(result.status).toBe(0);
  });
});