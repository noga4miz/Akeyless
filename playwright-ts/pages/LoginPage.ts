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

  async openConsoleWithSavedSession() {
    await step(this.page, 'Open the console home page with the saved session', async () => {
      await this.page.goto('/console/home');
      // Wait until the SPA has drawn the page, otherwise the picture is blank.
      await expect(loc(this.page, 'nav.items')).toBeVisible();
    });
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

  async expectStillOnLoginPage() {
    await step(this.page, 'Check the login page is still shown and no session started', async () => {
      await expect(loc(this.page, 'login.signIn')).toBeVisible();
      await expect(this.page).not.toHaveURL(/\/console\/home/);
      await expect(loc(this.page, 'nav.items')).toBeHidden();
    }, this.secretFields());
  }

  // Fresh login with the key from .env / CI secrets (read inside, never printed). Used where the test must not
  // touch the shared saved session (Sign Out ends the token on the server).
  async signInWithEnvKey() {
    await step(this.page, 'Type the Access ID and Access Key from the environment (values hidden), click Sign in', async () => {
      await this.fillCredentials(process.env.AKEYLESS_ACCESS_ID ?? '', process.env.AKEYLESS_ACCESS_KEY ?? '');
      await this.signIn();
      await this.expectLoggedIn();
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
}
