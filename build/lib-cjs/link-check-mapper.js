"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapSingleLink = mapSingleLink;
const link_check_1 = __importStar(require("link-check"));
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
            const result = new link_check_1.LinkCheckResult(options, link, 0, undefined);
            result.status = "ignored";
            mapCallback(null, result);
            return;
        }
    }
    const resolvedLink = applyReplacementPatterns(link, options, performSpecialReplacements);
    applyHttpHeadersForLink(options, resolvedLink, performSpecialReplacements);
    const sectionLink = resolveSectionLink(resolvedLink, options);
    if (sectionLink) {
        const result = new link_check_1.LinkCheckResult(options, sectionLink, sections.includes(sectionLink.substring(1)) ? 200 : 404, undefined);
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
            resolvedResult = new link_check_1.LinkCheckResult(options, resolvedLink, 500, err);
            resolvedResult.status = "error";
        }
        mapCallback(null, resolvedResult);
    });
}
