// DEMO (will be dropped): comment-only change to show scope=smoke.
import { expect, Page } from '@playwright/test';
import { loc } from '../utils/locators';
import { step } from '../utils/steps';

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

  // ---- Whole actions for the tests (each one is a named report step with a screenshot) ----

  // Session persistence: opening the home page directly (a new page load) must not ask for a login again.
  async openConsoleHome() {
    await step(this.page, 'Open the console home page by URL (new page load)', async () => {
      await this.page.goto('/console/home');
      // Wait until the SPA has drawn the page, otherwise the picture is blank.
      await expect(loc(this.page, 'nav.items')).toBeVisible();
    });
  }

  // Start of the page tests: open the home page with the login saved by the setup project (auth/<user>.json).
  // If the console shows the login form instead (the saved session was rejected), log in once by typing.
  async openHomeWithSavedLogin(account: { accessId: string; accessKey: string }) {
    await this.page.goto('/console/home');
    const menu = loc(this.page, 'nav.items');
    const form = loc(this.page, 'login.accessKeyTab');
    await expect(menu.or(form)).toBeVisible(); // the SPA decides after the page load
    if (await form.isVisible()) await this.loginAs(account);
    else await this.expectSessionIsLoggedIn();
  }

  async expectSessionIsLoggedIn() {
    await step(this.page, 'Check we are logged in (URL, Items link, no Sign in)', async () => {
      await this.expectLoggedIn();
    });
  }

  async openAccessKeyLogin() {
    await step(this.page, 'Open the login page, Access Key tab', async () => {
      await this.open();
      await this.selectAccessKeyTab();
    });
  }

  // The typed values are never put in the step title; the two fields are masked in the picture.
  async signInWith(accessId: string, accessKey: string) {
    await step(this.page, 'Type Access ID and Access Key (values hidden), click Sign in', async () => {
      await this.fillCredentials(accessId, accessKey);
      await this.signIn();
    }, this.secretFields());
  }

  // The whole login used by the login test and the page tests (one place). If it fails, the typed values are removed from
  // the form BEFORE the error is thrown, so the automatic failure screenshot (taken at the end of the test) cannot show them.
  async loginAs(account: { accessId: string; accessKey: string }) {
    try {
      await this.openAccessKeyLogin();
      await this.signInWith(account.accessId, account.accessKey);
      await this.expectSessionIsLoggedIn();
    } catch (error) {
      await this.fillCredentials('', '').catch(() => {}); // the form may be gone; then nothing is typed anymore
      throw error;
    }
  }

  async expectStillOnLoginPage() {
    await step(this.page, 'Check the login page is still shown and no session started', async () => {
      await expect(loc(this.page, 'login.signIn')).toBeVisible();
      await expect(this.page).not.toHaveURL(/\/console\/home/);
      await expect(loc(this.page, 'nav.items')).toBeHidden();
    }, this.secretFields());
  }

  // The texts the login page shows under the fields (taken from a real run; see the wrong-key test).
  async expectMessage(text: string) {
    await step(this.page, `Check the login page shows: ${text}`, async () => {
      await expect(loc(this.page, 'login.message', { text })).toBeVisible();
    }, this.secretFields());
  }

  // The login page is shown again (form visible, no console menu), also after a redirect from another URL.
  async expectLoginPageShown() {
    await step(this.page, 'Check we are on the login page /console/ and the console menu is not shown', async () => {
      await expect(loc(this.page, 'login.accessKeyTab')).toBeVisible();
      await expect(this.page).toHaveURL(/\/console\/(\?.*)?$/);
      await expect(loc(this.page, 'nav.items')).toBeHidden();
    }, this.secretFields());
  }

  // B8-1.3: Sign in with both fields empty. The form marks them required and shows a text under each field.
  async submitEmptyForm() {
    await step(this.page, 'Click Sign in with both fields empty', async () => {
      await this.signIn();
    });
  }

  async expectRequiredMessages(fields: string[]) {
    await step(this.page, `Check the "required" text under: ${fields.join(', ')}`, async () => {
      for (const field of fields) await expect(loc(this.page, 'login.required', { field })).toBeVisible();
    });
  }

  // B8-1.4: a protected page opened by URL without a session ends on the login page.
  async openProtectedPageByUrl(url: string) {
    await step(this.page, `Open ${url} directly by URL, without a session`, async () => {
      await this.page.goto(url);
    });
  }
}
