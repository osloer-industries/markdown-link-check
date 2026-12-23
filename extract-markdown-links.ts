import { marked } from "marked";
import { extractHtmlLinks } from "./extract-html-links.ts";

marked.setOptions({
  mangle: false,
});

/**
 * Extract URLs from markdown (inline/reference links, autolinks, images, and HTML).
 * Matches the behavior previously provided by markdown-link-extractor@4.
 *
 * @param markdown - Markdown source text.
 * @param _extended - Ignored; retained for backward compatibility with older callers.
 */
export default function extractMarkdownLinks(markdown: string, _extended = false): string[] {
  const html = marked.parse(markdown) as string;
  return extractHtmlLinks(html);
}