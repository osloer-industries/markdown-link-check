import { marked } from "marked";
import { extractHtmlLinks } from "./extract-html-links.mjs";
let markedConfiguredForLinkExtraction = false;
function ensureMarkedConfiguredForLinkExtraction() {
    if (markedConfiguredForLinkExtraction) {
        return;
    }
    marked.setOptions(Object.assign(Object.create(null), { mangle: false }));
    markedConfiguredForLinkExtraction = true;
}
/**
 * Extract URLs from markdown (inline/reference links, autolinks, images, and HTML).
 * Matches the behavior previously provided by markdown-link-extractor@4.
 *
 * @param markdown - Markdown source text.
 * @param _extended - Ignored; retained for backward compatibility with older callers.
 */
export default function extractMarkdownLinks(markdown, _extended = false) {
    ensureMarkedConfiguredForLinkExtraction();
    const parsed = marked.parse(markdown);
    if (typeof parsed !== "string") {
        throw new TypeError("marked.parse returned a Promise; synchronous markdown is required");
    }
    return extractHtmlLinks(parsed);
}
