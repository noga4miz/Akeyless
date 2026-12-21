import { expect, Page } from '@playwright/test';
import { loc } from '../utils/locators';
import { step } from '../utils/steps';

// The Items screen (/console/items): filter box, New menu, list. READ ONLY: nothing is created or changed.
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
}
