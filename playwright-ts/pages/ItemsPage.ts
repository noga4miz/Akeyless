import { expect, Page } from '@playwright/test';
import { loc } from '../utils/locators';
import { step } from '../utils/steps';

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

  // ---- Create Static Secret form (Items > New > Static Secret). READ ONLY: Finish is never pressed. ----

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

  async chooseFormat(format: string) {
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

  // Types the Name, chooses the Location and types the Value (Text format). The value field is masked in the picture.
  async fillStaticSecret(name: string, location: string, value: string) {
    const valueBox = loc(this.page, 'createForm.textbox', { name: 'Value' });
    await step(this.page, 'Type the Name, choose the Location and type the Value (value hidden)', async () => {
      await loc(this.page, 'createForm.textbox', { name: 'Name' }).fill(name);
      await loc(this.page, 'createForm.combobox', { name: 'Location' }).click();
      await loc(this.page, 'createForm.option', { name: location }).click();
      await valueBox.fill(value);
    }, [valueBox]);
  }

  // Fills the open create form and presses Finish.
  async createStaticSecret(name: string, location: string, value: string) {
    await this.fillStaticSecret(name, location, value);
    await step(this.page, 'Click Finish: the secret is created and its page opens', async () => {
      await loc(this.page, 'createForm.button', { name: 'Finish' }).click();
    });
  }

  // Negative case: the form shows the message and Finish is disabled, so nothing can be sent.
  async expectCreateRefused(message: string) {
    await step(this.page, `Check the form shows "${message}" and Finish is disabled`, async () => {
      await expect(loc(this.page, 'createForm.text', { name: message })).toBeVisible();
      await expect(loc(this.page, 'createForm.button', { name: 'Finish' })).toBeDisabled();
    });
  }

  // The whole create flow of B8.2 (shared by every test that needs a fresh secret): form, fill, Finish, item page.
  async createAndShowStaticSecret(name: string, location: string, value: string) {
    await this.openStaticSecretForm();
    await this.createStaticSecret(name, location, value);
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
