import { mapLimit } from 'async';
import { LinkCheckResult } from 'link-check';
import extractMarkdownLinks from './extract-markdown-links-runtime.js';
import ProgressBar from 'progress';

import type { MarkdownLinkCheckCallback, MarkdownLinkCheckOptions } from './api-types.js';
import { mapSingleLink } from './link-check-mapper.js';
import {
  extractHtmlSectionIds,
  prepareMarkdownForHtmlSectionScan,
  removeCodeBlocks,
  stripDisabledLinkCheckRegions,
} from './safe-markdown-parse.js';

const envVarPatternMatcher = /(?<pattern>\{\{env\.(?<name>[a-zA-Z0-9\-_]+)\}\})/u;

function performSpecialReplacements(str: string, opts: MarkdownLinkCheckOptions): string {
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

function extractHtmlSections(markdown: string): string[] {
  return extractHtmlSectionIds(prepareMarkdownForHtmlSectionScan(markdown));
}

function isHeadingLinkTarget(url: string): boolean {
  return (
    url.startsWith("#") ||
    url.startsWith("/") ||
    url.startsWith("./") ||
    url.startsWith("http://") ||
    url.startsWith("https://")
  );
}

/** Same rule as the legacy CLI: only strip the first in-heading link with a URL/fragment target. */
function stripMarkdownLinkFromHeading(heading: string): string {
  let searchFrom = 0;
  while (searchFrom < heading.length) {
    const openBracket = heading.indexOf("[", searchFrom);
    if (openBracket === -1) {
      break;
    }
    const closeBracket = heading.indexOf("]", openBracket + 1);
    if (closeBracket === -1) {
      break;
    }
    if (closeBracket + 1 >= heading.length || heading[closeBracket + 1] !== "(") {
      searchFrom = openBracket + 1;
      continue;
    }
    const openParen = closeBracket + 1;
    const closeParen = heading.indexOf(")", openParen + 1);
    if (closeParen === -1) {
      break;
    }
    const url = heading.slice(openParen + 1, closeParen);
    if (!isHeadingLinkTarget(url)) {
      searchFrom = openBracket + 1;
      continue;
    }
    const label = heading.slice(openBracket + 1, closeBracket);
    return heading.slice(0, openBracket) + label + heading.slice(closeParen + 1);
  }
  return heading;
}

function extractSections(markdown: string): string[] {
  let prepared = removeCodeBlocks(markdown);
  const sectionTitles = prepared.match(/^#+ .*$/gmu) ?? [];

  const sections = sectionTitles.map((section) =>
    encodeURIComponent(
      stripMarkdownLinkFromHeading(section)
        .toLowerCase()
        .replace(/^#+\s*/u, '')
        .replace(/[^\p{L}\p{Nd}\p{Nl}\s_\-`]/gu, '')
        .replaceAll('*', '')
        .replaceAll('`', '')
        .replace(/\s/gu, '-')
    )
  );

  const uniq: Record<string, number> = {};
  for (let section of sections) {
    if (section in uniq) {
      uniq[section] = (uniq[section] ?? 0) + 1;
      section = `${section}-${uniq[section]}`;
    }
    uniq[section] = 0;
  }

  return Object.keys(uniq);
}

function markdownLinkCheck(
  markdown: string,
  opts: MarkdownLinkCheckOptions | MarkdownLinkCheckCallback,
  callback?: MarkdownLinkCheckCallback
): void {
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
    workingMarkdown = stripDisabledLinkCheckRegions(markdown);
  }

  const links = extractMarkdownLinks(workingMarkdown);
  const sections = extractSections(workingMarkdown).concat(extractHtmlSections(workingMarkdown));
  const linksCollection = [...new Set(links)];
  const bar = options.showProgressBar
    ? new ProgressBar('Checking... [:bar] :percent', {
        complete: '=',
        incomplete: ' ',
        width: 25,
        total: linksCollection.length,
      })
    : undefined;

  mapLimit(
    linksCollection,
    2,
    (link: string, mapCallback: (error: Error | null, result?: LinkCheckResult) => void) => {
      const context = bar
        ? { options, sections, bar, performSpecialReplacements }
        : { options, sections, performSpecialReplacements };
      mapSingleLink(link, context, mapCallback);
    },
    callback
  );
}

export = markdownLinkCheck;