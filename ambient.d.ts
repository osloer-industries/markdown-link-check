declare module "link-check" {
  export type LinkCheckOptions = Record<string, unknown>;

  export class LinkCheckResult {
    constructor(opts: LinkCheckOptions, link: string, statusCode: number, err: unknown);
    status: string;
    statusCode?: number;
    link: string;
    err?: unknown;
  }

  export type LinkCheckCallback = (error: Error | null, result: LinkCheckResult) => void;

  export default function linkCheck(
    url: string,
    options: LinkCheckOptions,
    callback: LinkCheckCallback,
  ): void;
}

declare module "markdown-link-extractor" {
  export default function markdownLinkExtractor(markdown: string): string[];
}

declare module "progress" {
  export default class ProgressBar {
    constructor(format: string, options: Record<string, unknown>);
    tick(): void;
  }
}

declare module "async" {
  export function mapLimit<T, R>(
    items: readonly T[],
    limit: number,
    iteratee: (item: T, callback: (error: Error | null, result?: R) => void) => void,
    callback: (error: Error | null, results?: R[]) => void,
  ): void;

  const asyncDefault: {
    mapLimit: typeof mapLimit;
  };
  export default asyncDefault;
}

declare module "needle" {
  import type { EventEmitter } from "node:events";

  interface NeedleModule {
    get(
      url: string,
      options?: Record<string, unknown>,
    ): EventEmitter & { on(event: string, listener: (...args: unknown[]) => void): void };
  }

  const needle: NeedleModule;
  export default needle;
}

declare module "proxy-agent" {
  export class ProxyAgent {
    constructor(options?: Record<string, unknown>);
  }
}
