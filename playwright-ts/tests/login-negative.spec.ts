import protectedUrls from '../data/protected-urls.json';
import wrong from '../data/invalid-credentials.json';
import { describeTest } from '../utils/allure-meta';
import { test } from './fixtures';

// Area: Login and session, NEGATIVE. Runs ONCE (project "negative"), not per user: nothing here depends on a user.
// Also here: B8-1.3 empty fields and B8-1.4 protected page without a session (no typed key, so the screenshot stays on).
// The values come from data/invalid-credentials.json (FAKE, explained there).
// B8-1.2 Wrong key. The message was taken from a real run (gateway 5.9.0).
test('B8-1.2 Login: a wrong key is refused', async ({ loginPage }) => {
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

// B8-1.3 Empty fields. The required texts were observed (gateway 5.9.0): "The Access ID field is required." and the same for Access Key.
test('B8-1.3 Login: Sign in with empty fields is refused', async ({ loginPage }) => {
  await describeTest({
    ids: ['B8-1.3'],
    description: 'Clicking Sign in with both fields empty starts no session: the form marks both fields required and the login page stays.',
    area: 'Login',
    kind: 'Negative',
    story: 'Empty fields',
  });

  await loginPage.openAccessKeyLogin();
  await loginPage.submitEmptyForm();
  // DEMO: wrong locator on purpose, do not merge (field name 'Access Keyy' does not exist, so the element is not found)
  await loginPage.expectRequiredMessages(['Access ID', 'Access Keyy']);
  await loginPage.expectStillOnLoginPage();
});

// B8-1.4 Protected pages without a session, one case per URL (same logic, only the URL changes; the list is in data/protected-urls.json).
for (const url of protectedUrls) {
  test(`B8-1.4 Login: opening ${url} without a session shows the login page`, async ({ loginPage }) => {
    await describeTest({
      ids: ['B8-1.4'],
      description: `Opening ${url} directly with no session redirects to the login page /console/ (observed for /console/items).`,
      area: 'Login',
      kind: 'Negative',
      story: 'Protected page without a session',
      parameters: { url },
    });

    await loginPage.openProtectedPageByUrl(url);
    await loginPage.expectLoginPageShown();
  });
}
