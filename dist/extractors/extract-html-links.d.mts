/**
 * Extract `href` / `src` targets from HTML using the same tag set and ordering as
 * html-link-extractor (cheerio walks tag names in a fixed order, not document order).
 */
export declare function extractHtmlLinks(html: string): string[];
