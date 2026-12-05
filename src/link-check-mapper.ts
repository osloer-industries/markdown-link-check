import linkCheck from "link-check";
import { LinkCheckResult } from "link-check";

import type { MarkdownLinkCheckOptions } from "./api-types.js";

interface ProgressTick {
  tick(): void;
}

export interface MapSingleLinkContext {
  options: MarkdownLinkCheckOptions;
  sections: readonly string[];
  bar?: ProgressTick;
  performSpecialReplacements: (value: string, opts: MarkdownLinkCheckOptions) => string;
}

function applyReplacementPatterns(
  link: string,
  options: MarkdownLinkCheckOptions,
  performSpecialReplacements: (value: string, opts: MarkdownLinkCheckOptions) => string,
): string {
  let resolvedLink = link;
  if (!options.replacementPatterns) {
    return resolvedLink;
  }
  for (const replacementPattern of options.replacementPatterns) {
    let pattern: RegExp;
    if (replacementPattern.pattern instanceof RegExp) {
      pattern = replacementPattern.pattern;
    } else {
      const flags = replacementPattern.global ? "g" : "";
      pattern = new RegExp(replacementPattern.pattern, flags);
    }
    resolvedLink = resolvedLink.replace(
      pattern,
      performSpecialReplacements(replacementPattern.replacement, options),
    );
  }
  return resolvedLink;
}

function rewriteHeaderValues(
  httpHeader: NonNullable<MarkdownLinkCheckOptions["httpHeaders"]>[number],
  options: MarkdownLinkCheckOptions,
  performSpecialReplacements: (value: string, opts: MarkdownLinkCheckOptions) => string,
): void {
  if (!httpHeader.headers) {
    return;
  }
  for (const header of Object.keys(httpHeader.headers)) {
    const headerValue = httpHeader.headers[header];
    if (headerValue !== undefined) {
      httpHeader.headers[header] = performSpecialReplacements(headerValue, options);
    }
  }
}

function applyHttpHeadersForLink(
  options: MarkdownLinkCheckOptions,
  resolvedLink: string,
  performSpecialReplacements: (value: string, opts: MarkdownLinkCheckOptions) => string,
): void {
  options.headers = {};
  if (!options.httpHeaders) {
    return;
  }
  for (const httpHeader of options.httpHeaders) {
    rewriteHeaderValues(httpHeader, options, performSpecialReplacements);
    const matched = httpHeader.urls.some((url) => resolvedLink.startsWith(url));
    if (matched) {
      Object.assign(options.headers, httpHeader.headers);
    }
  }
}

function resolveSectionLink(
  resolvedLink: string,
  options: MarkdownLinkCheckOptions,
): string | null {
  if (resolvedLink.startsWith("#")) {
    return resolvedLink;
  }
  if (
    "baseUrl" in options &&
    typeof options.baseUrl === "string" &&
    resolvedLink.startsWith(options.baseUrl)
  ) {
    const afterBase = resolvedLink.substring(options.baseUrl.length);
    if (/^\/*#/u.test(afterBase)) {
      return resolvedLink.replace(/^[^#]+/u, "");
    }
  }
  return null;
}

export function mapSingleLink(
  link: string,
  context: MapSingleLinkContext,
  mapCallback: (error: Error | null, result?: LinkCheckResult) => void,
): void {
  const { options, sections, bar, performSpecialReplacements } = context;
  if (options.ignorePatterns) {
    const shouldIgnore = options.ignorePatterns.some((ignorePattern) =>
      ignorePattern.pattern instanceof RegExp
        ? ignorePattern.pattern.test(link)
        : new RegExp(ignorePattern.pattern).test(link),
    );
    if (shouldIgnore) {
      const result = new LinkCheckResult(options, link, 0, undefined);
      result.status = "ignored";
      mapCallback(null, result);
      return;
    }
  }

  const resolvedLink = applyReplacementPatterns(link, options, performSpecialReplacements);
  applyHttpHeadersForLink(options, resolvedLink, performSpecialReplacements);

  const sectionLink = resolveSectionLink(resolvedLink, options);
  if (sectionLink) {
    const result = new LinkCheckResult(
      options,
      sectionLink,
      sections.includes(sectionLink.substring(1)) ? 200 : 404,
      undefined,
    );
    mapCallback(null, result);
    return;
  }

  let numCalls = 0;
  linkCheck(resolvedLink, options, (err: Error | null, result: LinkCheckResult) => {
    if (numCalls > 0) {
      console.trace(
        `linkCheck called us back more than once for ${resolvedLink}. This is likely due to a server answering HEAD with 302 and a body, against the HTTP spec. Ignoring.`,
      );
      return;
    }
    numCalls += 1;
    if (bar) {
      bar.tick();
    }
    let resolvedResult = result;
    if (err) {
      resolvedResult = new LinkCheckResult(options, resolvedLink, 500, err);
      resolvedResult.status = "error";
    }
    mapCallback(null, resolvedResult);
  });
}