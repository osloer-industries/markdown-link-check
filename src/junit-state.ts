import type { LinkCheckResult } from "link-check";

import type { MarkdownLinkCheckOptions } from "./api-types.js";

export interface JunitFileResult {
  err: Error | null | undefined;
  results: LinkCheckResult[];
  opts: MarkdownLinkCheckOptions;
  filenameForOutput: string | undefined;
}

let junitResults: JunitFileResult[] | undefined;
let junitProcessedInputs = 0;
let totalInputs = 0;

export function resetJUnitBatch(expectedInputs: number): void {
  junitResults = [];
  junitProcessedInputs = 0;
  totalInputs = expectedInputs;
}

export function recordJUnitFileResult(entry: JunitFileResult): { processed: number; total: number } {
  if (!junitResults) {
    junitResults = [];
    junitProcessedInputs = 0;
  }
  junitResults.push(entry);
  junitProcessedInputs += 1;
  return { processed: junitProcessedInputs, total: totalInputs };
}

export function takeJUnitResultsForWrite(): JunitFileResult[] {
  const batch = junitResults ?? [];
  junitResults = undefined;
  junitProcessedInputs = 0;
  return batch;
}