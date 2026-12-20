import { expect, Page } from '@playwright/test';
import { loc } from '../utils/locators';

// Login screen of the Gateway console (http://<host>:8000/console/).
// Locators were read from the real page (aria snapshot, gateway 5.9.0); they live in locators/locators.json.
// Only the "Access Key" tab is used: it is API-key login, so there is no 2FA and it can run on CI.
export class LoginPage {
  constructor(private page: Page) {}

  async open() {
    await this.page.goto('/console/');
    // The page is a single-page app: wait until the form is drawn, so the screenshot is not blank.
    await expect(loc(this.page, 'login.accessKeyTab')).toBeVisible();
  }

  async selectAccessKeyTab() {
    await loc(this.page, 'login.accessKeyTab').click();
  }

  async fillCredentials(accessId: string, accessKey: string) {
    await loc(this.page, 'login.accessId').fill(accessId);
    await loc(this.page, 'login.accessKey').fill(accessKey);
  }

  async signIn() {
    await loc(this.page, 'login.signIn').click();
  }

  // Both fields are always masked in screenshots, whatever their input type.
  secretFields() {
    return [loc(this.page, 'login.accessId'), loc(this.page, 'login.accessKey')];
  }

  // "Logged in" = we left the login form and the side menu shows the Items link.
  async expectLoggedIn() {
    await expect(this.page).toHaveURL(/\/console\/home/);
    await expect(loc(this.page, 'nav.items')).toBeVisible();
    await expect(loc(this.page, 'login.signIn')).toBeHidden();
  }
}
