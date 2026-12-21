import { expect, Page } from '@playwright/test';
import created from '../data/static-secret-create.json';
import form from '../data/static-secret-form.json';
import { loc } from '../utils/locators';
import { step } from '../utils/steps';

// What is typed in one format: textbox name -> fake value, and the button pressed after typing (Key/value: "Add").
type FormatData = { fill?: Record<string, string>; add?: string };
const formats = form.formats as Record<string, FormatData>;

// The Items screen (/console/items): filter box, New menu, list, the Create Static Secret form and the delete dialog.
// Reading functions change nothing. Writing functions (createStaticSecret, deleteByName) work ONLY on names with the test prefix.
export class ItemsPage {
  constructor(private page: Page) {}

  async open() {
    await step(this.page, 'Open the Items page', async () => {
      await this.page.goto('/console/items');
      // The list is drawn after the page: wait for the first row, otherwise a typed filter can be lost.
      await expect(loc(this.page, 'items.row', { name: 'Candidate GitHub Access' })).toBeVisible();
    });
  }

  async filterByName(text: string) {
    await step(this.page, `Type "${text}" in Filter by name`, async () => {
      await loc(this.page, 'items.filter').fill(text);
    });
  }

  async expectRowShown(name: string) {
    await step(this.page, `Check the list shows a row "${name}"`, async () => {
      await expect(loc(this.page, 'items.row', { name })).toBeVisible();
    });
  }

  async expectNoItems() {
    await step(this.page, 'Check the list shows "No items to display"', async () => {
      await expect(loc(this.page, 'items.empty')).toBeVisible();
    });
  }

  async openNewMenu() {
    await step(this.page, 'Click New: the menu of item types opens (nothing is created)', async () => {
      await loc(this.page, 'items.newButton').click();
    });
  }

  async expectNewMenuOffers(types: string[]) {
    await step(this.page, `Check the New menu offers all ${types.length} item types`, async () => {
      for (const name of types) await expect(loc(this.page, 'items.newType', { name })).toBeVisible();
    });
  }

  // ---- Create Static Secret form (Items > New > Static Secret). Only createStaticSecret presses Finish. ----

  async openStaticSecretForm() {
    await this.open();
    await this.openNewMenu();
    await step(this.page, 'Choose "Static Secret": the create form opens (nothing is created)', async () => {
      await loc(this.page, 'items.newType', { name: 'Static Secret' }).click();
    });
  }

  async expectFormShown(url: string) {
    await step(this.page, 'Check the "Create Static Secret" form is shown', async () => {
      await expect(this.page).toHaveURL(new RegExp(`${url}$`));
      await expect(loc(this.page, 'createForm.title')).toBeVisible();
    });
  }

  async expectFields(kind: 'textbox' | 'combobox', names: string[]) {
    await step(this.page, `Check these ${kind} fields are shown: ${names.join(', ')}`, async () => {
      for (const name of names) await expect(loc(this.page, `createForm.${kind}`, { name })).toBeVisible();
    });
  }

  async expectLabels(names: string[]) {
    await step(this.page, `Check the labels/headings are shown: ${names.join(', ')}`, async () => {
      for (const name of names) await expect(loc(this.page, 'createForm.text', { name }).first()).toBeVisible();
    });
  }

  async expectRequired(names: string[]) {
    await step(this.page, `Check the fields marked required: ${names.join(', ')}`, async () => {
      for (const name of names) {
        await expect(loc(this.page, 'createForm.textbox', { name })).toMatchAriaSnapshot(`- textbox "${name}" [required]`);
      }
    });
  }

  async expectDefaultMaxVersions(value: string) {
    await step(this.page, `Check Maximum Versions is prefilled with ${value}`, async () => {
      await expect(loc(this.page, 'createForm.textbox', { name: 'Maximum Versions' })).toHaveValue(value);
    });
  }

  async expectFinishDisabledAndCancelEnabled() {
    await step(this.page, 'Check Finish is disabled while the form is empty, Cancel is enabled', async () => {
      await expect(loc(this.page, 'createForm.button', { name: 'Finish' })).toBeDisabled();
      await expect(loc(this.page, 'createForm.button', { name: 'Cancel' })).toBeEnabled();
    });
  }

  // The default format (Text) is already selected and its button cannot be clicked again, so nothing is clicked for it.
  async chooseFormat(format: string) {
    if (format === form.defaults.Format) return;
    await step(this.page, `Choose the format "${format}"`, async () => {
      await loc(this.page, 'createForm.button', { name: format }).click();
    });
  }

  async expectFormatSelected(format: string) {
    await step(this.page, `Check the format "${format}" is the selected one`, async () => {
      await expect(loc(this.page, 'createForm.button', { name: format })).toMatchAriaSnapshot(`- button "${format}" [pressed]`);
    });
  }

  async expectFormatControls(buttons: string[], textboxes: string[]) {
    await step(this.page, `Check the format shows buttons [${buttons.join(', ')}] and fields [${textboxes.join(', ')}]`, async () => {
      for (const name of buttons) await expect(loc(this.page, 'createForm.button', { name }).first()).toBeVisible();
      for (const name of textboxes) await expect(loc(this.page, 'createForm.textbox', { name }).first()).toBeVisible();
    });
  }

  async cancelForm() {
    await step(this.page, 'Click Cancel: the form closes and nothing is created', async () => {
      await loc(this.page, 'createForm.button', { name: 'Cancel' }).click();
    });
  }

