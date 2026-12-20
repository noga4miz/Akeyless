import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { loc } from '../utils/locators';
import { evidence } from '../utils/evidence';

// Smoke test: the session saved by auth/login.setup.ts opens the console without the login form.
// If this fails, the login itself or the saved session is broken; check the trace in the HTML report.
test('saved session opens the console home page', async ({ page }, testInfo) => {
  const login = new LoginPage(page);
  await test.step('1. Open the console home page with the saved session', async () => {
    await page.goto('/console/home');
    // Wait until the SPA has drawn the page, otherwise the picture is blank.
    await expect(loc(page, 'nav.items')).toBeVisible();
    await evidence(page, testInfo, '1-home-opened');
  });
  await test.step('2. Check we are logged in (URL, Items link, no Sign in)', async () => {
    await login.expectLoggedIn();
    await evidence(page, testInfo, '2-logged-in-checked');
  });
});
