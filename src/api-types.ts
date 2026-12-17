import type { LinkCheckResult } from "link-check";

export type ReporterFn = (
  err: Error | null | undefined,
  results: LinkCheckResult[] | undefined,
  opts: MarkdownLinkCheckOptions,
  filenameForOutput: string | undefined,
) => Promise<void>;

export interface MarkdownLinkCheckOptions extends Record<string, unknown> {
  projectBaseUrl?: string;
  baseUrl?: string;
  ignoreDisable?: boolean;
  showProgressBar?: boolean;
  quiet?: boolean;
  verbose?: boolean;
  progress?: boolean;
  retry?: boolean;
  retryOn429?: boolean;
  retryCount?: number;
  fallbackRetryDelay?: number | string;
  alive?: number[];
  aliveStatusCodes?: number[];
  reporters?: ReporterFn[];
  junitOutput?: string;
  config?: string;
  ignorePatterns?: Array<{ pattern: string | RegExp }>;
  replacementPatterns?: Array<{ pattern: string | RegExp; replacement: string; global?: boolean }>;
  httpHeaders?: Array<{ urls: string[]; headers: Record<string, string> }>;
  headers?: Record<string, string>;
  timeout?: number | string;
}

export type MarkdownLinkCheckCallback = (error: Error | null, results?: LinkCheckResult[]) => void;

/** Minimal xmlbuilder2 node surface used by the JUnit reporter. */
export interface XmlBuilderNode {
  ele(name: string, attrs?: Record<string, string | number>): XmlBuilderNode;
  att(name: string, value: string): void;
  txt(text: string): void;
  end(options?: { prettyPrint?: boolean }): string;
}