import { describeTest } from '../utils/allure-meta';
import { test } from './fixtures';

// Area: Login and session (tests ideas, section 1). Thin tests: only calls to page functions.
// B8-1.3 (empty fields) and B8-1.4 (protected page without a session) are planned only, not written yet.

// B8-1.1 Login + session persistence: the session saved by auth/login.setup.ts opens the console without the login form.
// If this fails, the login itself or the saved session is broken; check the trace in the HTML report.
test('B8-1.1 login: saved session opens the console home page', async ({ loginPage }) => {
  await describeTest({
    id: 'B8-1.1',
    description: 'The session saved by the setup project opens the console home page without the login form.',
    feature: 'Login',
    story: 'Saved session',
    severity: 'critical',
  });

  await loginPage.openConsoleWithSavedSession();
  await loginPage.expectSessionIsLoggedIn();
});

test.describe('without a session', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  // B8-1.2 Wrong key (negative). Fake values only. The message was taken from a real run (gateway 5.9.0).
  test('B8-1.2 login with a wrong key is refused', async ({ loginPage }) => {
    await describeTest({
      id: 'B8-1.2',
      description: 'A well-formed but unknown Access ID with a wrong key must not start a session: the login page stays and shows "Authentication failed.".',
      feature: 'Login',
      story: 'Wrong key',
      severity: 'critical',
    });

    await loginPage.openAccessKeyLogin();
    await loginPage.signInWith('p-abcdefghijkl', 'fake-wrong-key');
    await loginPage.expectMessage('Authentication failed.');
    await loginPage.expectStillOnLoginPage();
  });
});
