import { expect, test } from '@playwright/test';

// B9: a DELIBERATELY failing test that shows how a failure is diagnosed (trace + screenshot). Only the project
// "diagnose-demo" runs it (playwright.config.ts, only when DIAGNOSE_DEMO=1; run: npm run test:fail-demo).
// No login and no typing: it only opens the base URL, so no key can reach the trace.
test('B9 diagnose demo: a locator that does not exist fails on purpose @intentional-fail', async ({ page, baseURL }) => {
  await page.goto(baseURL!);
  // This element does not exist on any page, so the expect waits 3 seconds and fails.
  await expect(page.getByTestId('this-element-does-not-exist')).toBeVisible({ timeout: 3_000 });
});
