import type { TestCase, TestResult } from '@playwright/test/reporter';
import AllureReporter from 'allure-playwright';

// Allure reporter that does NOT take Playwright traces into the Allure results.
// Why: a trace can hold the session cookies from the saved login state, and the Allure report is uploaded
// on every CI run. The trace itself stays in test-results/ (the failure-only playwright-traces artifact).
// allure-playwright 3.16.0 has no option for this, so we drop the "trace" attachment before it sees it.
export default class AllureSafeReporter extends AllureReporter {
  async onTestEnd(test: TestCase, result: TestResult) {
    result.attachments = result.attachments.filter((a) => a.name !== 'trace');
    return super.onTestEnd(test, result);
  }
}
