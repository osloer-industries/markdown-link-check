"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
const async_1 = require("async");
const markdown_link_extractor_1 = __importDefault(require("markdown-link-extractor"));
const progress_1 = __importDefault(require("progress"));
const link_check_mapper_js_1 = require("./link-check-mapper.js");
const safe_markdown_parse_js_1 = require("./safe-markdown-parse.js");
const envVarPatternMatcher = /(?<pattern>\{\{env\.(?<name>[a-zA-Z0-9\-_]+)\}\})/u;
function performSpecialReplacements(str, opts) {
    let output = str.replace('{{BASEURL}}', opts.projectBaseUrl ?? '');
    let envVarMatch = envVarPatternMatcher.exec(output);
    while (envVarMatch?.groups?.pattern && envVarMatch.groups.name) {
        const envVarPattern = envVarMatch.groups.pattern;
        const envVarName = envVarMatch.groups.name;
        const envVarPatternReplacement = process.env[envVarName] ?? '';
        output = output.replace(envVarPattern, envVarPatternReplacement);
        envVarMatch = envVarPatternMatcher.exec(output);
    }
    return output;
}
function extractHtmlSections(markdown) {
    return (0, safe_markdown_parse_js_1.extractHtmlSectionIds)((0, safe_markdown_parse_js_1.prepareMarkdownForHtmlSectionScan)(markdown));
}
function stripMarkdownLinkFromHeading(heading) {
    const openBracket = heading.indexOf("[");
    if (openBracket === -1) {
        return heading;
    }
    const closeBracket = heading.indexOf("]", openBracket + 1);
    if (closeBracket === -1) {
        return heading;
    }
    const openParen = heading.indexOf("(", closeBracket + 1);
    if (openParen === -1) {
        return heading;
    }
    const closeParen = heading.indexOf(")", openParen + 1);
    if (closeParen === -1) {
        return heading;
    }
    const label = heading.slice(openBracket + 1, closeBracket);
    return heading.slice(0, openBracket) + label + heading.slice(closeParen + 1);
}
function extractSections(markdown) {
    let prepared = (0, safe_markdown_parse_js_1.removeCodeBlocks)(markdown);
    const sectionTitles = prepared.match(/^#+ .*$/gmu) ?? [];
    const sections = sectionTitles.map((section) => encodeURIComponent(stripMarkdownLinkFromHeading(section)
        .toLowerCase()
        .replace(/^#+\s*/u, '')
        .replace(/[^\p{L}\p{Nd}\p{Nl}\s_\-`]/gu, '')
        .replaceAll('*', '')
        .replaceAll('`', '')
        .replace(/\s/gu, '-')));
    const uniq = {};
    const uniqueSections = [];
    for (let section of sections) {
        if (Object.hasOwn(uniq, section)) {
            const next = (uniq[section] ?? 0) + 1;
            uniq[section] = next;
            section = `${section}-${next}`;
        }
        else {
            uniq[section] = 0;
        }
        uniqueSections.push(section);
    }
    return uniqueSections;
}
function markdownLinkCheck(markdown, opts, callback) {
    if (typeof opts === 'function') {
        callback = opts;
        opts = {};
    }
    const options = opts;
    if (!callback) {
        throw new Error('markdown-link-check requires a callback');
    }
    let workingMarkdown = markdown;
    if (!options.ignoreDisable) {
        workingMarkdown = (0, safe_markdown_parse_js_1.stripDisabledLinkCheckRegions)(markdown);
    }
    const links = (0, markdown_link_extractor_1.default)(workingMarkdown);
    const sections = extractSections(workingMarkdown).concat(extractHtmlSections(workingMarkdown));
    const linksCollection = [...new Set(links)];
    const bar = options.showProgressBar
        ? new progress_1.default('Checking... [:bar] :percent', {
            complete: '=',
            incomplete: ' ',
            width: 25,
            total: linksCollection.length,
        })
        : undefined;
    (0, async_1.mapLimit)(linksCollection, 2, (link, mapCallback) => {
        const context = bar
            ? { options, sections, bar, performSpecialReplacements }
            : { options, sections, performSpecialReplacements };
        (0, link_check_mapper_js_1.mapSingleLink)(link, context, mapCallback);
    }, callback);
}
module.exports = markdownLinkCheck;