  async expectBackOnItems() {
    await step(this.page, 'Check the Items list is shown again', async () => {
      await expect(this.page).toHaveURL(/\/console\/items$/);
    });
  }

  // ---- B8.2: create a Static Secret and clean up. Writes ONLY objects whose name starts with the test prefix. ----

  // Types the fake data of one format (the format must already be chosen). Text types the shared fake value, JSON and
  // Key/value use the "fill" of data/static-secret-form.json. Every typed box is masked in the picture.
  async fillFormat(format: string) {
    const { fill = { Value: created.value }, add } = formats[format];
    const boxes = Object.keys(fill).map((name) => loc(this.page, 'createForm.textbox', { name }).first());
    await step(this.page, `Type the data of the "${format}" format (values hidden)`, async () => {
      for (const name of Object.keys(fill)) await loc(this.page, 'createForm.textbox', { name }).first().fill(fill[name]);
      if (add) await loc(this.page, 'createForm.button', { name: add }).click();
    }, boxes);
  }

  // Types the Name, chooses the Location and types the data of the format (chosen before with chooseFormat).
  async fillStaticSecret(name: string, location: string, format = form.defaults.Format) {
    await step(this.page, 'Type the Name and choose the Location', async () => {
      await loc(this.page, 'createForm.textbox', { name: 'Name' }).fill(name);
      await loc(this.page, 'createForm.combobox', { name: 'Location' }).click();
      await loc(this.page, 'createForm.option', { name: location }).click();
    });
    await this.fillFormat(format);
  }

  async expectFinishEnabled() {
    await step(this.page, 'Check Finish is enabled after the form is filled', async () => {
      await expect(loc(this.page, 'createForm.button', { name: 'Finish' })).toBeEnabled();
    });
  }

  // Finish is the real create button: there is no separate Save and no wizard step; the item page opens.
  async clickFinish() {
    await step(this.page, 'Click Finish: the secret is created and its page opens', async () => {
      await loc(this.page, 'createForm.button', { name: 'Finish' }).click();
    });
  }

  // Fills the open create form (format already chosen) and presses Finish.
  async createStaticSecret(name: string, location: string, format = form.defaults.Format) {
    await this.fillStaticSecret(name, location, format);
    await this.clickFinish();
  }

  // Negative case: the form shows the message and Finish is disabled, so nothing can be sent.
  async expectCreateRefused(message: string) {
    await step(this.page, `Check the form shows "${message}" and Finish is disabled`, async () => {
      await expect(loc(this.page, 'createForm.text', { name: message })).toBeVisible();
      await expect(loc(this.page, 'createForm.button', { name: 'Finish' })).toBeDisabled();
    });
  }

  // The whole create flow (shared by every test that needs a fresh secret): form, format, fill, Finish, item page.
  async createAndShowStaticSecret(name: string, location: string, format = form.defaults.Format) {
    await this.openStaticSecretForm();
    await this.chooseFormat(format);
    await this.createStaticSecret(name, location, format);
    await this.expectItemPageShown(name);
  }

  async expectItemPageShown(name: string) {
    await step(this.page, `Check the page of the new item "${name}" is shown`, async () => {
      await expect(this.page).toHaveURL(/\/console\/items\/item\/\d+$/);
      await expect(loc(this.page, 'itemPage.title', { name })).toBeVisible();
    });
  }

  async expectRowLocation(name: string, location: string) {
    await step(this.page, `Check the row "${name}" shows the folder ${location}`, async () => {
      await expect(loc(this.page, 'items.row', { name })).toContainText(location);
    });
  }

  // Deletes the item whose page is open: Delete Static Secret, type its name, Confirm. Refuses any name without the prefix.
  private async deleteOpenItem(name: string, prefix: string) {
    if (!name.startsWith(prefix)) throw new Error(`Refusing to delete "${name}": it does not start with "${prefix}"`);
    await step(this.page, `Delete "${name}": click Delete, type its name, click Confirm`, async () => {
      await loc(this.page, 'items.deleteButton').click();
      const dialog = loc(this.page, 'deleteDialog.dialog');
      // The dialog repeats the name: delete only if it is the item we mean.
      await expect(loc(dialog, 'deleteDialog.text', { name })).toBeVisible();
      await loc(dialog, 'deleteDialog.nameBox').fill(name);
      await loc(dialog, 'deleteDialog.confirm').click();
      await expect(dialog).toBeHidden();
    });
  }

  // Deletes the test's OWN secret (and nothing else): filters by its full name, opens the row, deletes it. Does nothing when
  // the secret does not exist (the test failed before Finish). Parallel workers and parallel runs never touch each other's secrets.
  async deleteByName(name: string, prefix: string) {
    if (!name.startsWith(prefix)) throw new Error(`Refusing to delete "${name}": it does not start with "${prefix}"`);
    await this.open();
    for (let guard = 0; guard < 5; guard++) {
      await this.filterByName(name);
      const rows = loc(this.page, 'items.row', { name });
      // Wait until the filter has been applied: either matching rows or the "No items" message.
      await expect(rows.first().or(loc(this.page, 'items.empty'))).toBeVisible();
      if ((await rows.count()) === 0) return;
      await step(this.page, `Open "${name}" to delete it`, async () => {
        await rows.first().getByRole('paragraph').first().click();
        await expect(loc(this.page, 'itemPage.title', { name })).toBeVisible();
      });
      await this.deleteOpenItem(name, prefix);
      await this.open();
    }
    throw new Error(`"${name}" could not be deleted after 5 tries`);
  }
}
