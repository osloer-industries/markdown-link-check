import { readQuotedAttribute } from "./safe-markdown-parse.js";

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

const TAG_NAME_RE = /^<\s*(\/?)\s*([^\s>/]+)/u;

function isHtmlWhitespace(char: string): boolean {
  return char === " " || char === "\t" || char === "\n" || char === "\r";
}

function readUnquotedAttribute(tagSource: string, attributeName: string): string | undefined {
  const lower = tagSource.toLowerCase();
  const attr = attributeName.toLowerCase();
  let searchFrom = 0;
  while (searchFrom < lower.length) {
    const attrIndex = lower.indexOf(attr, searchFrom);
    if (attrIndex === -1) {
      return undefined;
    }
    const before = attrIndex === 0 ? "" : lower[attrIndex - 1];
    const afterAttr = lower[attrIndex + attr.length];
    const isBoundaryBefore =
      before === "" || isHtmlWhitespace(before) || before === ">" || before === "/";
    const isBoundaryAfter =
      afterAttr === undefined || isHtmlWhitespace(afterAttr) || afterAttr === "=";
    if (!isBoundaryBefore || !isBoundaryAfter) {
      searchFrom = attrIndex + attr.length;
      continue;
    }
    let cursor = attrIndex + attr.length;
    while (cursor < tagSource.length && isHtmlWhitespace(tagSource[cursor])) {
      cursor += 1;
    }
    if (tagSource[cursor] !== "=") {
      searchFrom = attrIndex + attr.length;
      continue;
    }
    cursor += 1;
    while (cursor < tagSource.length && isHtmlWhitespace(tagSource[cursor])) {
      cursor += 1;
    }
    if (tagSource[cursor] === '"' || tagSource[cursor] === "'") {
      searchFrom = attrIndex + attr.length;
      continue;
    }
    let value = "";
    while (cursor < tagSource.length) {
      const ch = tagSource[cursor];
      if (isHtmlWhitespace(ch) || ch === ">") {
        break;
      }
      value += ch;
      cursor += 1;
    }
    if (value.length > 0) {
      return value;
    }
    searchFrom = attrIndex + attr.length;
  }
  return undefined;
}

function readLinkAttribute(tagSource: string, attributeName: string): string | undefined {
  return (
    readQuotedAttribute(tagSource, attributeName) ??
    readUnquotedAttribute(tagSource, attributeName)
  );
}

function skipHtmlComment(html: string, from: number): number {
  const end = html.indexOf("-->", from + 4);
  if (end === -1) {
    return html.length;
  }
  return end + 3;
}

function skipBogusDeclaration(html: string, from: number): number {
  const end = html.indexOf(">", from + 2);
  if (end === -1) {
    return html.length;
  }
  return end + 1;
}

function collectLinkBuckets(html: string): Map<string, string[]> {
  const buckets = createLinkBuckets();
  let index = 0;

  while (index < html.length) {
    const open = html.indexOf("<", index);
    if (open === -1) {
      break;
    }
    if (html.startsWith("<!--", open)) {
      index = skipHtmlComment(html, open);
      continue;
    }
    if (html.startsWith("<!", open) || html.startsWith("<?", open)) {
      index = skipBogusDeclaration(html, open);
      continue;
    }

    const close = html.indexOf(">", open + 1);
    if (close === -1) {
      break;
    }

    const tag = html.slice(open, close + 1);
    const tagNameMatch = TAG_NAME_RE.exec(tag);
    const isClosing = tagNameMatch?.[1] === "/";
    const rawName = tagNameMatch?.[2];
    if (!isClosing && rawName) {
      const tagName = rawName.toLowerCase();
      const attrName = TAG_SPEC_BY_NAME.get(tagName);
      if (attrName) {
        const value = readLinkAttribute(tag, attrName);
        if (value !== undefined && value.length > 0) {
          buckets.get(tagName)?.push(value);
        }
      }
    }

    index = close + 1;
  }

  return buckets;
}

/**
 * Extract `href` / `src` targets from HTML using the same tag set and ordering as
 * html-link-extractor (cheerio walks tag names in a fixed order, not document order).
 */
export function extractHtmlLinks(html: string): string[] {
  const buckets = collectLinkBuckets(html);
  const links: string[] = [];
  for (const spec of TAG_SPECS) {
    const bucket = buckets.get(spec.tag);
    if (bucket) {
      links.push(...bucket);
    }
  }
  return links;
}