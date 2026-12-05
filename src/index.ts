import { mapLimit } from 'async';
import { LinkCheckResult } from 'link-check';
import markdownLinkExtractor from 'markdown-link-extractor';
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

function stripMarkdownLinkFromHeading(heading: string): string {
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
  const uniqueSections: string[] = [];
  for (let section of sections) {
    if (Object.hasOwn(uniq, section)) {
      const next = (uniq[section] ?? 0) + 1;
      uniq[section] = next;
      section = `${section}-${next}`;
    } else {
      uniq[section] = 0;
    }
    uniqueSections.push(section);
  }

  return uniqueSections;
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

  const links = markdownLinkExtractor(workingMarkdown);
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