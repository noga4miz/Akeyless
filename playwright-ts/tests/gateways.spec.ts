import gateway from '../data/gateway.json';
import { describeTest } from '../utils/allure-meta';
import { expectedResult } from '../utils/users';
import { test } from './fixtures';

// Area: Gateway (tests ideas, section 4), FUNCTIONAL, once per user. READ ONLY.
// B21-4.1: the Gateways page shows the lab gateway we started in Docker, as Healthy (name and status from data/gateway.json).
// The restricted (reader) user does not see it as Healthy (observed): the map says 'denied' and the test asserts exactly that.
test('B21-4.1 Gateways page shows our lab gateway as Healthy', async ({ loggedIn, gatewaysPage, account }) => {
  await describeTest({
    ids: ['B21-4.1'],
    description: `The Gateways page lists "${gateway.name}" with the status ${gateway.status} (older registrations of the same name may be Inactive). ` +
      'If this fails, the problem is the environment, not the UI.',
    area: 'Gateway',
    kind: 'Functional',
    story: 'Gateway status',
    user: account.userName,
    severity: 'critical',
  });
  const expected = expectedResult('B21-4.1', account.userName); // 'denied' = this user does not see the gateway as Healthy

  await gatewaysPage.open();
  await gatewaysPage.expectGateway(gateway.name, gateway.status, expected === 'pass');
});
