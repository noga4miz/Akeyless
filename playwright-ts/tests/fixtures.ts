import { test as base } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { ConsolePage } from '../pages/ConsolePage';
import { LoginPage } from '../pages/LoginPage';

// Our own "test": same as Playwright's, plus fixtures (like conftest.py).
// The setup project (login) does not use this file, so it only reports steps and status.

export const test = base.extend<{
  stageLabel: void;
  loginPage: LoginPage;
  consolePage: ConsolePage;
}>({
  // Autouse: puts every UI test under the stage "2. UI" in the unified Allure report.
  stageLabel: [
    async ({}, use) => {
      await allure.parentSuite('2. UI');
      await use();
    },
    { auto: true },
  ],

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  consolePage: async ({ page }, use) => {
    await use(new ConsolePage(page));
  },
});

export { expect } from '@playwright/test';
