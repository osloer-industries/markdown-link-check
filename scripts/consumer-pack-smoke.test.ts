import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { npmInvocation } from "./run-npm.ts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

function quoteCliArg(value: string): string {
  if (process.platform === "win32") {
    const escaped = value.replaceAll('"', '\\"');
    return `"${escaped}"`;
  }
  const escaped = value.replaceAll("'", "'\\''");
  return `'${escaped}'`;
}

function runBinShim(
  binPath: string,
  args: readonly string[],
  cwd: string,
): { stdout: string; stderr: string; status: number } {
  const executable = process.platform === "win32" ? `${binPath}.cmd` : binPath;
  const command = [executable, ...args].map(quoteCliArg).join(" ");
  const result = spawnSync(command, {
    cwd,
    encoding: "utf8",
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  return {
    stdout: typeof result.stdout === "string" ? result.stdout : "",
    stderr: typeof result.stderr === "string" ? result.stderr : "",
    status: result.status ?? 1,
  };
}

function runLibraryBuild(): void {
  execFileSync(process.execPath, [join(repoRoot, "scripts/build-library.ts")], {
    cwd: repoRoot,
    stdio: "pipe",
  });
}

function npmPackInRepo(): string {
  try {
    execFileSync(join(repoRoot, "node_modules", ".bin", "lefthook"), ["install", "--force"], {
      cwd: repoRoot,
      stdio: "pipe",
    });
  } catch {
    // Plain CI runners use the default hooks path; agent VMs may use a custom core.hooksPath.
  }
  const { executable, argsPrefix } = npmInvocation();
  const output = execFileSync(executable, [...argsPrefix, "pack", "--ignore-scripts"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  const tarballLine = output
    .trim()
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.endsWith(".tgz"));
  if (tarballLine === undefined) {
    throw new Error(`npm pack did not print a tarball name:\n${output}`);
  }
  return join(repoRoot, tarballLine);
}

function installPackedConsumer(tarballPath: string): string {
  const consumerDir = mkdtempSync(join(tmpdir(), "mlc-consumer-"));
  const packageJson = {
    name: "markdown-link-check-consumer-smoke",
    private: true,
    type: "module",
    dependencies: {
      "@osloer-industries/markdown-link-check": `file:${tarballPath}`,
    },
  };
  writeFileSync(join(consumerDir, "package.json"), `${JSON.stringify(packageJson, null, 2)}\n`, "utf8");
  const { executable, argsPrefix } = npmInvocation();
  execFileSync(executable, [...argsPrefix, "install", "--ignore-scripts"], {
    cwd: consumerDir,
    stdio: "pipe",
  });
  return consumerDir;
}

function markdownLinkCheckRepoBin(consumerDir: string): string {
  return join(consumerDir, "node_modules", ".bin", "markdown-link-check-repo");
}

describe("consumer pack smoke", () => {
  it("runs markdown-link-check-repo from node_modules/.bin under plain Node 24", { timeout: 120_000 }, () => {
    runLibraryBuild();
    const tarballPath = npmPackInRepo();
    const consumerDir = installPackedConsumer(tarballPath);
    try {
      const fixtureDir = join(consumerDir, "docs");
      mkdirSync(fixtureDir, { recursive: true });
      writeFileSync(join(fixtureDir, "ok.md"), "[ok](./ok.md)\n", "utf8");

      const brokenDir = mkdtempSync(join(tmpdir(), "mlc-consumer-broken-"));
      try {
        writeFileSync(join(brokenDir, "broken.md"), "[broken](./missing.md)\n", "utf8");
        const configPath = join(brokenDir, "mlc-config.json");
        writeFileSync(
          configPath,
          `${JSON.stringify(
            {
              ignorePatterns: [{ pattern: "^https://skip\\.example" }, "^mailto:"],
              skipDirectories: [],
            },
            null,
            2,
          )}\n`,
          "utf8",
        );

        const bin = markdownLinkCheckRepoBin(consumerDir);
        const okRun = runBinShim(bin, [], fixtureDir);
        expect(okRun.status).toBe(0);

        const failRun = runBinShim(bin, [], brokenDir);
        expect(failRun.status).toBe(1);
        expect(failRun.stderr).toMatch(/missing\.md/);

        writeFileSync(
          join(brokenDir, "ignored.md"),
          "[skip](https://skip.example/dead) [broken](./missing.md)\n",
          "utf8",
        );
        const ignoreRun = runBinShim(bin, ["--config", configPath], brokenDir);
        expect(ignoreRun.status).toBe(1);
        expect(ignoreRun.stderr).toMatch(/missing\.md/);
        expect(ignoreRun.stderr).not.toMatch(/skip\.example/);
      } finally {
        rmSync(brokenDir, { recursive: true, force: true });
      }
    } finally {
      rmSync(consumerDir, { recursive: true, force: true });
      rmSync(tarballPath, { force: true });
    }
  });

  it.runIf(process.platform !== "win32")(
    "runs markdown-link-check-repo when .bin is a symlink to the installed CLI",
    { timeout: 120_000 },
    () => {
      const { executable, argsPrefix } = npmInvocation();
      execFileSync(executable, [...argsPrefix, "run", "build"], { cwd: repoRoot, stdio: "pipe" });
      const tarballPath = npmPackInRepo();
      const consumerDir = installPackedConsumer(tarballPath);
      try {
        const fixtureDir = join(consumerDir, "docs");
        mkdirSync(fixtureDir, { recursive: true });
        writeFileSync(join(fixtureDir, "ok.md"), "[ok](./ok.md)\n", "utf8");

        const installedCli = resolve(
          consumerDir,
          "node_modules",
          "@osloer-industries",
          "markdown-link-check",
          "check-repo-cli.mjs",
        );
        chmodSync(installedCli, 0o755);
        const shimDir = mkdtempSync(join(tmpdir(), "mlc-bin-shim-"));
        try {
          const shimPath = join(shimDir, "markdown-link-check-repo");
          symlinkSync(installedCli, shimPath);
          const shimRun = runBinShim(shimPath, [], fixtureDir);
          expect(shimRun.status).toBe(0);
        } finally {
          rmSync(shimDir, { recursive: true, force: true });
        }
      } finally {
        rmSync(consumerDir, { recursive: true, force: true });
        rmSync(tarballPath, { force: true });
      }
    },
  );
});