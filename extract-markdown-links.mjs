var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// safe-markdown-parse.js
var require_safe_markdown_parse = __commonJS({
  "safe-markdown-parse.js"(exports, module) {
    "use strict";
    var FENCE_OPEN_RE = /^([ \t]*)(`{3,}|~{3,})/u;
    var FENCE_CLOSE_RE = /^([ \t]*)(`{3,}|~{3,})\s*$/u;
    var TAG_NAME_RE = /^<\s*([^\s>/]+)/u;
    function trimCommentWhitespace(value) {
      let start = 0;
      let end = value.length;
      while (start < end && (value[start] === " " || value[start] === "	")) {
        start += 1;
      }
      while (end > start && (value[end - 1] === " " || value[end - 1] === "	")) {
        end -= 1;
      }
      return value.slice(start, end);
    }
    function indexOfCommentMarker(markdown, fromIndex, markerBody) {
      let searchFrom = fromIndex;
      while (searchFrom < markdown.length) {
        const commentStart = markdown.indexOf("<!--", searchFrom);
        if (commentStart === -1) {
          return -1;
        }
        const commentEnd = markdown.indexOf("-->", commentStart + 4);
        if (commentEnd === -1) {
          return -1;
        }
        const normalized = trimCommentWhitespace(markdown.slice(commentStart + 4, commentEnd));
        if (normalized === markerBody) {
          return commentStart;
        }
        searchFrom = commentEnd + 3;
      }
      return -1;
    }
    function commentMarkerEnd(markdown, markerStart, markerBody) {
      const commentEnd = markdown.indexOf("-->", markerStart + 4);
      if (commentEnd === -1) {
        return markerStart + markerBody.length;
      }
      return commentEnd + 3;
    }
    function removeCodeBlocks(markdown) {
      const lines = markdown.split(/\r?\n/u);
      const kept = [];
      let inFence = false;
      let fenceMarker;
      for (const line of lines) {
        const opening = FENCE_OPEN_RE.exec(line);
        if (!inFence && opening) {
          inFence = true;
          fenceMarker = opening[2];
          continue;
        }
        if (inFence && fenceMarker) {
          const closing = FENCE_CLOSE_RE.exec(line);
          if (closing?.[2] === fenceMarker) {
            inFence = false;
            fenceMarker = void 0;
            continue;
          }
        }
        if (!inFence) {
          kept.push(line);
        }
      }
      return kept.join("\n");
    }
    function removeHtmlComments(markdown) {
      let result = "";
      let index = 0;
      while (index < markdown.length) {
        const start = markdown.indexOf("<!--", index);
        if (start === -1) {
          result += markdown.slice(index);
          break;
        }
        result += markdown.slice(index, start);
        const end = markdown.indexOf("-->", start + 4);
        if (end === -1) {
          result += markdown.slice(start);
          break;
        }
        index = end + 3;
      }
      return result;
    }
    function removeInlineCode(markdown) {
      let result = "";
      let index = 0;
      while (index < markdown.length) {
        const tick = markdown.indexOf("`", index);
        if (tick === -1) {
          result += markdown.slice(index);
          break;
        }
        result += markdown.slice(index, tick);
        if (tick > 0 && markdown[tick - 1] === "\\") {
          result += "`";
          index = tick + 1;
          continue;
        }
        const close = markdown.indexOf("`", tick + 1);
        if (close === -1) {
          result += markdown.slice(tick);
          break;
        }
        index = close + 1;
      }
      return result;
    }
    function isHtmlWhitespace(char) {
      if (char === void 0) {
        return false;
      }
      return char === " " || char === "	" || char === "\n" || char === "\r";
    }
    function skipHtmlWhitespace(text, from) {
      let cursor = from;
      while (cursor < text.length && isHtmlWhitespace(text[cursor])) {
        cursor += 1;
      }
      return cursor;
    }
    function isAttributeToken(lower, attrIndex, attrLength) {
      const before = attrIndex === 0 ? "" : lower[attrIndex - 1];
      const afterAttr = lower[attrIndex + attrLength];
      const isBoundaryBefore = before === "" || isHtmlWhitespace(before) || before === ">" || before === "/";
      const isBoundaryAfter = afterAttr === void 0 || isHtmlWhitespace(afterAttr) || afterAttr === "=";
      return isBoundaryBefore && isBoundaryAfter;
    }
    function readQuotedValueAfterName(tagSource, nameEnd) {
      let cursor = skipHtmlWhitespace(tagSource, nameEnd);
      if (tagSource[cursor] !== "=") {
        return void 0;
      }
      cursor = skipHtmlWhitespace(tagSource, cursor + 1);
      const quote = tagSource[cursor];
      if (quote !== '"' && quote !== "'") {
        return void 0;
      }
      cursor += 1;
      let value = "";
      while (cursor < tagSource.length && tagSource[cursor] !== quote) {
        value += tagSource[cursor];
        cursor += 1;
      }
      return value;
    }
    function readHtmlAttribute(tagSource, attributeName, readValueAfterName) {
      const lower = tagSource.toLowerCase();
      const attr = attributeName.toLowerCase();
      let searchFrom = 0;
      while (searchFrom < lower.length) {
        const attrIndex = lower.indexOf(attr, searchFrom);
        if (attrIndex === -1) {
          return void 0;
        }
        if (!isAttributeToken(lower, attrIndex, attr.length)) {
          searchFrom = attrIndex + attr.length;
          continue;
        }
        const value = readValueAfterName(tagSource, attrIndex + attr.length);
        if (value !== void 0) {
          return value;
        }
        searchFrom = attrIndex + attr.length;
      }
      return void 0;
    }
    function readQuotedAttribute(tagSource, attributeName) {
      return readHtmlAttribute(tagSource, attributeName, readQuotedValueAfterName);
    }
    function readUnquotedValueAfterName(tagSource, nameEnd) {
      let cursor = skipHtmlWhitespace(tagSource, nameEnd);
      if (tagSource[cursor] !== "=") {
        return void 0;
      }
      cursor = skipHtmlWhitespace(tagSource, cursor + 1);
      const quote = tagSource[cursor];
      if (quote === '"' || quote === "'") {
        return void 0;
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
      return value.length > 0 ? value : void 0;
    }
    function readUnquotedAttribute(tagSource, attributeName) {
      return readHtmlAttribute(tagSource, attributeName, readUnquotedValueAfterName);
    }
    var NAMED_HTML_CHARACTER_REFERENCES = new Map(
      Object.entries({
        amp: "&",
        apos: "'",
        gt: ">",
        lt: "<",
        quot: '"'
      })
    );
    function decodeHtmlCharacterReferences(value) {
      return value.replace(/&(#(?:x[0-9a-fA-F]+|\d+)|[A-Za-z]\w*);/g, (match, body) => {
        if (body.startsWith("#x") || body.startsWith("#X")) {
          const codePoint = Number.parseInt(body.slice(2), 16);
          return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : match;
        }
        if (body.startsWith("#")) {
          const codePoint = Number.parseInt(body.slice(1), 10);
          return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : match;
        }
        const decoded = NAMED_HTML_CHARACTER_REFERENCES.get(body.toLowerCase());
        return decoded ?? match;
      });
    }
    function readLinkAttribute2(tagSource, attributeName) {
      const raw = readQuotedAttribute(tagSource, attributeName) ?? readUnquotedAttribute(tagSource, attributeName);
      if (raw === void 0) {
        return void 0;
      }
      return decodeHtmlCharacterReferences(raw);
    }
    function readOpeningTagName2(tag) {
      if (!tag.startsWith("<") || tag.startsWith("</")) {
        return void 0;
      }
      let cursor = skipHtmlWhitespace(tag, 1);
      const start = cursor;
      while (cursor < tag.length) {
        const ch = tag[cursor];
        if (isHtmlWhitespace(ch) || ch === ">" || ch === "/") {
          break;
        }
        cursor += 1;
      }
      if (start === cursor) {
        return void 0;
      }
      return tag.slice(start, cursor).toLowerCase();
    }
    function skipHtmlCommentInHtml2(html, from) {
      const end = html.indexOf("-->", from + 4);
      if (end === -1) {
        return html.length;
      }
      return end + 3;
    }
    function skipBogusMarkupDeclaration2(html, from) {
      const end = html.indexOf(">", from + 2);
      if (end === -1) {
        return html.length;
      }
      return end + 1;
    }
    function extractHtmlSectionIds(markdown) {
      const sections = [];
      let index = 0;
      while (index < markdown.length) {
        const open = markdown.indexOf("<", index);
        if (open === -1) {
          break;
        }
        const close = markdown.indexOf(">", open + 1);
        if (close === -1) {
          break;
        }
        const tag = markdown.slice(open, close + 1);
        const id = readQuotedAttribute(tag, "id");
        if (id !== void 0) {
          sections.push(id);
        }
        const tagNameMatch = TAG_NAME_RE.exec(tag);
        const tagName = tagNameMatch?.[1]?.toLowerCase();
        if (tagName === "a") {
          const name = readQuotedAttribute(tag, "name");
          if (name !== void 0) {
            sections.push(name);
          }
        }
        index = close + 1;
      }
      return sections;
    }
    function removeDisableEnableRegions(markdown) {
      let result = markdown;
      while (true) {
        const disableIndex = indexOfCommentMarker(result, 0, "markdown-link-check-disable");
        if (disableIndex === -1) {
          break;
        }
        const enableIndex = indexOfCommentMarker(
          result,
          disableIndex + 1,
          "markdown-link-check-enable"
        );
        if (enableIndex === -1) {
          break;
        }
        const removeEnd = commentMarkerEnd(result, enableIndex, "markdown-link-check-enable");
        result = result.slice(0, disableIndex) + result.slice(removeEnd);
      }
      return result;
    }
    function removeTrailingDisableRegions(markdown) {
      let result = markdown;
      while (true) {
        const disableIndex = indexOfCommentMarker(result, 0, "markdown-link-check-disable");
        if (disableIndex === -1) {
          break;
        }
        const enableIndex = indexOfCommentMarker(
          result,
          disableIndex + 1,
          "markdown-link-check-enable"
        );
        if (enableIndex !== -1) {
          break;
        }
        result = result.slice(0, disableIndex);
      }
      return result;
    }
    function removeDisableNextLineRegions(markdown) {
      let result = "";
      let index = 0;
      while (index < markdown.length) {
        const markerIndex = indexOfCommentMarker(
          markdown,
          index,
          "markdown-link-check-disable-next-line"
        );
        if (markerIndex === -1) {
          result += markdown.slice(index);
          break;
        }
        result += markdown.slice(index, markerIndex);
        let cursor = commentMarkerEnd(markdown, markerIndex, "markdown-link-check-disable-next-line");
        if (markdown.startsWith("\r\n", cursor)) {
          cursor += 2;
        } else if (markdown[cursor] === "\n") {
          cursor += 1;
        }
        const lineEnd = markdown.indexOf("\n", cursor);
        if (lineEnd === -1) {
          index = markdown.length;
        } else if (markdown[lineEnd - 1] === "\r") {
          index = lineEnd + 1;
        } else {
          index = lineEnd + 1;
        }
      }
      return result;
    }
    function lineHasDisableLineMarker(line) {
      return indexOfCommentMarker(line, 0, "markdown-link-check-disable-line") !== -1;
    }
    function removeDisableLineRegions(markdown) {
      return markdown.split(/\r?\n/u).filter((line) => !lineHasDisableLineMarker(line)).join("\n");
    }
    function stripDisabledLinkCheckRegions(markdown) {
      let result = markdown;
      result = removeDisableEnableRegions(result);
      result = removeTrailingDisableRegions(result);
      result = removeDisableNextLineRegions(result);
      result = removeDisableLineRegions(result);
      return result;
    }
    function prepareMarkdownForHtmlSectionScan(markdown) {
      let prepared = removeCodeBlocks(markdown);
      prepared = removeHtmlComments(prepared);
      prepared = removeInlineCode(prepared);
      return prepared;
    }
    module.exports = {
      removeCodeBlocks,
      removeHtmlComments,
      removeInlineCode,
      extractHtmlSectionIds,
      stripDisabledLinkCheckRegions,
      prepareMarkdownForHtmlSectionScan,
      readQuotedAttribute,
      readUnquotedAttribute,
      readLinkAttribute: readLinkAttribute2,
      decodeHtmlCharacterReferences,
      readOpeningTagName: readOpeningTagName2,
      skipHtmlCommentInHtml: skipHtmlCommentInHtml2,
      skipBogusMarkupDeclaration: skipBogusMarkupDeclaration2
    };
  }
});

// extract-markdown-links.mts
import { marked } from "marked";

// extract-html-links.mts
var import_safe_markdown_parse = __toESM(require_safe_markdown_parse(), 1);
var TAG_SPECS = [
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
  { tag: "video", attr: "src" }
];
var TAG_SPEC_BY_NAME = new Map(TAG_SPECS.map((spec) => [spec.tag, spec.attr]));
function createLinkBuckets() {
  const buckets = /* @__PURE__ */ new Map();
  for (const spec of TAG_SPECS) {
    buckets.set(spec.tag, []);
  }
  return buckets;
}
function recordTagLink(buckets, tagSource) {
  const tagName = (0, import_safe_markdown_parse.readOpeningTagName)(tagSource);
  if (tagName === void 0) {
    return;
  }
  const attrName = TAG_SPEC_BY_NAME.get(tagName);
  if (attrName === void 0) {
    return;
  }
  const value = (0, import_safe_markdown_parse.readLinkAttribute)(tagSource, attrName);
  if (value === void 0 || value.length === 0) {
    return;
  }
  buckets.get(tagName)?.push(value);
}
function scanHtmlForLinkBuckets(html, buckets) {
  let index = 0;
  while (index < html.length) {
    const open = html.indexOf("<", index);
    if (open === -1) {
      return;
    }
    if (html.startsWith("<!--", open)) {
      index = (0, import_safe_markdown_parse.skipHtmlCommentInHtml)(html, open);
      continue;
    }
    if (html.startsWith("<!", open) || html.startsWith("<?", open)) {
      index = (0, import_safe_markdown_parse.skipBogusMarkupDeclaration)(html, open);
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
function extractHtmlLinks(html) {
  const buckets = createLinkBuckets();
  scanHtmlForLinkBuckets(html, buckets);
  const links = [];
  for (const spec of TAG_SPECS) {
    const bucket = buckets.get(spec.tag);
    if (bucket) {
      links.push(...bucket);
    }
  }
  return links;
}

// extract-markdown-links.mts
var markedConfiguredForLinkExtraction = false;
function ensureMarkedConfiguredForLinkExtraction() {
  if (markedConfiguredForLinkExtraction) {
    return;
  }
  marked.setOptions(
    Object.assign(/* @__PURE__ */ Object.create(null), { mangle: false })
  );
  markedConfiguredForLinkExtraction = true;
}
function extractMarkdownLinks(markdown, _extended = false) {
  ensureMarkedConfiguredForLinkExtraction();
  const parsed = marked.parse(markdown);
  if (typeof parsed !== "string") {
    throw new TypeError("marked.parse returned a Promise; synchronous markdown is required");
  }
  return extractHtmlLinks(parsed);
}
export {
  extractMarkdownLinks as default
};
