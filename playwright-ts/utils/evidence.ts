import { Locator, Page, TestInfo } from '@playwright/test';

// Takes a named screenshot and attaches it to the HTML report (shows under the test, in order).
// `mask` = elements painted over with a solid box in the picture (use it for anything secret).
export async function evidence(page: Page, testInfo: TestInfo, name: string, mask: Locator[] = []) {
  const body = await page.screenshot({ mask });
  await testInfo.attach(name, { body, contentType: 'image/png' });
}
