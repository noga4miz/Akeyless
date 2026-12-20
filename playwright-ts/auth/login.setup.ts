import { test as setup } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { evidence } from '../utils/evidence';
import { STATE_FILE } from './paths';

// Runs automatically before the tests (project "setup" in playwright.config.ts).
// Logs in with the API key from the repo-root .env (or CI secrets) and saves the session
// to auth/state.json (git-ignored), so the tests start already logged in.
// Limitations: the session expires; the key is never printed (automatic trace/screenshot/video are
// off for this project; only the step pictures from evidence() are taken, with the Access ID and
// Access Key fields masked).

setup('login with Access Key and save the session', async ({ page }, testInfo) => {
  const id = process.env.AKEYLESS_ACCESS_ID;
  const key = process.env.AKEYLESS_ACCESS_KEY;
  // Fail (not skip) with the variable name only, never its value. Empty counts as missing.
  if (!id) throw new Error('AKEYLESS_ACCESS_ID is missing or empty (set it in .env or CI secrets)');
  if (!key) throw new Error('AKEYLESS_ACCESS_KEY is missing or empty (set it in .env or CI secrets)');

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
    await login.fillCredentials(id, key);
    await evidence(page, testInfo, '3-fields-filled-masked', masked);
  });
  await setup.step('4. Sign in clicked, home page shown', async () => {
    await login.signIn();
    await login.expectLoggedIn();
    await evidence(page, testInfo, '4-home-after-sign-in', masked);
  });
  await page.context().storageState({ path: STATE_FILE });
});
