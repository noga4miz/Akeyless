import gateway from '../data/gateway.json';
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: Gateway (tests ideas, section 4), FUNCTIONAL, once per user. READ ONLY.
// B21-4.1: the Gateways page and the lab gateway we started in Docker (name and statuses from data/gateway.json).
//  - builder (expected 'pass'): a row with the gateway name and the status Healthy exists.
//  - restricted/reader (expected 'denied', observed): the same name is shown ONLY as Inactive, never as Healthy.
// The title names both users; the description and the asserts follow the user of the project.
test('B21-4.1 Gateways: the lab gateway row is Healthy for the builder and only Inactive for the reader', async ({ loggedIn, gatewaysPage, account }) => {
  const expected = expectedResult('B21-4.1', account.userName); // 'pass' = builder, 'denied' = reader
  await describeTest({
    ids: ['B21-4.1'],
    description: expected === 'pass'
      ? `The Gateways page has a row "${gateway.name}" with the status ${gateway.status}. If this fails, the problem is the environment, not the UI.`
      : `The Gateways page has NO row "${gateway.name}" with the status ${gateway.status} for this user; the name is shown only as ${gateway.statusForReader}.`,
    area: 'Gateway',
    kind: 'Functional',
    story: 'Gateway status',
    user: account.userName,
    severity: 'critical',
  });

  await gatewaysPage.open();
  if (expected === 'pass') {
    await gatewaysPage.expectGateway(gateway.name, gateway.status);
  } else {
    await gatewaysPage.expectGateway(gateway.name, gateway.status, false);
    await gatewaysPage.expectGateway(gateway.name, gateway.statusForReader); // verified in a real run (reader key), 2026-12-22
  }
});
