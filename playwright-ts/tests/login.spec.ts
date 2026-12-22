// DEMO (will be dropped): comment-only change to show scope=all.
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: Login and session (tests ideas, section 1), FUNCTIONAL. Runs once per user: one Playwright project per
// user (playwright.config.ts), so the Allure report shows "Functional: user restricted" and "user builder".
// Thin test: only calls to page functions. The expected result per user is read from data/expected-by-user.json.
//
// ONE end-to-end test, with the old ids kept in the steps:
//   B8-1.1 session persists   B8-1.5 Sign Out returns to the login page.
// It logs in by itself (never a saved state): Sign Out ends the token on the server, so a shared saved session
// would break other tests of the same user.
// Automatic screenshot and trace are off for these projects (config): the test types the real key and the
// avatar menu shows the Access ID. Only the masked pictures of the page functions are kept.
// @smoke: the small CI run (scope smoke, scripts/ci-scope.sh) runs only the tests with this tag.
test('B8-1.1, B8-1.5 Login: sign in, the session survives a page reload, Sign Out ends it', { tag: '@smoke' }, async ({ loginPage, consolePage, account }) => {
  await describeTest({
    ids: ['B8-1.1', 'B8-1.5'],
    description:
      'Fresh login with the Access Key, the session survives a new page load, Sign Out in the avatar menu returns to the ' +
      'login page, and opening /console/home directly shows the login page again.',
    area: 'Login',
    kind: 'Functional',
    story: 'Login and logout',
    user: account.userName,
    severity: 'critical',
  });
  expectedResult('B8-1.1', account.userName); // the map gives 'pass' or 'denied' for this user (there is no 'skip' value)
  expectedResult('B8-1.5', account.userName);

  await test.step('Login (B8-1.1)', async () => {
    await loginPage.loginAs(account);
  });
  await test.step('Session persists after a new page load (B8-1.1)', async () => {
    await loginPage.openConsoleHome();
    await loginPage.expectSessionIsLoggedIn();
  });
  await test.step('Sign Out returns to the login page (B8-1.5)', async () => {
    await consolePage.signOutViaAvatarMenu();
    await loginPage.expectLoginPageShown();
  });
  await test.step('The console home page is no longer open without a session (B8-1.5)', async () => {
    await consolePage.openHomePageByUrl();
    await loginPage.expectLoginPageShown();
  });
});
