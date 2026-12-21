import { Locator, Page, test } from '@playwright/test';
import { evidence } from './evidence';

// One reporting step = one named action + one screenshot (shown in the HTML and Allure reports).
// Page-object functions wrap their work in this, so the test body stays a list of calls.
// `mask` = fields painted over in the picture. The title must never contain a typed value.
export async function step(page: Page, title: string, body: () => Promise<void>, mask: Locator[] = []) {
  await test.step(title, async () => {
    await body();
    await evidence(page, test.info(), title, mask);
  });
}
