import identity from '../data/identity.json';
import { describeTest } from '../utils/allure-meta';
import { MASK, parseJson, runCliStep } from '../utils/cli';
import { credentialsOf, expectedResult } from '../utils/users';
import { expect, test } from './fixtures';

// Area: E2E (projects "restricted-identity" and "builder-identity": the same two tests run once per user). Read only.
// Proves that the identity the CONSOLE shows for the logged-in user is the one the CLI reports.
// Private values (Access ID, Account ID) stay in variables: never printed, never in a title, attachment or message.
// The pictures mask them (see pages/ConsolePage.ts); the automatic screenshot is off for these projects (playwright.config.ts).
const profileOf = (user: string) => (identity.profiles as Record<string, string>)[user]; // CLI profile of this user

// Compares in code and shows only MASK in the report; the assert gets a boolean, so a failure never prints a value.
async function expectSameMasked(message: string, same: boolean) {
  await test.info().attach('expected (masked)', { body: MASK, contentType: 'text/plain' });
  await test.info().attach('actual (masked)', { body: MASK, contentType: 'text/plain' });
  expect(same, message).toBe(true);
}

test('E2E-3.1 Identity: Access ID in the avatar menu == Sub Claims == CLI describe-sub-claims == .env', async ({ loggedIn, consolePage, userName }) => {
  const profile = profileOf(userName);
  await describeTest({
    ids: ['E2E-3.1'],
    description: 'Opens the avatar menu, reads the Access ID line and the Sub Claims dialog (claim client_unique_id), reads the same with the CLI (describe-sub-claims) and checks that all three equal the Access ID in .env. Values are compared in code and never shown.',
    stage: 'E2E',
    area: 'E2E',
    kind: 'Functional',
    story: 'Identity UI vs CLI',
    user: userName,
  });
  expectedResult('E2E-3.1', userName);
  const envAccessId = credentialsOf(userName).accessId;

  let menuAccessId = '';
  try {
    await consolePage.openAvatarMenu();
    menuAccessId = await consolePage.readAccessIdFromMenu();
    expect(/^p-[a-z0-9]+$/i.test(menuAccessId), 'the avatar menu shows an Access ID (p-...)').toBe(true);
    const claimAccessId = await consolePage.openSubClaims(identity.claim);
    await expectSameMasked('the Sub Claims value equals the Access ID of the menu', claimAccessId === menuAccessId);
    await consolePage.closeDialog();
  } finally {
    await consolePage.leaveAvatarMenuPage(); // the page text must not hold the Access ID if a step failed
  }

  // Second, UI-independent check: the CLI (talks to the Akeyless API) reports the same identity.
  const r = await runCliStep('CLI: akeyless describe-sub-claims', ['describe-sub-claims', '--json'], 'exit code 0, the claim holding the Access ID is present', profile);
  expect(r.code, 'describe-sub-claims exit code').toBe(0);
  const claims = parseJson(r.stdout).sub_claims as Record<string, string[]>;
  const cliAccessId = claims?.[identity.claim]?.[0];
  await expectSameMasked('the CLI Access ID equals the one in the console and in .env', cliAccessId === menuAccessId && menuAccessId === envAccessId);
});

test('E2E-3.2 Identity: Account ID on the Account Info page == CLI get-account-settings', async ({ loggedIn, consolePage, userName }) => {
  const profile = profileOf(userName);
  await describeTest({
    ids: ['E2E-3.2'],
    description: 'Opens the avatar menu, then Account Info (Account Settings page), reads the Account ID (company, alias and email are masked in the pictures), reads the same with the CLI (get-account-settings) and checks they are equal. Values are compared in code and never shown.',
    stage: 'E2E',
    area: 'E2E',
    kind: 'Functional',
    story: 'Identity UI vs CLI',
    user: userName,
  });
  expectedResult('E2E-3.2', userName);

  let uiAccountId = '';
  try {
    await consolePage.openAvatarMenu();
    uiAccountId = await consolePage.openAccountInfo(identity.accountBoxes[0], identity.accountBoxes);
    expect(uiAccountId.startsWith('acc-'), 'the Account Info page shows an Account ID (acc-...)').toBe(true);
  } finally {
    await consolePage.leaveAvatarMenuPage(); // the page text must not hold the Account ID or email if a step failed
  }

  // Second, UI-independent check. The output of get-account-settings has email and phone: runCliStep attaches only its length.
  const r = await runCliStep('CLI: akeyless get-account-settings', ['get-account-settings', '--json'], 'exit code 0, account_id present', profile);
  expect(r.code, 'get-account-settings exit code').toBe(0);
  await expectSameMasked('the CLI Account ID equals the one on the Account Info page', parseJson(r.stdout).account_id === uiAccountId);
});
