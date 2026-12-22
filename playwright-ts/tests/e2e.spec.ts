import created from '../data/static-secret-create.json';
import { expectApiItemExists, expectApiItemGone } from '../utils/akeyless-api';
import { describeTest } from '../utils/allure-meta';
import { expectCliSecretGone, expectCliSecretValue } from '../utils/cli';
import { TEST_FOLDER, TEST_FOLDER_SHOWN, TEST_PREFIX } from '../utils/test-folder';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: E2E (project "e2e", builder only). The whole assignment flow in one test: create in the UI, check in the UI,
// check the value in the CLI, delete, prove it is gone. Writes ONLY its own <prefix><ts> with a fake value.
// MANDATORY requirement from the assignment PDF (end-to-end static secret creation), so it is tagged @smoke and runs in every CI scope.
test('E2E-1 Static Secret (builder): create in the console, check in console, CLI and API, delete, check it is gone', { tag: '@smoke' }, async ({ request, loggedIn, itemsPage, account, secretName, registerSecretCleanup }) => {
  await describeTest({
    ids: ['E2E-1'],
    description: 'Creates a Static Secret in the console (fake value), checks the list row and location, reads the value with the CLI (compared in code, shown masked), checks the item exists with the REST API (describe-item), deletes it in the UI, then checks it is gone in the CLI (exit code not 0), in the API (describe-item 404) and in the UI list.',
    stage: 'E2E',
    area: 'E2E',
    kind: 'Functional',
    story: 'Static Secret create-verify-delete',
    user: account.userName,
  });
  expectedResult('E2E-1', account.userName);

  // Safety net: deletes the secret in the teardown if a later step fails.
  registerSecretCleanup();
  const fullName = TEST_FOLDER + secretName;

  await itemsPage.createAndShowStaticSecret(secretName, TEST_FOLDER);
  await itemsPage.open();
  await itemsPage.filterByName(secretName);
  await itemsPage.expectRowShown(secretName);
  await itemsPage.expectRowLocation(secretName, TEST_FOLDER_SHOWN);
  await expectCliSecretValue(fullName, created.value, created.cliProfile);
  await expectApiItemExists(request, account.userName, fullName); // B29: third check, the REST API (no browser, no CLI)

  await itemsPage.deleteByName(secretName, TEST_PREFIX);
  await expectCliSecretGone(fullName, created.cliProfile);
  await expectApiItemGone(request, account.userName, fullName);
  await itemsPage.filterByName(secretName);
  await itemsPage.expectNoItems();
});
