"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapSingleLink = mapSingleLink;
const link_check_1 = __importDefault(require("link-check"));
const link_check_2 = require("link-check");
function applyReplacementPatterns(link, options, performSpecialReplacements) {
    let resolvedLink = link;
    if (!options.replacementPatterns) {
        return resolvedLink;
    }
    for (const replacementPattern of options.replacementPatterns) {
        let pattern;
        if (replacementPattern.pattern instanceof RegExp) {
            pattern = replacementPattern.pattern;
        }
        else {
            const flags = replacementPattern.global ? "g" : "";
            pattern = new RegExp(replacementPattern.pattern, flags);
        }
        resolvedLink = resolvedLink.replace(pattern, performSpecialReplacements(replacementPattern.replacement, options));
    }
    return resolvedLink;
}
function rewriteHeaderValues(httpHeader, options, performSpecialReplacements) {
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
function applyHttpHeadersForLink(options, resolvedLink, performSpecialReplacements) {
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
function resolveSectionLink(resolvedLink, options) {
    if (resolvedLink.startsWith("#")) {
        return resolvedLink;
    }
    if ("baseUrl" in options &&
        typeof options.baseUrl === "string" &&
        resolvedLink.startsWith(options.baseUrl)) {
        const afterBase = resolvedLink.substring(options.baseUrl.length);
        if (/^\/*#/u.test(afterBase)) {
            return resolvedLink.replace(/^[^#]+/u, "");
        }
    }
    return null;
}
function mapSingleLink(link, context, mapCallback) {
    const { options, sections, bar, performSpecialReplacements } = context;
    if (options.ignorePatterns) {
        const shouldIgnore = options.ignorePatterns.some((ignorePattern) => ignorePattern.pattern instanceof RegExp
            ? ignorePattern.pattern.test(link)
            : new RegExp(ignorePattern.pattern).test(link));
        if (shouldIgnore) {
            const result = new link_check_2.LinkCheckResult(options, link, 0, undefined);
            result.status = "ignored";
            mapCallback(null, result);
            return;
        }
    }
    const resolvedLink = applyReplacementPatterns(link, options, performSpecialReplacements);
    applyHttpHeadersForLink(options, resolvedLink, performSpecialReplacements);
    const sectionLink = resolveSectionLink(resolvedLink, options);
    if (sectionLink) {
        const result = new link_check_2.LinkCheckResult(options, sectionLink, sections.includes(sectionLink.substring(1)) ? 200 : 404, undefined);
        mapCallback(null, result);
        return;
    }
    let numCalls = 0;
    (0, link_check_1.default)(resolvedLink, options, (err, result) => {
        if (numCalls > 0) {
            console.trace(`linkCheck called us back more than once for ${resolvedLink}. This is likely due to a server answering HEAD with 302 and a body, against the HTTP spec. Ignoring.`);
            return;
        }
        numCalls += 1;
        if (bar) {
            bar.tick();
        }
        let resolvedResult = result;
        if (err) {
            resolvedResult = new link_check_2.LinkCheckResult(options, resolvedLink, 500, err);
            resolvedResult.status = "error";
        }
        mapCallback(null, resolvedResult);
    });
}
