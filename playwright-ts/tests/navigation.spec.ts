import navigation from '../data/navigation.json';
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: Navigation (tests ideas, section 2), FUNCTIONAL, once per user. B20-2.1: every side-menu link opens its page.
// Data-driven: one row per link in data/navigation.json, the same logic for each (like @pytest.mark.parametrize).
for (const { link, url, title } of navigation.pages) {
  test(`B20-2.1 Navigation: the side-menu link "${link}" opens ${url}`, async ({ loggedIn, consolePage, account }) => {
    await describeTest({
      ids: ['B20-2.1'],
      description: `Click the side-menu link "${link}": the URL becomes ${url} and the page title is "${title}".`,
      area: 'Navigation',
      kind: 'Functional',
      story: 'Side menu',
      user: account.userName,
      parameters: { link },
    });
    expectedResult('B20-2.1', account.userName);

    await consolePage.openMenuLink(link, url, title);
  });
}
