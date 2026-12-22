import created from '../data/static-secret-create.json';
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { TEST_FOLDER } from '../utils/test-folder';
import { test } from './fixtures';

// Folder of the test objects (utils/test-folder.ts).
const location = TEST_FOLDER;

// Area: Items, creating a Static Secret denied (B8.4; the UI create is B8.1-1, the CLI value check is in e2e.spec.ts).
// The restricted user must not create: the form refuses, nothing is written.

// B8.4: the restricted (read-only) user cannot create. The form itself refuses: after name, folder and value are typed it shows
// a "not authorized" message and Finish stays disabled, so no request is sent. The builder user is skipped (B8.1-1 covers it).
test('B8.4-1 Items: the restricted (reader) user cannot create a Static Secret', async ({ loggedIn, itemsPage, account, secretName }) => {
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
  await itemsPage.fillStaticSecret(secretName, location);
  await itemsPage.expectCreateRefused(created.deniedMessage);
  await itemsPage.open();
  await itemsPage.filterByName(secretName);
  await itemsPage.expectNoItems();
});
