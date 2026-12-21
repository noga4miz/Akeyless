import wrong from '../data/invalid-credentials.json';
import { describeTest } from '../utils/allure-meta';
import { test } from './fixtures';

// Area: Login and session, NEGATIVE. Runs ONCE (project "negative"), not per user: nothing here depends on a user.
// B8-1.3 (empty fields) and B8-1.4 (protected page without a session) are planned only, not written yet.
// The values come from data/invalid-credentials.json (FAKE, explained there).
// B8-1.2 Wrong key. The message was taken from a real run (gateway 5.9.0).
test('B8-1.2 login with a wrong key is refused', async ({ loginPage }) => {
  await describeTest({
    ids: ['B8-1.2'],
    description: 'A well-formed but unknown Access ID with a wrong key must not start a session: the login page stays and shows "Authentication failed.".',
    area: 'Login',
    kind: 'Negative',
    story: 'Wrong key',
    severity: 'critical',
  });

  await loginPage.openAccessKeyLogin();
  await loginPage.signInWith(wrong.wrongKey.accessId, wrong.wrongKey.accessKey);
  await loginPage.expectMessage(wrong.wrongKey.expectedMessage);
  await loginPage.expectStillOnLoginPage();
});
