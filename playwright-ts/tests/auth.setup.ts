import fs from 'fs';
import path from 'path';
import { test } from './fixtures';

// Setup project (one per user, see playwright.config.ts): logs in ONCE by typing the key and saves the browser login
// (cookies + localStorage) to auth/<user>.json. The page tests of that user load this file, so they do not type the key again.
// Nothing is recorded for this test (screenshot/trace/video are off in the config): the key is typed here.
// The file holds a login token: it is git-ignored, never printed or uploaded.
// @smoke: the E2E-1 smoke test needs the builder login, so this setup is part of the smoke run (as a dependency of the e2e project).
test('save the login of the project user', { tag: '@smoke' }, async ({ loginPage, account, page }) => {
  await loginPage.loginAs(account);
  const file = path.resolve(__dirname, `../auth/${account.userName}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.context().storageState({ path: file });
});
