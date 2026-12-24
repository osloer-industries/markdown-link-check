import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import { startLocalHttpServer, type LocalHttpServer } from "./helpers/local-http-server.ts";

const require = createRequire(import.meta.url);
const expect = require("expect.js");

const testDir =
  process.platform === "win32"
    ? path.dirname(fileURLToPath(import.meta.url)).replaceAll("\\", "/")
    : path.dirname(fileURLToPath(import.meta.url));

const cliPath = path.join(testDir, "..", "markdown-link-check.js");
const e2eDir = path.join(testDir, "fixtures", "e2e-cli");

function readFixture(name: string, baseUrl: string): string {
  return fs.readFileSync(path.join(e2eDir, name), "utf8").replaceAll("%%BASE_URL%%", baseUrl);
}

function writeTempMarkdown(name: string, body: string): string {
  const target = path.join(e2eDir, ".tmp", name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body);
  return target;
}

function runCli(args: string[]): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, ...args], {
      env: { ...process.env, FORCE_COLOR: "0" },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (status) => {
      resolve({ status, stdout, stderr });
    });
  });
}

describe("markdown-link-check CLI e2e", function () {
  this.timeout(15_000);

  let server: LocalHttpServer;

  before(async function () {
    server = await startLocalHttpServer();
  });

  after(async function () {
    await server.close();
  });

  it("exits 0 when every link is alive", async function () {
    const mdPath = writeTempMarkdown("http-all-ok.md", readFixture("http-all-ok.md", server.baseUrl));
    const { status, stdout } = await runCli([mdPath]);
    expect(status).to.be(0);
    expect(stdout).to.contain("links checked");
  });

  it("exits 1 and reports dead links for HTTP 404/500", async function () {
    const mdPath = writeTempMarkdown("http-dead.md", readFixture("http-dead.md", server.baseUrl));
    const { status, stderr, stdout } = await runCli([mdPath]);
    expect(status).to.be(1);
    expect(stderr + stdout).to.contain("dead link");
  });

  it("treats connection refused as dead", async function () {
    const mdPath = writeTempMarkdown(
      "http-connection-refused.md",
      readFixture("http-connection-refused.md", server.baseUrl),
    );
    const { status } = await runCli([mdPath]);
    expect(status).to.be(1);
  });

  it("honors aliveStatusCodes from config (206)", async function () {
    const configPath = path.join(e2eDir, "e2e-config.json");
    const config = JSON.parse(fs.readFileSync(configPath, "utf8")) as Record<string, unknown>;
    const tmpConfig = path.join(e2eDir, ".tmp", "partial-config.json");
    fs.mkdirSync(path.dirname(tmpConfig), { recursive: true });
    fs.writeFileSync(tmpConfig, JSON.stringify({ ...config, aliveStatusCodes: [200, 206] }));
    const mdPath = writeTempMarkdown(
      "http-partial-alive.md",
      readFixture("http-partial-alive.md", server.baseUrl),
    );
    const { status } = await runCli(["-c", tmpConfig, mdPath]);
    expect(status).to.be(0);
  });

  it("applies ignorePatterns, replacementPatterns, and httpHeaders from config", async function () {
    const configRaw = fs.readFileSync(path.join(e2eDir, "e2e-config.json"), "utf8");
    const tmpConfig = path.join(e2eDir, ".tmp", "exercise-config.json");
    fs.mkdirSync(path.dirname(tmpConfig), { recursive: true });
    fs.writeFileSync(tmpConfig, configRaw.replaceAll("%%BASE_URL%%", server.baseUrl));
    const mdPath = writeTempMarkdown(
      "config-exercise.md",
      readFixture("config-exercise.md", server.baseUrl),
    );
    const { status } = await runCli(["-c", tmpConfig, mdPath]);
    expect(status).to.be(0);
  });

  it("respects markdown-link-check disable directives", async function () {
    const mdPath = writeTempMarkdown(
      "disable-directives.md",
      readFixture("disable-directives.md", server.baseUrl),
    );
    const { status } = await runCli([mdPath]);
    expect(status).to.be(0);
  });

  it("validates #anchor links in the same file", async function () {
    const mdPath = path.join(e2eDir, "anchors.md");
    const { status } = await runCli([mdPath]);
    expect(status).to.be(1);
  });

  it("resolves valid relative file paths from the markdown file location", async function () {
    const mdPath = path.join(e2eDir, "local", "valid.md");
    const { status } = await runCli([mdPath]);
    expect(status).to.be(0);
  });

  it("fails when a relative file target is missing", async function () {
    const mdPath = path.join(e2eDir, "local", "broken.md");
    const { status } = await runCli([mdPath]);
    expect(status).to.be(1);
  });

  it("supports quiet mode (stderr only on failure)", async function () {
    const mdPath = writeTempMarkdown("http-all-ok-quiet.md", readFixture("http-all-ok.md", server.baseUrl));
    const quiet = await runCli(["-q", mdPath]);
    expect(quiet.status).to.be(0);
    expect(quiet.stdout).to.be("");
  });
});