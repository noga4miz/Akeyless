import created from '../data/static-secret-create.json';
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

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
  await itemsPage.openStaticSecretForm();
  await itemsPage.createStaticSecret(secretName, created.location, created.value);
  await itemsPage.expectItemPageShown(secretName);

  await itemsPage.open();
  await itemsPage.filterByName(secretName);
  await itemsPage.expectRowShown(secretName);
  await itemsPage.expectRowLocation(secretName, created.locationShown);
});
