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
}
