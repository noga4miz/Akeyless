import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// The Akeyless CLI as a SECOND, UI-independent check (B8.3). The one place that runs the CLI (like run_logged in checks/).
// runCli never throws: tests assert on code / stdout / stderr. Same tools folder as the Python checks:
// <repo>/.tools (made by scripts/install-akeyless-cli.sh), or the folder named in AKEYLESS_TOOLS_DIR.
const TOOLS = process.env.AKEYLESS_TOOLS_DIR || path.resolve(__dirname, '../../.tools');
const CLI = path.join(TOOLS, 'bin/akeyless');

export const MASK = '********';

// True when the CLI binary and the profile file exist; tests skip when this is false.
export function cliReady(profile: string): boolean {
  return fs.existsSync(CLI) && fs.existsSync(path.join(TOOLS, 'profiles', `${profile}.toml`));
}

// Same idea as mask() in checks/cli_helper.py: every env value whose NAME ends in KEY/PASSWORD/SECRET/TOKEN/ACCESS_ID is hidden.
export function maskSecrets(text: string, extra: string[] = []): string {
  const values = Object.entries(process.env)
    .filter(([name, v]) => /(KEY|PASSWORD|SECRET|TOKEN|ACCESS_ID)$/.test(name) && (v ?? '').length >= 6)
    .map(([, v]) => v as string);
  return [...extra, ...values]
    .sort((a, b) => b.length - a.length) // longer first, so a value containing a shorter one is not left half visible
    .reduce((t, v) => t.split(v).join(MASK), text);
}

// Runs the CLI with one profile. The CLI reads profiles only from ~/.akeyless/profiles (a throwaway HOME did not work),
// so for the call a LINK to the repo profile file is made there (nothing copied) and removed afterwards, but only if we made it.
// Secrets never reach the command line: the profile file holds them.
export function runCli(args: string[], profile: string): { code: number; stdout: string; stderr: string } {
  const dir = path.join(os.homedir(), '.akeyless/profiles');
  const link = path.join(dir, `${profile}.toml`);
  const made = !fs.existsSync(link);
  if (made) {
    fs.mkdirSync(dir, { recursive: true });
    fs.symlinkSync(path.join(TOOLS, 'profiles', `${profile}.toml`), link);
  }
  try {
    const r = spawnSync(CLI, [...args, '--profile', profile], {
      encoding: 'utf8',
      env: { ...process.env, AKEYLESS_CLI_NON_INTERACTIVE: 'true' },
    });
    return { code: r.status ?? 1, stdout: (r.stdout ?? '').trim(), stderr: (r.stderr ?? '').trim() };
  } finally {
    if (made) fs.rmSync(link, { force: true });
  }
}
