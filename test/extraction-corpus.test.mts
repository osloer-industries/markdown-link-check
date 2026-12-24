import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import extractMarkdownLinks from "../extract-markdown-links.mts";

const require = createRequire(import.meta.url);
const expect = require("expect.js");

const corpusDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures/extraction-corpus");
const expectedPath = path.join(corpusDir, "expected.json");

/**
 * Baseline in `expected.json` was captured from `markdown-link-extractor@4` at commit `4bce8c7`
 * (pre-#16 `master`). Regenerate only when intentionally changing extraction parity targets.
 */
const expected = JSON.parse(fs.readFileSync(expectedPath, "utf8")) as Record<string, string[]>;

function sortedUnique(links: string[]): string[] {
  return [...new Set(links)].toSorted((a, b) => a.localeCompare(b));
}

describe("extraction corpus (parity with markdown-link-extractor@4bce8c7)", function () {
  for (const [fileName, want] of Object.entries(expected)) {
    it(`matches baseline for ${fileName}`, function () {
      const markdown = fs.readFileSync(path.join(corpusDir, fileName), "utf8");
      const got = sortedUnique(extractMarkdownLinks(markdown));
      expect(got).to.eql(want);
    });
  }
});