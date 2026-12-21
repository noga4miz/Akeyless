import { expect } from '@playwright/test';
import { describeTest } from './allure-meta';
import { requireCli, runCliStep } from './cli';
import { TEST_FOLDER } from './test-folder';

// One CLI test case = one row of data/cli-commands.json. This is the ONE place that runs a row (like a parametrized pytest body):
// the spec files only loop over their rows. Placeholders in "args": {folder} = the test folder, {ts} = a number unique per test run.
export type CliCase = {
  id: string;
  title: string;
  area: string;
  story: string;
  kind: 'Functional' | 'Negative';
  profile: string; // CLI profile = user: reader (read-only) or builder
  args: string[];
  exitCode: number;
  outputContains?: string; // text that must be in stdout or stderr (placeholders allowed)
  jsonEquals?: Record<string, unknown>; // top-level JSON fields of stdout that must equal these values
  minValueLength?: number; // get-secret-value: the value must have at least this many characters (the value itself is never shown)
};

const fill = (text: string, ts: number) => text.replaceAll('{folder}', TEST_FOLDER).replaceAll('{ts}', String(ts));

// ts: the number for {ts}; a test that must clean up afterwards passes its own, so it knows the names that were used.
export async function runCase(c: CliCase, ts = Date.now()) {
  const expected = [
    `exit code ${c.exitCode}`,
    c.outputContains && `text: ${fill(c.outputContains, ts)}`,
    c.jsonEquals && `JSON: ${JSON.stringify(c.jsonEquals)}`,
    c.minValueLength && `value length >= ${c.minValueLength}`,
  ].filter(Boolean).join(', ');
  await describeTest({
    ids: [c.id],
    description: `Runs "akeyless ${c.args[0]}" with the ${c.profile} profile. Expected: ${expected}.`,
    stage: 'CLI',
    area: c.area,
    kind: c.kind,
    story: c.story,
    user: c.profile,
  });
  requireCli(c.profile);

  const r = await runCliStep(`CLI: akeyless ${c.args[0]} (profile ${c.profile})`, c.args.map((a) => fill(a, ts)), expected, c.profile);

  expect(r.code, 'exit code').toBe(c.exitCode);
  if (c.outputContains) expect(r.stdout + '\n' + r.stderr, 'the output text').toContain(fill(c.outputContains, ts));
  if (c.jsonEquals) {
    const json = JSON.parse(r.stdout);
    for (const [key, value] of Object.entries(c.jsonEquals)) expect(json[key], `JSON field ${key}`).toEqual(value);
  }
  if (c.minValueLength) expect(r.stdout.length, 'value length').toBeGreaterThanOrEqual(c.minValueLength);
}
