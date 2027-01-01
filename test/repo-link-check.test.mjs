import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeEach, describe, it, mock } from "node:test";

const linkCheckMock = mock.fn((_url, _options, callback) => {
  callback(undefined, { status: "alive", statusCode: 200 });
});

mock.module("link-check", {
  defaultExport: linkCheckMock,
});

const {
  checkHttpLink,
  checkMarkdownFileLinks,
  isHttpLink,
  isSkippableLink,
  resolveRepositoryLink,
  shouldIgnoreLink,
} = await import("../index.mjs");
const {
  checkRepositoryMarkdownFiles,
  collectMarkdownFiles,
  isCheckRepoCliEntry,
  runCheckRepoCli,
} = await import("../check-repo.mjs");

describe("resolveRepositoryLink", () => {
  it("accepts existing relative targets", () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-"));
    try {
      writeFileSync(join(dir, "target.md"), "# Target\n");
      const readme = join(dir, "README.md");
      writeFileSync(readme, "[x](./target.md)\n");
      assert.deepEqual(resolveRepositoryLink(readme, "./target.md"), { ok: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reports missing relative targets", () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-missing-"));
    try {
      const readme = join(dir, "README.md");
      writeFileSync(readme, "[x](./missing.md)\n");
      const result = resolveRepositoryLink(readme, "./missing.md");
      assert.equal(result.ok, false);
      assert.match(result.resolved, /missing\.md/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("accepts fragment-only links", () => {
    const readme = join(tmpdir(), "README.md");
    assert.deepEqual(resolveRepositoryLink(readme, "#section"), { ok: true });
  });
});

describe("checkMarkdownFileLinks", () => {
  beforeEach(() => {
    linkCheckMock.mock.resetCalls();
    linkCheckMock.mock.mockImplementation((_url, _options, callback) => {
      callback(undefined, { status: "alive", statusCode: 200 });
    });
  });

  it("validates relative links in a markdown file", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-check-"));
    try {
      mkdirSync(join(dir, "docs"), { recursive: true });
      writeFileSync(join(dir, "docs", "guide.md"), "# Guide\n");
      const readme = join(dir, "README.md");
      const markdown = "[Guide](docs/guide.md)\n";
      writeFileSync(readme, markdown);
      await checkMarkdownFileLinks(markdown, readme);
      assert.equal(linkCheckMock.mock.calls.length, 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects broken relative links", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-broken-"));
    try {
      const readme = join(dir, "README.md");
      const markdown = "[Missing](docs/missing.md)\n";
      writeFileSync(readme, markdown);
      await assert.rejects(
        () => checkMarkdownFileLinks(markdown, readme),
        /missing target docs\/missing\.md/,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("checks http links via link-check", async () => {
    const readme = join(mkdtempSync(join(tmpdir(), "mlc-http-")), "README.md");
    await checkMarkdownFileLinks("[Example](https://example.com)\n", readme);
    assert.equal(linkCheckMock.mock.calls.length, 1);
  });

  it("forwards link-check options such as aliveStatusCodes", async () => {
    const readme = join(mkdtempSync(join(tmpdir(), "mlc-opts-")), "README.md");
    const options = { aliveStatusCodes: [200, 206], timeout: "30s" };
    await checkMarkdownFileLinks("[Example](https://example.com)\n", readme, options);
    assert.deepEqual(linkCheckMock.mock.calls[0].arguments[1], options);
  });

  it("skips links matched by ignorePatterns object, string, and RegExp forms", async () => {
    const readme = join(mkdtempSync(join(tmpdir(), "mlc-ignore-")), "README.md");
    const markdown = [
      "[Dead](https://ignored.example/404)",
      "[Live](https://example.com)",
    ].join("\n");
    const options = {
      ignorePatterns: [{ pattern: "^https://ignored\\.example" }, "^mailto:", /localhost/],
    };
    await checkMarkdownFileLinks(markdown, readme, options);
    assert.equal(linkCheckMock.mock.calls.length, 1);
    assert.equal(linkCheckMock.mock.calls[0].arguments[0], "https://example.com");
  });

  it("still validates relative links when ignorePatterns is set", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-ignore-rel-"));
    try {
      const readme = join(dir, "README.md");
      const markdown = "[Missing](./missing.md)\n";
      const options = { ignorePatterns: [{ pattern: "^mailto:" }] };
      await assert.rejects(
        () => checkMarkdownFileLinks(markdown, readme, options),
        /missing target/,
      );
      assert.equal(linkCheckMock.mock.calls.length, 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("shouldIgnoreLink", () => {
  it("matches strings, RegExp instances, and pattern objects", () => {
    assert.equal(shouldIgnoreLink("https://skip.example/x", [{ pattern: "^https://skip" }]), true);
    assert.equal(shouldIgnoreLink("mailto:a@b", ["^mailto:"]), true);
    assert.equal(shouldIgnoreLink("http://localhost", [/localhost/]), true);
    assert.equal(shouldIgnoreLink("https://example.com", [{ pattern: "^https://skip" }]), false);
  });
});

describe("link helpers", () => {
  beforeEach(() => {
    linkCheckMock.mock.resetCalls();
    linkCheckMock.mock.mockImplementation((_url, _options, callback) => {
      callback(undefined, { status: "alive", statusCode: 200 });
    });
  });

  it("detects http(s) links", () => {
    assert.equal(isHttpLink("https://example.com"), true);
    assert.equal(isHttpLink("docs/a.md"), false);
  });

  it("skips anchors and mailto links", () => {
    assert.equal(isSkippableLink("#section"), true);
    assert.equal(isSkippableLink("mailto:team@example.com"), true);
    assert.equal(isSkippableLink("docs/a.md"), false);
  });

  it("rejects dead http links", async () => {
    linkCheckMock.mock.mockImplementationOnce((_url, _options, callback) => {
      callback(undefined, { status: "dead", statusCode: 404 });
    });
    await assert.rejects(() => checkHttpLink("https://example.com/missing", {}), /404/);
  });

  it("rejects when link-check returns an error", async () => {
    linkCheckMock.mock.mockImplementationOnce((_url, _options, callback) => {
      callback(new Error("network fail"));
    });
    await assert.rejects(() => checkHttpLink("https://example.com", {}), /network fail/);
  });

  it("accepts alive http links including partial content status codes via link-check", async () => {
    linkCheckMock.mock.mockImplementationOnce((_url, _options, callback) => {
      callback(undefined, { status: "alive", statusCode: 206 });
    });
    await checkHttpLink("https://example.com/range", { aliveStatusCodes: [200, 206] });
    assert.equal(linkCheckMock.mock.calls.length, 1);
    assert.equal(linkCheckMock.mock.calls[0].arguments[0], "https://example.com/range");
    assert.deepEqual(linkCheckMock.mock.calls[0].arguments[1], {
      aliveStatusCodes: [200, 206],
    });
  });
});

describe("checkRepositoryMarkdownFiles", () => {
  beforeEach(() => {
    linkCheckMock.mock.resetCalls();
    linkCheckMock.mock.mockImplementation((_url, _options, callback) => {
      callback(undefined, { status: "alive", statusCode: 200 });
    });
  });

  it("collects markdown files and validates them", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-repo-"));
    try {
      writeFileSync(join(dir, "README.md"), "# Root\n");
      mkdirSync(join(dir, "docs"), { recursive: true });
      writeFileSync(join(dir, "docs", "guide.md"), "[Root](../README.md)\n");
      mkdirSync(join(dir, "node_modules"), { recursive: true });
      writeFileSync(join(dir, "node_modules", "ignored.md"), "[x](./nope.md)\n");
      const files = [];
      collectMarkdownFiles(dir, files);
      assert.equal(files.length, 2);
      const failures = await checkRepositoryMarkdownFiles(dir);
      assert.deepEqual(failures, []);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("skipDirectories excludes markdown trees from repository walks", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-skip-"));
    try {
      writeFileSync(join(dir, "README.md"), "# Root\n");
      mkdirSync(join(dir, "fixtures"), { recursive: true });
      writeFileSync(join(dir, "fixtures", "broken.md"), "[dead](./missing.md)\n");
      const failures = await checkRepositoryMarkdownFiles(dir, { skipDirectories: ["fixtures"] });
      assert.deepEqual(failures, []);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("runs repository cli with config", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-cli-"));
    try {
      writeFileSync(join(dir, "README.md"), "# Root\n");
      const configPath = join(dir, "link-check.json");
      writeFileSync(configPath, JSON.stringify({ aliveStatusCodes: [200, 206] }));
      await runCheckRepoCli(["node", "check-repo-cli.mjs", "--config", configPath], dir);
      assert.equal(linkCheckMock.mock.calls.length, 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("runCheckRepoCli prints failures and exits with code 1", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-cli-fail-"));
    const errorMock = mock.method(console, "error", () => {});
    mock.method(process, "exit", (code) => {
      throw new Error(`exit:${code}`);
    });
    try {
      writeFileSync(join(dir, "README.md"), "[Missing](./nope.md)\n");
      await assert.rejects(
        () => runCheckRepoCli(["node", "check-repo-cli.mjs"], dir),
        /exit:1/,
      );
      assert.equal(errorMock.mock.calls.length, 1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
      errorMock.mock.restore();
      mock.restoreAll();
    }
  });

  it("detects check-repo cli entry including through symlinks", () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-cli-entry-"));
    const cliAbs = join(dir, "check-repo-cli.mjs");
    writeFileSync(cliAbs, "// cli stub\n", "utf8");
    const cliUrl = pathToFileURL(cliAbs).href;
    assert.equal(isCheckRepoCliEntry(cliUrl, cliAbs), true);
    const linkPath = join(dir, "markdown-link-check-repo");
    symlinkSync(cliAbs, linkPath);
    assert.equal(isCheckRepoCliEntry(cliUrl, linkPath), true);
    assert.equal(isCheckRepoCliEntry(cliUrl, join(tmpdir(), "other.mjs")), false);
  });

  it("returns formatted failures", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-repo-fail-"));
    try {
      writeFileSync(join(dir, "README.md"), "[Missing](./nope.md)\n");
      const failures = await checkRepositoryMarkdownFiles(dir);
      assert.equal(failures.length, 1);
      assert.match(failures[0], /README\.md: missing target/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
