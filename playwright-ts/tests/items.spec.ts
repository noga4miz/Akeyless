import filter from '../data/items-filter.json';
import itemTypes from '../data/item-types.json';
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: Items (tests ideas, section 3), FUNCTIONAL, once per user. READ ONLY: no item is created, changed or deleted.
// Creating a Static Secret (3.1, 3.5, 3.6) is a separate task and is not part of this file.

test('B22-3.3 Items: Filter by name keeps only the matching rows', async ({ loggedIn, itemsPage, account }) => {
  await describeTest({
    ids: ['B22-3.3'],
    description: 'Typing in "Filter by name" keeps the matching row; a text that matches nothing shows "No items to display".',
    area: 'Items',
    kind: 'Functional',
    story: 'Filter by name',
    user: account.userName,
  });
  expectedResult('B22-3.3', account.userName);

  await itemsPage.open();
  await itemsPage.filterByName(filter.hit.text);
  await itemsPage.expectRowShown(filter.hit.row);
  await itemsPage.filterByName(filter.none.text);
  await itemsPage.expectNoItems();
});

test('B22-3.4 Items: the New menu lists all item types', async ({ loggedIn, itemsPage, account }) => {
  await describeTest({
    ids: ['B22-3.4'],
    description: 'Items > New opens a menu with the 12 item types seen on gateway 5.9.0 (answers: which secret types can be created). Nothing is created.',
    area: 'Items',
    kind: 'Functional',
    story: 'New menu',
    user: account.userName,
  });
  expectedResult('B22-3.4', account.userName);

  await itemsPage.open();
  await itemsPage.openNewMenu();
  await itemsPage.expectNewMenuOffers(itemTypes.types);
});
