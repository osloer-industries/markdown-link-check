import { createRequire } from 'node:module';
import { join } from 'node:path';

export type ExtractMarkdownLinksFn = (markdown: string, extended?: boolean) => string[];

function hasDefaultExport(moduleValue: object): moduleValue is { default: unknown } {
  return 'default' in moduleValue;
}

function isUnknownCallable(fn: unknown): fn is (...args: unknown[]) => unknown {
  return typeof fn === 'function';
}

function wrapExtract(fn: (...args: unknown[]) => unknown): ExtractMarkdownLinksFn {
  return (markdown: string, extended?: boolean) => {
    const result = fn(markdown, extended);
    if (!Array.isArray(result) || !result.every((entry) => typeof entry === 'string')) {
      throw new TypeError('extract-markdown-links returned invalid link list');
    }
    return result;
  };
}

function readDefaultExport(moduleValue: unknown): ExtractMarkdownLinksFn {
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

const moduleRequire = createRequire(__filename);

const extractMarkdownLinks = readDefaultExport(
  moduleRequire(join(__dirname, '../../dist/extractors/extract-markdown-links.mjs')),
);

export default extractMarkdownLinks;