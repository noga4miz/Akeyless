import { describeTest } from '../utils/allure-meta';
import { test } from './fixtures';

// B8-1.5 Logout. In its own file because it types the real key and shows the Access ID in the avatar menu:
// Playwright's automatic screenshot (taken at the end of the test, BEFORE fixture cleanup, so a fixture cannot
// hide the menu) and the trace are switched off. Only the masked pictures of evidence() are kept.
// The failure snapshot (error-context.md) cannot be switched off, so a failure inside the menu steps first
// leaves the page (see the catch below).
// test.use(screenshot/trace) is allowed only at the top of a file, not inside a describe block.
test.use({ storageState: { cookies: [], origins: [] }, screenshot: 'off', trace: 'off' });

// Sign Out ends the token on the server (checked: the saved state stopped working after it), so this test
// logs in again by itself and never uses the shared saved session.
test('B8-1.5 Sign Out ends the session and /console/home returns to the login page', async ({ loginPage, consolePage }) => {
  await describeTest({
    id: 'B8-1.5',
    description:
      'After a fresh login, Sign Out in the top-right avatar menu returns to the login page, and opening ' +
      '/console/home directly shows the login page again. A separate login is used so the shared saved session stays valid.',
    feature: 'Login',
    story: 'Logout',
    severity: 'critical',
  });

  await loginPage.openAccessKeyLogin();
  await loginPage.signInWithEnvKey();
  try {
    await consolePage.openAvatarMenu();
    await consolePage.signOut();
  } catch (error) {
    await consolePage.leaveAvatarMenuPage(); // the failure report must not contain the Access ID
    throw error;
  }
  await loginPage.expectLoginPageShown();
  await consolePage.openHomePageByUrl();
  await loginPage.expectLoginPageShown();
});
