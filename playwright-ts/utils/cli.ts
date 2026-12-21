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

// The CLI reads profiles only from <home of the OS user>/.akeyless/profiles (a throwaway HOME did not work). In a container
// $HOME can differ from that home (HOME=/tmp), so the home comes from the passwd entry, like the CLI does.
const PROFILE_DIR = path.join(os.userInfo().homedir, '.akeyless/profiles');

// Runs ONCE before all tests (globalSetup, like a session-scoped pytest fixture): for every profile file in the tools folder
// a LINK is made in the CLI profile folder (nothing copied). A real file that is already there (container: copied by compose) is left alone.
// Returns the undo function (globalSetup may return its teardown): it removes exactly the links made here, so no link stays behind.
// Why not inside runCli: parallel workers made and removed the same link at the same time (race).
export function linkProfiles(): () => void {
  const made: string[] = [];
  const dir = path.join(TOOLS, 'profiles');
  if (fs.existsSync(dir)) {
    fs.mkdirSync(PROFILE_DIR, { recursive: true });
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.toml'))) {
      const link = path.join(PROFILE_DIR, file);
      if (fs.lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) fs.rmSync(link); // a leftover link of a killed run
      if (fs.existsSync(link)) continue; // a real file: not ours, never touched
      fs.symlinkSync(path.join(dir, file), link);
      made.push(link);
    }
  }
  return () => made.forEach((link) => fs.rmSync(link, { force: true }));
}

// Runs the CLI with one profile (the link is made by linkProfiles, this function only reads).
// Secrets never reach the command line: the profile file holds them.
export function runCli(args: string[], profile: string): { code: number; stdout: string; stderr: string } {
  const r = spawnSync(CLI, [...args, '--profile', profile], {
    encoding: 'utf8',
    env: { ...process.env, AKEYLESS_CLI_NON_INTERACTIVE: 'true' },
  });
  return { code: r.status ?? 1, stdout: (r.stdout ?? '').trim(), stderr: (r.stderr ?? '').trim() };
}
