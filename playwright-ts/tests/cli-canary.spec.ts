import { expect, test } from '@playwright/test';
import { describeTest } from '../utils/allure-meta';
import { runCliStep } from '../utils/cli';

// Gate (project "cli-canary"): the ONE test that proves the CLI side works. The E2E projects depend on it,
// so they only start when the CLI is installed, the builder profile is linked and the key can log in.
// "auth --json --jq-expression keys" prints only the JSON field NAMES (never the token): "[expiration token]".
// @smoke: gate of the E2E-1 smoke test (a dependency of the e2e project).
test('GATE-CLI CLI gate: the builder profile can log in (E2E tests start only if this passes)', { tag: '@smoke' }, async () => {
  await describeTest({
    ids: ['GATE-CLI'],
    description: 'Runs "akeyless auth" with the builder profile and prints only the names of the JSON fields. Expected: exit code 0 and [expiration token]. The token is never shown. If this fails, the E2E tests do not run.',
    stage: 'CLI',
    area: 'Gate',
    kind: 'Functional',
    story: 'CLI canary',
    user: 'builder',
  });
  const r = await runCliStep('CLI: akeyless auth (field names only)', ['auth', '--json', '--jq-expression', 'keys'], 'exit code 0, [expiration token]', 'builder');
  expect(r.code, 'exit code').toBe(0);
  expect(r.stdout.replace(/\s/g, ''), 'the auth output has the fields expiration and token').toBe('[expirationtoken]');
});
