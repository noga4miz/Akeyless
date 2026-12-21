import form from '../data/static-secret-form.json';
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: Items, the Create Static Secret form (B8.1). READ ONLY: the form is opened and inspected,
// Finish is never pressed, so nothing is created. Creating a secret is B8.2.

// The same header for every test of this file; only id, description and story change.
function meta(id: string, description: string, story: string, user: string) {
  return describeTest({ ids: [id], description, area: 'Items', kind: 'Functional', story, user });
}

test('B8.1-1 Create form: opens from New > Static Secret with its fields', async ({ loggedIn, itemsPage, account }) => {
  await meta('B8.1-1', 'New > Static Secret opens the create form with the observed fields and labels. Nothing is created.', 'Create form fields', account.userName);
  expectedResult('B8.1-1', account.userName);

  await itemsPage.openStaticSecretForm();
  await itemsPage.expectFormShown(form.url);
  await itemsPage.expectFields('textbox', form.textboxes);
  await itemsPage.expectFields('combobox', form.comboboxes);
  await itemsPage.expectLabels(form.labels);
});

test('B8.1-2 Create form: required fields, defaults and a disabled Finish', async ({ loggedIn, itemsPage, account }) => {
  await meta('B8.1-2', 'Name and Value are marked required, Maximum Versions is prefilled, and Finish stays disabled while the form is empty (so an empty submit is not possible). Nothing is created.', 'Create form validation', account.userName);
  expectedResult('B8.1-2', account.userName);

  await itemsPage.openStaticSecretForm();
  await itemsPage.expectRequired(form.required);
  await itemsPage.expectDefaultMaxVersions(form.defaults['Maximum Versions']);
  await itemsPage.expectFormatSelected(form.defaults.Format);
  await itemsPage.expectFinishDisabledAndCancelEnabled();
});

// One test per format (like @pytest.mark.parametrize): the logic is written once, the expectations are in the JSON.
for (const [format, expected] of Object.entries(form.formats)) {
  test(`B8.1-3 Create form: the "${format}" format shows its own controls`, async ({ loggedIn, itemsPage, account }) => {
    await meta('B8.1-3', `Choosing the format "${format}" selects it and shows its controls. Nothing is created.`, 'Create form formats', account.userName);
    expectedResult('B8.1-3', account.userName);

    await itemsPage.openStaticSecretForm();
    // The default format is already selected and its button cannot be clicked again, so only the others are clicked.
    if (format !== form.defaults.Format) await itemsPage.chooseFormat(format);
    await itemsPage.expectFormatSelected(format);
    await itemsPage.expectFormatControls(expected.buttons, expected.textboxes);
    await itemsPage.expectFinishDisabledAndCancelEnabled();
  });
}

test('B8.1-4 Create form: Cancel returns to the Items list', async ({ loggedIn, itemsPage, account }) => {
  await meta('B8.1-4', 'Cancel closes the create form and shows the Items list again. Nothing is created.', 'Create form cancel', account.userName);
  expectedResult('B8.1-4', account.userName);

  await itemsPage.openStaticSecretForm();
  await itemsPage.cancelForm();
  await itemsPage.expectBackOnItems();
});
