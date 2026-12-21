import { test as base } from '@playwright/test';
import { ConsolePage } from '../pages/ConsolePage';
import { GatewaysPage } from '../pages/GatewaysPage';
import { ItemsPage } from '../pages/ItemsPage';
import { LoginPage } from '../pages/LoginPage';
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
  // Typed values are masked in the pictures by the page functions. No saved state, see playwright.config.ts.
  loggedIn: async ({ loginPage, account }, use) => {
    await loginPage.loginAs(account);
    await use();
  },
});

export { expect } from '@playwright/test';
