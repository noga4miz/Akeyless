import { test, expect } from '@playwright/test';
import commands from '../../data/cli-commands.json';
import { describeTest } from '../../utils/allure-meta';
import { parseJson, runCliStep } from '../../utils/cli';
import { credentialsOf } from '../../utils/users';

// B19.1 / B19.2: the CLI command "auth" (login with an Access ID and Key). One thin test, the cases are rows in data/cli-commands.json
// (like @pytest.mark.parametrize). A row may carry a fake "accessKey"; without it the real key of the user comes from .env.
// The token is never shown: runCliStep hides it in the report, and the test only checks that the JSON field NAMES exist (a failing check prints names, never values).
type AuthCase = { id: string; title: string; kind: 'Functional' | 'Negative'; user: string; accessKey?: string; exitCode: number; smoke?: boolean; jsonKeys?: string[]; errorText?: string };

for (const c of commands.auth as AuthCase[]) {
  // "smoke": true in the data row adds the tag @smoke (the small CI run, scope smoke, runs only tagged tests).
  test(`${c.id} CLI auth: ${c.title}`, { tag: c.smoke ? '@smoke' : [] }, async () => {
    await describeTest({
      ids: [c.id],
      description: `Runs "akeyless auth --access-type access_key --json" for the user ${c.user}. Expected exit code ${c.exitCode}${c.jsonKeys ? `, JSON fields ${c.jsonKeys.join(', ')} present` : ''}${c.errorText ? `, text "${c.errorText}"` : ''}. The token is never shown.`,
      stage: 'CLI',
      area: 'Auth',
      kind: c.kind,
      story: 'CLI login',
      user: c.user,
    });
    const creds = credentialsOf(c.user);
    const args = ['auth', '--access-type', 'access_key', '--access-id', creds.accessId, '--access-key', c.accessKey ?? creds.accessKey, '--json'];

    const expected = `exit code ${c.exitCode}${c.jsonKeys ? `, JSON fields: ${c.jsonKeys.join(', ')}` : ''}${c.errorText ? `, text: ${c.errorText}` : ''}`;
    const r = await runCliStep('CLI: akeyless auth (key hidden)', args, expected);

    expect(r.code, 'exit code').toBe(c.exitCode);
    // Never expect(object) or expect(text) here: when it fails, Playwright prints the received value (the token). Only names, booleans and numbers are compared.
    if (c.jsonKeys) {
      const fieldNames = Object.keys(parseJson(r.stdout));
      for (const key of c.jsonKeys) expect(fieldNames, `the JSON has the field "${key}"`).toContain(key);
    }
    if (c.errorText) expect((r.stdout + r.stderr).includes(c.errorText), `the output has the text "${c.errorText}"`).toBe(true);
  });
}
