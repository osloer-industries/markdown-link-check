declare module "async" {
  export function mapLimit<T, R>(
    collection: T[],
    limit: number,
    iteratee: (item: T, callback: (error: Error | null, result?: R) => void) => void,
    callback: (error: Error | null, results?: R[]) => void,
  ): void;
}

declare module "link-check" {
  export type LinkCheckOptions = Record<string, unknown>;
  export type LinkCheckCallback = (
    error: Error | null,
    result: LinkCheckResult,
  ) => void;
  export class LinkCheckResult {
    constructor(
      opts: LinkCheckOptions,
      link: string,
      statusCode: number,
      err: Error | null | undefined,
    );
    link: string;
    statusCode: number;
    err: Error | null;
    status: string;
  }
  export default function linkCheck(
    url: string,
    options: LinkCheckOptions,
    callback: LinkCheckCallback,
  ): void;
}

declare module "progress" {
  export default class ProgressBar {
    constructor(format: string, options: { complete?: string; incomplete?: string; width?: number; total: number });
    tick(): void;
  }
}