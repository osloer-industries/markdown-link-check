import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";

import type { MarkdownLinkCheckOptions, ReporterFn, XmlBuilderNode } from "./api-types.js";
import type { LinkCheckResult } from "link-check";

const moduleRequire = createRequire(__filename);

export interface CommanderProgram {
  version(version: string): CommanderProgram;
  option(flags: string, description: string, parse?: (value: string) => unknown): CommanderProgram;
  arguments(name: string): CommanderProgram;
  action(fn: (filenamesOrUrls: string[]) => void): CommanderProgram;
  parse(argv: string[]): void;
  opts(): CommanderState;
}

export interface CommanderState {
  progress?: boolean;
  quiet?: boolean;
  verbose?: boolean;
  retry?: boolean;
  alive?: number[];
  reporters?: ReporterFn[];
  junitOutput?: string;
  config?: string;
  projectBaseUrl?: string;
  ignore?: string[];
}

export type MarkdownLinkCheckCallback = (
  error: Error | null,
  results?: LinkCheckResult[],
) => void;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCommandConstructor(value: unknown): value is new () => CommanderProgram {
  return typeof value === "function";
}

function isProxyAgentConstructor(
  value: unknown,
): value is new (options?: Record<string, unknown>) => object {
  return typeof value === "function";
}

function isMarkdownLinkCheckFn(
  value: unknown,
): value is (
  markdown: string,
  opts: MarkdownLinkCheckOptions,
  callback: MarkdownLinkCheckCallback,
) => void {
  return typeof value === "function";
}

function isNeedleModule(value: unknown): value is { get: (url: string, options?: Record<string, unknown>) => unknown } {
  return isRecord(value) && typeof value.get === "function";
}

function isXmlBuilderNode(value: unknown): value is XmlBuilderNode {
  return (
    isRecord(value) &&
    typeof value.ele === "function" &&
    typeof value.att === "function" &&
    typeof value.end === "function"
  );
}

export function createCommanderProgram(): CommanderProgram {
  const mod: unknown = moduleRequire("commander");
  if (!isRecord(mod)) {
    throw new Error("commander module export is invalid");
  }
  const CommandCandidate = mod.Command;
  if (!isCommandConstructor(CommandCandidate)) {
    throw new Error("commander module is missing Command export");
  }
  return new CommandCandidate();
}

export function loadMarkdownLinkCheckCallback(): (
  markdown: string,
  opts: MarkdownLinkCheckOptions,
  callback: MarkdownLinkCheckCallback,
) => void {
  const loaded: unknown = moduleRequire("./index.js");
  if (!isMarkdownLinkCheckFn(loaded)) {
    throw new Error("library entry export is invalid");
  }
  return loaded;
}

export function needleGet(url: string, options?: Record<string, unknown>): Readable {
  const loaded: unknown = moduleRequire("needle");
  if (!isNeedleModule(loaded)) {
    throw new Error("needle module export is invalid");
  }
  const stream: unknown = loaded.get(url, options);
  if (!(stream instanceof Readable)) {
    throw new TypeError("needle.get did not return a readable stream");
  }
  return stream;
}

export function createProxyAgent(options?: Record<string, unknown>): object {
  const loaded: unknown = moduleRequire("proxy-agent");
  if (!isRecord(loaded)) {
    throw new Error("proxy-agent module export is invalid");
  }
  const ProxyAgentCtor = loaded.ProxyAgent;
  if (!isProxyAgentConstructor(ProxyAgentCtor)) {
    throw new Error("proxy-agent module is missing ProxyAgent export");
  }
  return new ProxyAgentCtor(options);
}

export function createXmlDocument(spec: Record<string, string>): XmlBuilderNode {
  const loaded: unknown = moduleRequire("xmlbuilder2");
  if (!isRecord(loaded) || typeof loaded.create !== "function") {
    throw new Error("xmlbuilder2 module export is invalid");
  }
  const doc: unknown = loaded.create(spec);
  if (!isXmlBuilderNode(doc)) {
    throw new Error("xmlbuilder2 create() returned unexpected value");
  }
  return doc;
}

function resolvePackageJsonPath(): string {
  let dir = __dirname;
  for (;;) {
    const candidate = join(dir, "package.json");
    if (existsSync(candidate)) {
      return candidate;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error("package.json not found");
    }
    dir = parent;
  }
}

export function readPackageVersion(): string {
  const parsed: unknown = JSON.parse(readFileSync(resolvePackageJsonPath(), "utf8"));
  if (!isRecord(parsed) || typeof parsed.version !== "string") {
    throw new Error("package.json version is missing");
  }
  return parsed.version;
}

export function isReporterName(name: string): name is "default" | "junit" {
  return name === "default" || name === "junit";
}