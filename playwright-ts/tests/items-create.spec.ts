import created from '../data/static-secret-create.json';
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { cliReady, MASK, runCli } from '../utils/cli';
import { expect, test } from './fixtures';

// Folder of the test objects: env AKEYLESS_TEST_FOLDER, else the default in the data file. Always with ONE trailing slash; the row shows it without.
const location = (process.env.AKEYLESS_TEST_FOLDER || created.location).replace(/\/*$/, '/');
const locationShown = location.replace(/\/$/, '');

// Area: Items, creating a Static Secret (B8.2, tests idea 3.1). WRITES, with the user's approval, ONLY an object this
// test creates itself (name PlaywrightSecret_<timestamp>) and the fixture "registerSecretCleanup" deletes it afterwards, also after a failure.
// The restricted user must not create (skipped here, the refusal is tested in B8.4). The second check outside the UI is B8.3.

test('B8.2-1 Items: create a Static Secret and find it by name', async ({ loggedIn, itemsPage, account, secretName, registerSecretCleanup }) => {
  await describeTest({
    ids: ['B8.2-1'],
    description: 'The builder user creates a Static Secret (Text format, fake value) through New > Static Secret under the candidate folder, then finds it with Filter by name. The secret is deleted afterwards.',
    area: 'Items',
    kind: 'Functional',
    story: 'Create Static Secret',
    user: account.userName,
  });
  expectedResult('B8.2-1', account.userName);

  registerSecretCleanup(); // before anything is created
  await itemsPage.createAndShowStaticSecret(secretName, location, created.value);

  await itemsPage.open();
  await itemsPage.filterByName(secretName);
  await itemsPage.expectRowShown(secretName);
  await itemsPage.expectRowLocation(secretName, locationShown);
});

// B8.3: the same secret seen WITHOUT the UI. CLI "get-secret-value" with the builder profile; the value is compared in code
// and never printed: the report shows the command and MASKED expected/actual. Skipped when the CLI or the profile is missing.
test('B8.3-1 Items: the created Static Secret has the typed value in the CLI', async ({ loggedIn, itemsPage, account, secretName, registerSecretCleanup }) => {
  await describeTest({
    ids: ['B8.3-1'],
    description: 'After the UI creates a Static Secret, the Akeyless CLI (get-secret-value, builder profile) returns the same value. The value is compared in code and shown masked. The secret is deleted afterwards.',
    area: 'Items',
    kind: 'Functional',
    story: 'Create Static Secret',
    user: account.userName,
  });
  expectedResult('B8.3-1', account.userName);
  test.skip(!cliReady(created.cliProfile), 'the Akeyless CLI or its profile is missing (run scripts/install-akeyless-cli.sh)');

  registerSecretCleanup();
  await itemsPage.createAndShowStaticSecret(secretName, location, created.value);

  await test.step(`CLI: akeyless get-secret-value --name ${location}${secretName} --profile ${created.cliProfile}`, async () => {
    const r = runCli(['get-secret-value', '--name', location + secretName], created.cliProfile);
    const same = r.code === 0 && r.stdout === created.value;
    // The value itself is never attached: only the verdict and masked placeholders.
    await test.info().attach('expected (masked)', { body: MASK, contentType: 'text/plain' });
    await test.info().attach('actual (masked)', { body: r.code === 0 ? MASK : `(exit code ${r.code}, no value)`, contentType: 'text/plain' });
    expect(same, 'the CLI returns the value typed in the UI (exit code 0 and equal text)').toBe(true);
  });
});

// B8.4: the restricted (read-only) user cannot create. The form itself refuses: after name, folder and value are typed it shows
// a "not authorized" message and Finish stays disabled, so no request is sent. The builder user is skipped (B8.2 covers it).
test('B8.4-1 Items: the restricted user cannot create a Static Secret', async ({ loggedIn, itemsPage, account, secretName }) => {
  await describeTest({
    ids: ['B8.4-1'],
    description: 'The restricted (read-only) user fills the Create Static Secret form (name, candidate folder, fake value): the form shows "You are not authorized to create Items at this location", Finish stays disabled, and no item with that name exists afterwards.',
    area: 'Items',
    kind: 'Negative',
    story: 'Create Static Secret denied',
    user: account.userName,
  });
  expectedResult('B8.4-1', account.userName);

  await itemsPage.openStaticSecretForm();
  await itemsPage.fillStaticSecret(secretName, location, created.value);
  await itemsPage.expectCreateRefused(created.deniedMessage);
  await itemsPage.open();
  await itemsPage.filterByName(secretName);
  await itemsPage.expectNoItems();
});
