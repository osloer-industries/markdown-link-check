import path from 'node:path';
import { spawn, type ChildProcessWithoutNullStreams, type SpawnOptions } from 'node:child_process';

export const cliPath = path.join(__dirname, '..', '..', 'markdown-link-check.js');

export function spawnMarkdownLinkCheck(
  cliArgs: readonly string[],
  spawnOptions?: SpawnOptions,
): ChildProcessWithoutNullStreams {
  return spawn(process.execPath, [cliPath, ...cliArgs], {
    stdio: 'pipe',
    ...spawnOptions,
  }) as ChildProcessWithoutNullStreams;
}

export function collectChildOutput(
  child: ChildProcessWithoutNullStreams,
): Promise<{ stdout: string; exitCode: number | null }> {
  return new Promise((resolve, reject) => {
    let stdout = '';

    child.stdout.on('data', (data: Buffer | string) => {
      stdout += data.toString();
    });

    child.on('close', (exitCode) => {
      resolve({ stdout, exitCode });
    });

    child.on('error', reject);
  });
}