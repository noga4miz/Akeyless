import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { credentialsOf, UserName } from './users';

// The Akeyless CLI as a SECOND, UI-independent check (B8.3). The one place that runs the CLI (like run_logged in checks/).
// runCli never throws: tests assert on code / stdout / stderr. Same tools folder as the Python checks:
// <repo>/.tools (made by scripts/install-akeyless-cli.sh), or the folder named in AKEYLESS_TOOLS_DIR.
const TOOLS = process.env.AKEYLESS_TOOLS_DIR || path.resolve(__dirname, '../../.tools');
const CLI = path.join(TOOLS, 'bin/akeyless');

export const MASK = '********';

// True when the CLI binary (and, if a profile is named, its profile file) exists; tests skip when this is false.
export function cliReady(profile?: string): boolean {
  return fs.existsSync(CLI) && (!profile || fs.existsSync(path.join(TOOLS, 'profiles', `${profile}.toml`)));
}

// Start of every CLI test: locally a missing CLI skips the test; on CI (variable CI set) it FAILS, so a broken setup is never hidden by a skip.
export function requireCli(profile?: string) {
  const ok = cliReady(profile);
  if (process.env.CI) test.expect(ok, 'the Akeyless CLI (or its profile) is missing: run scripts/install-akeyless-cli.sh').toBe(true);
  else test.skip(!ok, 'the Akeyless CLI or its profile is missing (run scripts/install-akeyless-cli.sh)');
}

// The Access ID and Key of a user for the CLI. Locally missing keys skip the test; on CI they fail it (credentialsOf names the variable).
export function cliCredentials(user: UserName): { accessId: string; accessKey: string } {
  try {
    return credentialsOf(user);
  } catch (e) {
    if (process.env.CI) throw e;
    test.skip(true, (e as Error).message);
    throw e; // not reached: skip stops the test
  }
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
  // "auth" saves its temporary token as a profile file t-*.toml in the same folder: remember the ones that exist now
  // and delete only the new ones at the end (a token file must not stay behind).
  const tempFiles = () => (fs.existsSync(PROFILE_DIR) ? fs.readdirSync(PROFILE_DIR).filter((f) => /^t-.*\.toml$/.test(f)) : []);
  const tempBefore = new Set(tempFiles());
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
  return () => {
    made.forEach((link) => fs.rmSync(link, { force: true }));
    tempFiles().filter((f) => !tempBefore.has(f)).forEach((f) => fs.rmSync(path.join(PROFILE_DIR, f), { force: true }));
  };
}

export type CliResult = { code: number; stdout: string; stderr: string };

// Runs the CLI (the profile links are made by linkProfiles, this function only reads). Never throws.
// With a profile the secrets stay in the profile file; without one (the "auth" command) the caller passes the keys as arguments.
export function runCli(args: string[], profile?: string): CliResult {
  const r = spawnSync(CLI, profile ? [...args, '--profile', profile] : args, {
    encoding: 'utf8',
    env: { ...process.env, AKEYLESS_CLI_NON_INTERACTIVE: 'true' },
  });
  return { code: r.status ?? 1, stdout: (r.stdout ?? '').trim(), stderr: (r.stderr ?? '').trim() };
}

// Parses the stdout of a command that prints JSON (for example "auth"). The error text is fixed on purpose: the
// built-in SyntaxError message quotes a piece of the input, and the input may hold a token.
export function parseJson(text: string): Record<string, unknown> {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('the CLI output is not valid JSON (output not shown: it may hold a secret)');
  }
}

// Commands whose output IS a secret value: only the length is ever shown (same list idea as VALUE_COMMANDS in checks/cli_helper.py).
const VALUE_COMMANDS = ['get-secret-value', 'get-dynamic-secret-value', 'get-value'];

// Hides secrets in text for the report: env secret values, the value after --access-id/--access-key/--token flags,
// and JSON fields named token/key/secret/password (the "auth" output).
function hide(text: string, extra: string[] = []): string {
  return maskSecrets(text, extra)
    .replace(/acc-\w+/g, `acc-${MASK}`) // the account id in CLI error messages
    .replace(/(--(?:[\w-]*(?:key|password|token|secret)[\w-]*|access-id)[ =])\S+/gi, `$1${MASK}`)
    .replace(/("(?:[\w-]*(?:token|key|secret|password)[\w-]*)"\s*:\s*")[^"]*/gi, `$1${MASK}`);
}

// Runs one CLI command as one report step and attaches: the masked command, what is expected, the exit code and the masked output.
// The output of a value command (get-secret-value) is NOT attached, only its length. The test then asserts on the returned result.
export async function runCliStep(title: string, args: string[], expected: string, profile?: string): Promise<CliResult> {
  return test.step(title, async () => {
    const r = runCli(args, profile);
    const isValue = VALUE_COMMANDS.includes(args[0]) && r.code === 0;
    const attach = (name: string, body: string) => test.info().attach(name, { body, contentType: 'text/plain' });
    await attach('command (masked)', hide(`akeyless ${args.join(' ')}${profile ? ` --profile ${profile}` : ''}`));
    await attach('expected', expected);
    await attach('exit code', String(r.code));
    await attach('output (masked)', isValue ? `(secret value, ${r.stdout.length} characters, not shown)` : hide([r.stdout, r.stderr].filter(Boolean).join('\n')));
    return r;
  });
}

// Shared checks of one secret through the CLI (second, UI-independent check). The value is compared in code and never printed:
// the report shows the command and MASKED expected/actual values.
export async function expectCliSecretValue(fullName: string, expected: string, profile: string) {
  await test.step(`CLI: akeyless get-secret-value --name ${fullName} --profile ${profile}`, async () => {
    const r = runCli(['get-secret-value', '--name', fullName], profile);
    const same = r.code === 0 && r.stdout === expected;
    await test.info().attach('expected (masked)', { body: MASK, contentType: 'text/plain' });
    await test.info().attach('actual (masked)', { body: r.code === 0 ? MASK : `(exit code ${r.code}, no value)`, contentType: 'text/plain' });
    expect(same, 'the CLI returns the value typed in the UI (exit code 0 and equal text)').toBe(true);
  });
}

// After the delete the same command must fail. Only the exit code is asserted (the exact "not found" wording is TODO: verify).
export async function expectCliSecretGone(fullName: string, profile: string) {
  await test.step(`CLI: akeyless get-secret-value --name ${fullName} --profile ${profile} (must fail)`, async () => {
    const r = runCli(['get-secret-value', '--name', fullName], profile);
    await test.info().attach('exit code', { body: String(r.code), contentType: 'text/plain' });
    expect(r.code, 'the CLI cannot find the deleted secret (exit code is not 0)').not.toBe(0);
  });
}
