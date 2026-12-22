import { expect, test } from '@playwright/test';
import { describeTest } from '../../utils/allure-meta';
import { apiDescribeItem, apiToken, expectApiItemGone } from '../../utils/akeyless-api';
import { STATIC_SECRET_PATH, TEST_FOLDER } from '../../utils/test-folder';

// B29 (project "api"): the Akeyless REST API called directly, no browser, no CLI. READ ONLY: it creates nothing.
// "request" is Playwright's built-in HTTP client fixture (like the Python "requests" library).
test('API-1 REST API (reader): log in with the key, read the lab secret metadata, reject a fake token, report a missing item', async ({ request }) => {
  await describeTest({
    ids: ['API-1'],
    description: 'Calls the Akeyless REST API directly with the reader key: /auth returns a token, /describe-item of the existing lab secret returns its name (the value is never read), the same call with a fake token returns 401, and a missing item returns 404 NotFound. Read only.',
    stage: 'API',
    area: 'Secret',
    kind: 'Functional',
    story: 'REST API read access',
    user: 'restricted',
  });

  const token = await apiToken(request, 'restricted'); // asserts status 200 inside

  const found = await apiDescribeItem(request, token, STATIC_SECRET_PATH);
  expect(found.status, 'describe-item of the lab secret returns 200').toBe(200);
  expect(found.body.item_name, 'the item name in the answer').toBe(STATIC_SECRET_PATH);

  const fake = await apiDescribeItem(request, 't-fake-token-not-real', STATIC_SECRET_PATH);
  expect(fake.status, 'a fake token is refused with 401').toBe(401);

  await expectApiItemGone(request, 'restricted', `${TEST_FOLDER}NoSuchItem_Playwright`); // reuse: a name that never exists answers 404 like a deleted one
});
