import created from '../data/static-secret-create.json';
import { describeTest } from '../utils/allure-meta';
import { cliReady, expectCliSecretGone, expectCliSecretValue } from '../utils/cli';
import { TEST_FOLDER, TEST_FOLDER_SHOWN, TEST_PREFIX } from '../utils/test-folder';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: E2E (project "e2e", builder only). The whole assignment flow in one test: create in the UI, check in the UI,
// check the value in the CLI, delete, prove it is gone. Writes ONLY its own <prefix><ts> with a fake value.
test('E2E-1 E2E: create a Static Secret in the console, verify in UI and CLI, delete, verify gone', async ({ loggedIn, itemsPage, account, secretName, registerSecretCleanup }) => {
  await describeTest({
    ids: ['E2E-1'],
    description: 'Creates a Static Secret in the console (fake value), checks the list row and location, reads the value with the CLI (compared in code, shown masked), deletes it in the UI, then checks it is gone in the CLI (exit code not 0) and in the UI list.',
    stage: 'E2E',
    area: 'E2E',
    kind: 'Functional',
    story: 'Static Secret create-verify-delete',
    user: account.userName,
  });
  expectedResult('E2E-1', account.userName);
  test.skip(!cliReady(created.cliProfile), 'the Akeyless CLI or its profile is missing (run scripts/install-akeyless-cli.sh)');

  // Safety net: deletes the secret in the teardown if a later step fails.
  registerSecretCleanup();
  const fullName = TEST_FOLDER + secretName;

  await itemsPage.createAndShowStaticSecret(secretName, TEST_FOLDER);
  await itemsPage.open();
  await itemsPage.filterByName(secretName);
  await itemsPage.expectRowShown(secretName);
  await itemsPage.expectRowLocation(secretName, TEST_FOLDER_SHOWN);
  await expectCliSecretValue(fullName, created.value, created.cliProfile);

  await itemsPage.deleteByName(secretName, TEST_PREFIX);
  await expectCliSecretGone(fullName, created.cliProfile);
  await itemsPage.filterByName(secretName);
  await itemsPage.expectNoItems();
});
