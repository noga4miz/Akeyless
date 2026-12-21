import { test as base } from '@playwright/test';
import { ConsolePage } from '../pages/ConsolePage';
import { GatewaysPage } from '../pages/GatewaysPage';
import { ItemsPage } from '../pages/ItemsPage';
import { LoginPage } from '../pages/LoginPage';
import created from '../data/static-secret-create.json';
import { credentialsOf, UserName } from '../utils/users';

// Test ideas source: docs-he/tests-ideas (ids like B20-2.1 = task B20, idea 2.1).
// Our own "test": same as Playwright's, plus fixtures (like conftest.py).
// `userName` is an option set per project in playwright.config.ts (one project per user), like a parametrized fixture.

export const test = base.extend<{
  userName: UserName;
  account: { userName: UserName; accessId: string; accessKey: string };
  loginPage: LoginPage;
  consolePage: ConsolePage;
  itemsPage: ItemsPage;
  gatewaysPage: GatewaysPage;
  loggedIn: void;
  secretName: string;
  registerSecretCleanup: () => void;
}>({
  userName: ['', { option: true }],

  // The credentials of the project's user, read from the environment when a test asks for them.
  account: async ({ userName }, use) => {
    await use({ userName, ...credentialsOf(userName) });
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  consolePage: async ({ page }, use) => {
    await use(new ConsolePage(page));
  },

  itemsPage: async ({ page }, use) => {
    await use(new ItemsPage(page));
  },

  gatewaysPage: async ({ page }, use) => {
    await use(new GatewaysPage(page));
  },

  // Starting point of the page tests: the project's user is logged in (like a pytest fixture that logs in first).
  // The browser already holds the login saved once by the setup project (auth/<user>.json), so only the home page is opened.
  // If the console shows the login screen anyway (the saved session was rejected), it logs in once by typing, as before.
  loggedIn: async ({ loginPage, account }, use) => {
    await loginPage.openHomeWithSavedLogin(account);
    await use();
  },

  // A unique name for the secret a test creates (no item is made by this fixture).
  secretName: async ({}, use) => {
    await use(`${created.prefix}${Date.now()}`);
  },

  // Call it BEFORE creating anything (and after a skip check): after the test, also when it failed, the secret named
  // secretName is deleted (like a pytest yield fixture). Only this test's own secret: parallel workers and runs do not touch
  // each other's. A skipped user never arms it, so never deletes.
  registerSecretCleanup: async ({ loggedIn, itemsPage, secretName }, use) => {
    let armed = false;
    await use(() => { armed = true; });
    if (armed) await itemsPage.deleteByName(secretName, created.prefix);
  },
});

export { expect } from '@playwright/test';
