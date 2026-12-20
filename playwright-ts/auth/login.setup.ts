import { test as setup } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { evidence } from '../utils/evidence';

// Runs automatically before the tests (project "setup" in playwright.config.ts).
// Logs in with the API key from the repo-root .env (or CI secrets) and saves the session
// to auth/state.json (git-ignored), so the tests start already logged in.
// Limitations: the session expires; the key is never printed (trace is off for this project,
// and the step screenshots mask the Access ID and Access Key fields).
const STATE_FILE = 'auth/state.json';

setup('login with Access Key and save the session', async ({ page }, testInfo) => {
  const id = process.env.AKEYLESS_ACCESS_ID;
  const key = process.env.AKEYLESS_ACCESS_KEY;
  setup.skip(!id || !key, 'AKEYLESS_ACCESS_ID / AKEYLESS_ACCESS_KEY are not set (.env or CI secrets)');

  const login = new LoginPage(page);
  const masked = login.secretFields();

  await setup.step('1. Login page opened', async () => {
    await login.open();
    await evidence(page, testInfo, '1-login-page', masked);
  });
  await setup.step('2. Access Key tab selected', async () => {
    await login.selectAccessKeyTab();
    await evidence(page, testInfo, '2-access-key-tab', masked);
  });
  await setup.step('3. Access ID and Access Key filled', async () => {
    await login.fillCredentials(id!, key!);
    await evidence(page, testInfo, '3-fields-filled-masked', masked);
  });
  await setup.step('4. Sign in clicked, home page shown', async () => {
    await login.signIn();
    await login.expectLoggedIn();
    await evidence(page, testInfo, '4-home-after-sign-in', masked);
  });
  await page.context().storageState({ path: STATE_FILE });
});
