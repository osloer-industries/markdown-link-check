#!/usr/bin/env node
/**
 * Fail when SonarCloud reports OPEN or CONFIRMED issues on the default branch
 * (push and schedule), using the same settle polling as the org PR gate.
 */

const DEFAULT_SONAR_HOST = "https://sonarcloud.io";
const DEFAULT_SETTLE_POLLS = 3;
const DEFAULT_MIN_POLLS = 3;

interface SonarIssue {
  key?: string;
  rule: string;
  severity: string;
  component: string;
  line?: number;
  message: string;
}

interface IssuesSearchPage {
  total: number;
  issues: SonarIssue[];
  paging?: { total?: number };
}

function basicAuthHeader(token: string): string {
  const credentials = token + ":";
  return "Basic " + Buffer.from(credentials, "utf8").toString("base64");
}

function parsePositiveInt(raw: string | undefined, fallback: number, name: string): number {
  const value = Number(raw ?? String(fallback));
  if (!Number.isInteger(value) || value < 1) {
    console.error(`::error::${name} must be a positive integer.`);
    process.exit(1);
  }
  return value;
}

function issueSetFingerprint(issues: readonly SonarIssue[]): string {
  return issues
    .map((issue) => {
      if (issue.key) {
        return issue.key;
      }
      const line = issue.line ?? 0;
      return `${issue.rule}:${issue.component}:${line}`;
    })
    .toSorted((a, b) => a.localeCompare(b))
    .join("\n");
}

function stripComponentPath(projectKey: string, component: string): string {
  const prefix = `${projectKey}:`;
  if (component.startsWith(prefix)) {
    return component.slice(prefix.length);
  }
  return component;
}

async function sonarGetJson<T>(host: string, token: string, path: string): Promise<T> {
  const url = `${host}${path}`;
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: basicAuthHeader(token),
    },
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(
      `SonarCloud API ${path} returned HTTP ${response.status}: ${text.slice(0, 500)}`,
    );
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`SonarCloud API ${path} returned invalid JSON`);
  }
}

function issuesSearchPath(
  organization: string,
  projectKey: string,
  branch: string,
  page: number,
  pageSize: number,
): string {
  return (
    `/api/issues/search?organization=${encodeURIComponent(organization)}` +
    `&componentKeys=${encodeURIComponent(projectKey)}` +
    `&branch=${encodeURIComponent(branch)}` +
    "&issueStatuses=OPEN,CONFIRMED" +
    "&resolved=false" +
    `&ps=${pageSize}&p=${page}`
  );
}

