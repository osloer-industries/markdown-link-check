import { execFileSync, type ExecFileSyncOptions } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

export type NpmInvocation = {
  executable: string;
  argsPrefix: readonly string[];
  shell?: boolean;
};

export function npmInvocation(): NpmInvocation {
  const npmExecPath = process.env.npm_execpath;
  if (typeof npmExecPath === "string" && npmExecPath.length > 0 && existsSync(npmExecPath)) {
    if (npmExecPath.endsWith(".js")) {
      return { executable: process.execPath, argsPrefix: [npmExecPath] };
    }
    return { executable: npmExecPath, argsPrefix: [] };
  }
  const adjacent = join(dirname(process.execPath), process.platform === "win32" ? "npm.cmd" : "npm");
  if (existsSync(adjacent)) {
    return {
      executable: adjacent,
      argsPrefix: [],
      shell: process.platform === "win32" && adjacent.endsWith(".cmd"),
    };
  }
  throw new Error("Unable to locate npm without using PATH. Run via npm or install npm next to node.");
}

export function runNpm(args: readonly string[], options: ExecFileSyncOptions = {}): void {
  const { executable, argsPrefix, shell } = npmInvocation();
  execFileSync(executable, [...argsPrefix, ...args], { ...options, ...(shell ? { shell: true } : {}) });
}