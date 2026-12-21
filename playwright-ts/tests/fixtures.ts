import { test as base } from '@playwright/test';
import * as allure from 'allure-js-commons';

// Our own "test": same as Playwright's, plus one automatic fixture (like an autouse fixture in conftest.py).
// It puts every UI test under the stage "2. UI" in the unified Allure report.
// The setup project (login) does not use this file, so it only reports steps and status.
export const test = base.extend<{ stageLabel: void }>({
  stageLabel: [
    async ({}, use) => {
      await allure.parentSuite('2. UI');
      await use();
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
