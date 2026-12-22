import { isDeepStrictEqual } from 'node:util';
import { expect } from '@playwright/test';
import { describeTest } from './allure-meta';
import { parseJson, requireCli, runCliStep } from './cli';
import { TEST_FOLDER, TEST_PREFIX } from './test-folder';

// One CLI test case = one row of data/cli-commands.json. This is the ONE place that runs a row (like a parametrized pytest body):
// the spec files only loop over their rows. Placeholders in "args": {folder} = the test folder, {prefix} = the test name prefix, {ts} = a number unique per test run.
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
  valueLength?: number; // get-secret-value: the value must have exactly this many characters
};

const fill = (text: string, ts: number) => text.replaceAll('{folder}', TEST_FOLDER).replaceAll('{prefix}', TEST_PREFIX).replaceAll('{ts}', String(ts));

// The expected result in words, for the report.
const expectedText = (c: CliCase, ts: number) => [
  `exit code ${c.exitCode}`,
  c.outputContains && `text: ${fill(c.outputContains, ts)}`,
  c.jsonEquals && `JSON: ${JSON.stringify(c.jsonEquals)}`,
  c.minValueLength && `value length >= ${c.minValueLength}`,
  c.valueLength && `value length ${c.valueLength}`,
].filter(Boolean).join(', ');

// Runs one row as one report step and checks the result (exit code, text, JSON fields, value length). Used by runCase and by multi-step tests.
export async function runRow(c: CliCase, ts: number, title = `CLI: akeyless ${c.args[0]} (profile ${c.profile})`) {
  const expected = expectedText(c, ts);
  const r = await runCliStep(title, c.args.map((a) => fill(a, ts)), expected, c.profile);

  // Never expect(output) or expect(json[key]) here: when it fails, Playwright prints the received value (it may be a token or secret).
  // So the output is compared first and only a true/false (or a number) reaches expect.
  expect(r.code, 'exit code').toBe(c.exitCode);
  if (c.outputContains) {
    const text = fill(c.outputContains, ts);
    expect((r.stdout + '\n' + r.stderr).includes(text), `the output has the text "${text}"`).toBe(true);
  }
  if (c.jsonEquals) {
    const json = parseJson(r.stdout);
    for (const [key, value] of Object.entries(c.jsonEquals)) expect(isDeepStrictEqual(json[key], value), `JSON field ${key} equals the expected value`).toBe(true);
  }
  if (c.minValueLength) expect(r.stdout.length, 'value length').toBeGreaterThanOrEqual(c.minValueLength);
  if (c.valueLength) expect(r.stdout.length, 'value length').toBe(c.valueLength);
}

// A test with ONE row. ts: the number for {ts}; a test that must clean up afterwards passes its own, so it knows the names used.
export async function runCase(c: CliCase, ts = Date.now()) {
  await describeTest({
    ids: [c.id],
    description: `Runs "akeyless ${c.args[0]}" with the ${c.profile} profile. Expected: ${expectedText(c, ts)}.`,
    stage: 'CLI',
    area: c.area,
    kind: c.kind,
    story: c.story,
    user: c.profile,
  });
  requireCli(c.profile);
  await runRow(c, ts);
}
