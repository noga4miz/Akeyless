import { expect, Page } from '@playwright/test';
import { loc } from '../utils/locators';
import { step } from '../utils/steps';

// The Gateways screen (/console/gateways): one row per registered gateway, with a Status cell. READ ONLY.
export class GatewaysPage {
  constructor(private page: Page) {}

  async open() {
    await step(this.page, 'Open the Gateways page', async () => {
      await this.page.goto('/console/gateways');
      await expect(loc(loc(this.page, 'page.main'), 'page.title', { title: 'Gateways' })).toBeVisible();
    });
  }

  // Older registrations of the same name stay in the list as Inactive, so we look for the row
  // that has this name AND this status (not just the name). `visible` false = the status must NOT be shown.
  async expectGateway(name: string, status: string, visible = true) {
    const what = visible ? 'has' : 'does not have';
    await step(this.page, `Check a gateway "${name}" ${what} the status ${status}`, async () => {
      const row = loc(this.page, 'gateways.row', { name }).filter({ has: loc(this.page, 'gateways.status', { status }) });
      // At least one row, not exactly one: a re-registration can leave a second Healthy row with the same name.
      if (visible) await expect(row.first()).toBeVisible();
      else await expect(row).toHaveCount(0);
    });
  }
}
