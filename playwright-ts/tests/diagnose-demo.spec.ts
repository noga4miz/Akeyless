import { expect, test } from '@playwright/test';

// B9: a DELIBERATELY failing test that shows how a failure is diagnosed (trace + screenshot). Only the project
// "diagnose-demo" runs it (playwright.config.ts, only when DIAGNOSE_DEMO=1; run: npm run test:fail-demo).
// No login and no typing: it only opens the base URL, so no key can reach the trace.
// DEMO 1 of 2: the AUTOMATION fails (the test looks for an element that is not there).
test('DEMO automation failure: a locator that does not exist, fails on purpose @intentional-fail @demo-automation-fail', async ({ page, baseURL }) => {
  await page.goto(baseURL!);
  // This element does not exist on any page, so the expect waits 3 seconds and fails.
  await expect(page.getByTestId('this-element-does-not-exist')).toBeVisible({ timeout: 3_000 });
});

// DEMO 2 of 2: a SIMULATED product bug. The page opens fine, but the text it shows differs from what we expect,
// so the error shows "Expected / Received". The "bug" is made up: nothing is wrong with the real product.
test('DEMO product bug (simulated): the page title differs from the expected one, fails on purpose @intentional-fail @demo-product-bug', async ({ page, baseURL }) => {
  await page.goto(baseURL!);
  // We pretend the product should show this title. The real title is different, so this is an assertion mismatch.
  await expect(page).toHaveTitle('Akeyless Console - The Expected Title', { timeout: 3_000 });
});
