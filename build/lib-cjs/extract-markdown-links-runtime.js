"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_module_1 = require("node:module");
const node_path_1 = require("node:path");
function hasDefaultExport(moduleValue) {
    return 'default' in moduleValue;
}
function isUnknownCallable(fn) {
    return typeof fn === 'function';
}
function wrapExtract(fn) {
    return (markdown, extended) => {
        const result = fn(markdown, extended);
        if (!Array.isArray(result) || !result.every((entry) => typeof entry === 'string')) {
            throw new TypeError('extract-markdown-links returned invalid link list');
        }
        return result;
    };
}
function readDefaultExport(moduleValue) {
    if (typeof moduleValue !== 'object' || moduleValue === null) {
        throw new TypeError('extract-markdown-links.mjs did not load as an object');
    }
    if (!hasDefaultExport(moduleValue)) {
        throw new TypeError('extract-markdown-links.mjs has no default export');
    }
    const extractFn = moduleValue.default;
    if (!isUnknownCallable(extractFn)) {
        throw new TypeError('extract-markdown-links.mjs default export is not a function');
    }
    return wrapExtract(extractFn);
}
const moduleRequire = (0, node_module_1.createRequire)(__filename);
const extractMarkdownLinks = readDefaultExport(moduleRequire((0, node_path_1.join)(__dirname, '../../dist/extractors/extract-markdown-links.mjs')));
exports.default = extractMarkdownLinks;
