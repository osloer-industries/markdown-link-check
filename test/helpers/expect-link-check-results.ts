interface LinkCheckResult {
  readonly statusCode: number;
  readonly status: string;
}

/** Minimal expect.js surface used by Mocha tests. */
interface ExpectAssertion {
  to: {
    be(value: unknown): void;
  };
}

export function expectLinkCheckResults(
  expect: ExpectAssertion,
  results: readonly LinkCheckResult[],
  expected: readonly LinkCheckResult[],
): void {
  expect(results.length).to.be(expected.length);

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const row = expected[i];
    if (result === undefined || row === undefined) {
      throw new Error(`Missing result row at index ${String(i)}`);
    }
    expect(result.statusCode).to.be(row.statusCode);
    expect(result.status).to.be(row.status);
  }
}