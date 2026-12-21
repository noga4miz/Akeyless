import form from '../data/static-secret-form.json';
import { describeTest } from '../utils/allure-meta';
import { TEST_FOLDER, TEST_FOLDER_SHOWN } from '../utils/test-folder';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: Items, the Create Static Secret form (B8.1). B8.1-1 (one test per format) really creates a secret with fake data by
// pressing "Finish" (there is no separate Save step) and the fixture deletes it afterwards, also after a failure.
// B8.1-2 only looks (read-only by design). B8.1-4 types data and presses Cancel: nothing is created.

// The same header for every test of this file; only id, description and story change.
function meta(id: string, description: string, story: string, user: string) {
  return describeTest({ ids: [id], description, area: 'Items', kind: 'Functional', story, user });
}

// The folder of the test objects (utils/test-folder.ts). The Items row shows it without the trailing slash.
const locationShown = TEST_FOLDER_SHOWN;

// One test per format (like @pytest.mark.parametrize): the logic is written once, the expectations are in the JSON.
// The restricted user is skipped by expectedResult (it must not create, the refusal is B8.4).
for (const [format, expected] of Object.entries(form.formats)) {
  test(`B8.1-1 Create form: fill the "${format}" format, press Finish, the secret exists`, async ({ loggedIn, itemsPage, account, secretName, registerSecretCleanup }) => {
    await meta('B8.1-1', `The create form shows its fields, labels and the "${format}" format controls. With fake data (Name, Location, ${format} data) Finish is enabled; pressing Finish really creates the secret (there is no separate Save step), its page opens and the Items list shows it in the candidate folder. The secret is deleted afterwards.`, 'Create form and Finish', account.userName);
    expectedResult('B8.1-1', account.userName);

    registerSecretCleanup(); // before anything is created
    await itemsPage.openStaticSecretForm();
    await itemsPage.expectFormShown(form.url);
    await itemsPage.expectFields('textbox', form.textboxes);
    await itemsPage.expectFields('combobox', form.comboboxes);
    await itemsPage.expectLabels(form.labels);
    await itemsPage.chooseFormat(format);
    await itemsPage.expectFormatSelected(format);
    await itemsPage.expectFormatControls(expected.buttons, expected.textboxes);
    await itemsPage.fillStaticSecret(secretName, TEST_FOLDER, format);
    await itemsPage.expectFinishEnabled();
    await itemsPage.clickFinish();
    await itemsPage.expectItemPageShown(secretName);

    await itemsPage.open();
    await itemsPage.filterByName(secretName);
    await itemsPage.expectRowShown(secretName);
    await itemsPage.expectRowLocation(secretName, locationShown);
  });
}

test('B8.1-2 Create form: required fields, defaults and a disabled Finish', async ({ loggedIn, itemsPage, account }) => {
  await meta('B8.1-2', 'READ-ONLY BY DESIGN: Name and Value are marked required, Maximum Versions is prefilled, and Finish stays disabled while the form is empty (so an empty submit is not possible). Nothing is created.', 'Create form validation', account.userName);
  expectedResult('B8.1-2', account.userName);

  await itemsPage.openStaticSecretForm();
  await itemsPage.expectRequired(form.required);
  await itemsPage.expectDefaultMaxVersions(form.defaults['Maximum Versions']);
  await itemsPage.expectFormatSelected(form.defaults.Format);
  await itemsPage.expectFinishDisabledAndCancelEnabled();
});

test('B8.1-4 Create form: Cancel discards the typed data and nothing is created', async ({ loggedIn, itemsPage, account, secretName, registerSecretCleanup }) => {
  await meta('B8.1-4', 'After Name, Location and Value are typed, Cancel closes the create form, shows the Items list, and no item with that name exists. (The cleanup is armed only as a safety net.)', 'Create form cancel', account.userName);
  expectedResult('B8.1-4', account.userName);

  registerSecretCleanup(); // safety net: deletes the secret only if it was created by mistake
  await itemsPage.openStaticSecretForm();
  await itemsPage.fillStaticSecret(secretName, TEST_FOLDER);
  await itemsPage.cancelForm();
  await itemsPage.expectBackOnItems();
  await itemsPage.open();
  await itemsPage.filterByName(secretName);
  await itemsPage.expectNoItems();
});