async function fetchOpenIssues(
  host: string,
  token: string,
  organization: string,
  projectKey: string,
  branch: string,
): Promise<SonarIssue[]> {
  const pageSize = 500;
  const collected: SonarIssue[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;

  while (collected.length < total) {
    const path = issuesSearchPath(organization, projectKey, branch, page, pageSize);
    const data = await sonarGetJson<IssuesSearchPage>(host, token, path);
    total = Number(data.total ?? data.paging?.total ?? 0);
    const issues = Array.isArray(data.issues) ? data.issues : [];
    collected.push(...issues);
    if (issues.length === 0 || collected.length >= total) {
      break;
    }
    page += 1;
  }

  return collected;
}

async function fetchOpenIssuesWhenSettled(options: {
  host: string;
  token: string;
  organization: string;
  projectKey: string;
  branch: string;
  pollIntervalMs: number;
  deadlineMs: number;
  settlePolls: number;
  minPollsBeforeSettle: number;
}): Promise<SonarIssue[]> {
  const pollOnce = async (state: {
    stableReads: number;
    lastFingerprint: string;
    pollsCompleted: number;
  }): Promise<SonarIssue[]> => {
    if (Date.now() >= options.deadlineMs) {
      throw new Error(
        `Timed out waiting for SonarCloud open-issue index to stabilise on branch ${options.branch}.`,
      );
    }

    const issues = await fetchOpenIssues(
      options.host,
      options.token,
      options.organization,
      options.projectKey,
      options.branch,
    );
    const pollsCompleted = state.pollsCompleted + 1;
    const fingerprint = issueSetFingerprint(issues);

    if (fingerprint === state.lastFingerprint) {
      const stableReads = state.stableReads + 1;
      if (stableReads >= options.settlePolls && pollsCompleted >= options.minPollsBeforeSettle) {
        console.log(
          `SonarCloud open-issue list stable across ${options.settlePolls} poll(s) after ${pollsCompleted} poll(s) (${issues.length} issue(s)).`,
        );
        return issues;
      }
      await new Promise((resolve) => setTimeout(resolve, options.pollIntervalMs));
      return pollOnce({
        stableReads,
        lastFingerprint: state.lastFingerprint,
        pollsCompleted,
      });
    }

    console.log(
      `SonarCloud open-issue count changed (${issues.length}); waiting for issue index to settle.`,
    );
    await new Promise((resolve) => setTimeout(resolve, options.pollIntervalMs));
    return pollOnce({
      stableReads: 1,
      lastFingerprint: fingerprint,
      pollsCompleted,
    });
  };

  return pollOnce({
    stableReads: 0,
    lastFingerprint: "",
    pollsCompleted: 0,
  });
}

function printIssues(
  host: string,
  projectKey: string,
  branch: string,
  issues: SonarIssue[],
): void {
  const pageUrl =
    `${host}/project/issues?id=${encodeURIComponent(projectKey)}` +
    `&branch=${encodeURIComponent(branch)}`;
  console.error(`::error::SonarCloud reports ${issues.length} open issue(s) on branch ${branch}.`);
  console.error(`Issues in SonarCloud: ${pageUrl}`);
  for (const issue of issues) {
    const file = stripComponentPath(projectKey, issue.component ?? "");
    const line = issue.line ?? "?";
    const rule = issue.rule ?? "unknown-rule";
    const severity = issue.severity ?? "UNKNOWN";
    const message = (issue.message ?? "").replaceAll(/\s+/g, " ").trim();
    console.error(`  [${severity}] ${rule} — ${file}:${line} — ${message}`);
  }
}

async function main(): Promise<number> {
  const token = (process.env.SONAR_TOKEN ?? "").trim();
  if (token.length === 0) {
    console.error(
      "::error::SONAR_TOKEN is required. Configure a repository or organization Actions secret.",
    );
    return 1;
  }

  const eventName = (process.env.GITHUB_EVENT_NAME ?? "").trim();
  if (eventName === "pull_request") {
    console.error(
      "::error::sonarcloud-zero-open-issues-branch.ts is for non-pull_request CI events only.",
    );
    return 1;
  }

  const organization = (process.env.SONAR_ORGANIZATION ?? "osloer-industries").trim();
  const projectKey = (process.env.SONAR_PROJECT_KEY ?? "").trim();
  if (projectKey.length === 0) {
    console.error("::error::SONAR_PROJECT_KEY is required.");
    return 1;
  }

  const branch = (process.env.SONAR_BRANCH ?? "").trim();
  if (branch.length === 0) {
    console.error("::error::SONAR_BRANCH is required (e.g. github.ref_name).");
    return 1;
  }

  const timeoutMinutes = Number(process.env.SONAR_WAIT_TIMEOUT_MINUTES ?? "20");
  if (!Number.isFinite(timeoutMinutes) || timeoutMinutes <= 0) {
    console.error("::error::SONAR_WAIT_TIMEOUT_MINUTES must be a positive number.");
    return 1;
  }

  const pollIntervalSeconds = Number(process.env.SONAR_POLL_INTERVAL_SECONDS ?? "10");
  if (!Number.isFinite(pollIntervalSeconds) || pollIntervalSeconds <= 0) {
    console.error("::error::SONAR_POLL_INTERVAL_SECONDS must be a positive number.");
    return 1;
  }

  const settlePolls = parsePositiveInt(
    process.env.SONAR_ISSUES_SETTLE_POLLS,
    DEFAULT_SETTLE_POLLS,
    "SONAR_ISSUES_SETTLE_POLLS",
  );
  const minPollsBeforeSettle = parsePositiveInt(
    process.env.SONAR_ISSUES_MIN_POLLS,
    DEFAULT_MIN_POLLS,
    "SONAR_ISSUES_MIN_POLLS",
  );
  if (minPollsBeforeSettle < settlePolls) {
    console.error(
      "::error::SONAR_ISSUES_MIN_POLLS must be at least SONAR_ISSUES_SETTLE_POLLS.",
    );
    return 1;
  }

  const host = (process.env.SONAR_HOST ?? DEFAULT_SONAR_HOST).replace(/\/$/, "");
  const startedAtMs = Date.now();
  const deadlineMs = startedAtMs + Math.round(timeoutMinutes * 60 * 1000);

  const issues = await fetchOpenIssuesWhenSettled({
    host,
    token,
    organization,
    projectKey,
    branch,
    pollIntervalMs: Math.round(pollIntervalSeconds * 1000),
    deadlineMs,
    settlePolls,
    minPollsBeforeSettle,
  });

  if (issues.length === 0) {
    console.log(
      `SonarCloud zero open issues: no OPEN or CONFIRMED issues on branch ${branch}.`,
    );
    return 0;
  }

  printIssues(host, projectKey, branch, issues);
  return 1;
}

function formatCaughtError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return JSON.stringify(error);
}

main().catch((error: unknown) => {
  console.error(`::error::${formatCaughtError(error)}`);
  process.exit(1);
});