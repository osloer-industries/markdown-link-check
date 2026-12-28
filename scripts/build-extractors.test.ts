import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildExtractors } from "./build-extractors.ts";

describe("buildExtractors", () => {
  it("emits runnable ESM without TypeScript syntax", () => {
    buildExtractors();
    const markdownOut = readFileSync(
      join(process.cwd(), "dist/extractors/extract-markdown-links.mjs"),
      "utf8",
    );
    const htmlOut = readFileSync(
      join(process.cwd(), "dist/extractors/extract-html-links.mjs"),
      "utf8",
    );
    expect(markdownOut).not.toMatch(/:\s*string\b/u);
    expect(htmlOut).not.toMatch(/:\s*string\b/u);
    expect(markdownOut).toMatch(/export default function extractMarkdownLinks/u);
    expect(htmlOut).toMatch(/export function extractHtmlLinks/u);
  });

  it("bundled markdown extractor runs under plain Node", () => {
    const dir = mkdtempSync(join(tmpdir(), "mlc-extract-run-"));
    try {
      const markdownPath = join(process.cwd(), "dist/extractors/extract-markdown-links.mjs");
      const snippet = `
      import extractMarkdownLinks from ${JSON.stringify(markdownPath)};
      const links = extractMarkdownLinks("[x](https://example.com)\\n");
      if (!links.includes("https://example.com")) process.exit(2);
    `;
      writeFileSync(join(dir, "run.mjs"), snippet, "utf8");
      const output = execFileSync(process.execPath, [join(dir, "run.mjs")], { encoding: "utf8" });
      expect(output).toBe("");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});