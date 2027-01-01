import type { LinkCheckOptions } from "link-check";

export function isHttpLink(target: string): boolean;

export function isSkippableLink(target: string): boolean;

export function patternFromIgnoreEntry(ignorePattern: unknown): RegExp;

export function shouldIgnoreLink(link: string, ignorePatterns: readonly unknown[]): boolean;

export type ResolveRepositoryLinkResult =
  | { ok: true }
  | { ok: false; resolved: string };

export function resolveRepositoryLink(
  markdownFilePath: string,
  target: string,
): ResolveRepositoryLinkResult;

export function checkHttpLink(url: string, options: LinkCheckOptions): Promise<void>;

export function checkMarkdownFileLinks(
  markdown: string,
  markdownFilePath: string,
  linkCheckOptions?: LinkCheckOptions,
): Promise<void>;