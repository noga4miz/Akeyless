import { test as base } from '@playwright/test';
import { ConsolePage } from '../pages/ConsolePage';
import { LoginPage } from '../pages/LoginPage';
import { credentialsOf, UserName } from '../utils/users';

// Our own "test": same as Playwright's, plus fixtures (like conftest.py).
// `userName` is an option set per project in playwright.config.ts (one project per user), like a parametrized fixture.

export const test = base.extend<{
  userName: UserName;
  account: { userName: UserName; accessId: string; accessKey: string };
  loginPage: LoginPage;
  consolePage: ConsolePage;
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
});

export { expect } from '@playwright/test';
