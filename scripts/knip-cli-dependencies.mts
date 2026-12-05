/**
 * Knip entry only: the CLI loads these packages via createRequire in src/cli-require.ts
 * because Commander 15+ is ESM-only while the published CLI stays CommonJS.
 */
import { Command } from "commander";
import needle from "needle";
import { ProxyAgent } from "proxy-agent";
import { create as createXmlDocument } from "xmlbuilder2";

export const knipCliDependencyRefs = [Command, needle, ProxyAgent, createXmlDocument] as const;