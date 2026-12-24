import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const {
  readLinkAttribute,
  readOpeningTagName,
  skipBogusMarkupDeclaration,
  skipHtmlCommentInHtml,
} = require("./safe-markdown-parse.js");

type TagSpec = { tag: string; attr: "href" | "src" };

const TAG_SPECS: TagSpec[] = [
  { tag: "a", attr: "href" },
  { tag: "area", attr: "href" },
  { tag: "link", attr: "href" },
  { tag: "audio", attr: "src" },
  { tag: "embed", attr: "src" },
  { tag: "iframe", attr: "src" },
  { tag: "input", attr: "src" },
  { tag: "img", attr: "src" },
  { tag: "javascript", attr: "src" },
  { tag: "source", attr: "src" },
  { tag: "track", attr: "src" },
  { tag: "video", attr: "src" },
];

const TAG_SPEC_BY_NAME = new Map(TAG_SPECS.map((spec) => [spec.tag, spec.attr]));

function createLinkBuckets(): Map<string, string[]> {
  const buckets = new Map<string, string[]>();
  for (const spec of TAG_SPECS) {
    buckets.set(spec.tag, []);
  }
  return buckets;
}

function recordTagLink(buckets: Map<string, string[]>, tagSource: string): void {
  const tagName = readOpeningTagName(tagSource);
  if (tagName === undefined) {
    return;
  }
  const attrName = TAG_SPEC_BY_NAME.get(tagName);
  if (attrName === undefined) {
    return;
  }
  const value = readLinkAttribute(tagSource, attrName);
  if (value === undefined || value.length === 0) {
    return;
  }
  buckets.get(tagName)?.push(value);
}

function scanHtmlForLinkBuckets(html: string, buckets: Map<string, string[]>): void {
  let index = 0;
  while (index < html.length) {
    const open = html.indexOf("<", index);
    if (open === -1) {
      return;
    }
    if (html.startsWith("<!--", open)) {
      index = skipHtmlCommentInHtml(html, open);
      continue;
    }
    if (html.startsWith("<!", open) || html.startsWith("<?", open)) {
      index = skipBogusMarkupDeclaration(html, open);
      continue;
    }
    const close = html.indexOf(">", open + 1);
    if (close === -1) {
      return;
    }
    recordTagLink(buckets, html.slice(open, close + 1));
    index = close + 1;
  }
}

/**
 * Extract `href` / `src` targets from HTML using the same tag set and ordering as
 * html-link-extractor (cheerio walks tag names in a fixed order, not document order).
 */
export function extractHtmlLinks(html: string): string[] {
  const buckets = createLinkBuckets();
  scanHtmlForLinkBuckets(html, buckets);
  const links: string[] = [];
  for (const spec of TAG_SPECS) {
    const bucket = buckets.get(spec.tag);
    if (bucket) {
      links.push(...bucket);
    }
  }
  return links;
}