"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseLoadedConfigJson = parseLoadedConfigJson;
function isRecord(value) {
    return typeof value === "object" && value !== null;
}
function readIgnorePatterns(value) {
    if (!Array.isArray(value)) {
        return undefined;
    }
    const patterns = [];
    for (const item of value) {
        if (!isRecord(item)) {
            continue;
        }
        const pattern = item.pattern;
        if (typeof pattern === "string") {
            patterns.push({ pattern });
        }
    }
    return patterns.length > 0 ? patterns : undefined;
}
function readReplacementPatterns(value) {
    if (!Array.isArray(value)) {
        return undefined;
    }
    const patterns = [];
    for (const item of value) {
        if (!isRecord(item)) {
            continue;
        }
        const pattern = item.pattern;
        const replacement = item.replacement;
        if (typeof pattern === "string" && typeof replacement === "string") {
            const entry = {
                pattern,
                replacement,
            };
            if (typeof item.global === "boolean") {
                entry.global = item.global;
            }
            patterns.push(entry);
        }
    }
    return patterns.length > 0 ? patterns : undefined;
}
function readHttpHeaders(value) {
    if (!Array.isArray(value)) {
        return undefined;
    }
    const headers = [];
    for (const item of value) {
        if (!isRecord(item) || !Array.isArray(item.urls)) {
            continue;
        }
        const urls = item.urls.filter((url) => typeof url === "string");
        const headerBlock = item.headers;
        if (!isRecord(headerBlock)) {
            continue;
        }
        const headerMap = {};
        for (const [key, headerValue] of Object.entries(headerBlock)) {
            if (typeof headerValue === "string") {
                headerMap[key] = headerValue;
            }
        }
        headers.push({ urls, headers: headerMap });
    }
    return headers.length > 0 ? headers : undefined;
}
function readNumberList(value) {
    if (!Array.isArray(value)) {
        return undefined;
    }
    const numbers = value.filter((entry) => typeof entry === "number");
    return numbers.length === value.length ? numbers : undefined;
}
function parseLoadedConfigJson(text) {
    const parsed = JSON.parse(text);
    if (!isRecord(parsed)) {
        throw new Error("Config file must contain a JSON object");
    }
    const config = {};
    const ignorePatterns = readIgnorePatterns(parsed.ignorePatterns);
    if (ignorePatterns !== undefined) {
        config.ignorePatterns = ignorePatterns;
    }
    const replacementPatterns = readReplacementPatterns(parsed.replacementPatterns);
    if (replacementPatterns !== undefined) {
        config.replacementPatterns = replacementPatterns;
    }
    const httpHeaders = readHttpHeaders(parsed.httpHeaders);
    if (httpHeaders !== undefined) {
        config.httpHeaders = httpHeaders;
    }
    if (typeof parsed.timeout === "number" || typeof parsed.timeout === "string") {
        config.timeout = parsed.timeout;
    }
    if (typeof parsed.ignoreDisable === "boolean") {
        config.ignoreDisable = parsed.ignoreDisable;
    }
    if (typeof parsed.retryOn429 === "boolean") {
        config.retryOn429 = parsed.retryOn429;
    }
    if (typeof parsed.retryCount === "number") {
        config.retryCount = parsed.retryCount;
    }
    if (typeof parsed.fallbackRetryDelay === "number" || typeof parsed.fallbackRetryDelay === "string") {
        config.fallbackRetryDelay = parsed.fallbackRetryDelay;
    }
    const aliveStatusCodes = readNumberList(parsed.aliveStatusCodes);
    if (aliveStatusCodes !== undefined) {
        config.aliveStatusCodes = aliveStatusCodes;
    }
    return config;
}
