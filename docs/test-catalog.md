# Test catalog

The tests that exist today. Last update: 2026-12-20, branch `akeyless/B7-ui-login-container`.

Run (from `docker/`): `docker compose --env-file ../.env --profile tests run --rm playwright`
Report: `playwright-ts/playwright-report/index.html` (`npm run report`).

## Screenshot helper

`playwright-ts/utils/evidence.ts`: `evidence(page, testInfo, name, mask[])` takes a named screenshot with a mask over the given locators and attaches it to the HTML report (`testInfo.attach`). `LoginPage.secretFields()` returns the Access ID and Access Key textboxes; they are masked in every login screenshot, whatever the input type.

## Structure (B16, 2026-12-21)

Two Playwright projects, one per user of `data/akeyless-users.json` (`restricted`, `builder`), run the same functional spec; a third project `negative` runs the negative spec once. No setup project and no saved login state: every test logs in by itself (Sign Out ends the token on the server).

Allure tree (set centrally in `playwright-ts/utils/allure-meta.ts`):

```
2. UI
  Login
    Functional: user restricted   B8-1.1 + B8-1.5 login flow
    Functional: user builder      B8-1.1 + B8-1.5 login flow
    Negative                      B8-1.2 wrong key (once)
```

Expected result per test and user: `playwright-ts/data/expected-by-user.json` (`pass` | `denied` | `skip` with a reason), read by `expectedResult()` in `playwright-ts/utils/users.ts`. Today every cell is `pass`. `denied` is for permission checks (the test asserts the refusal), `skip` only when a test does not apply to a user. Fake values of the wrong-key test: `playwright-ts/data/invalid-credentials.json`.

Last result: 2026-12-21, container, 3 passed (2 users + 1 negative), about 8 s, exit 0, twice. CI time: one more login per run (two users), a few seconds.

## 1. B8-1.1 + B8-1.5 login, session persists, Sign Out (login flow), per user

- File: `playwright-ts/tests/login.spec.ts` (one test, four `test.step`s): login; session persists after a new page load (B8-1.1); Sign Out returns to the login page; `/console/home` by URL shows the login page (B8-1.5).
- Automatic screenshot and trace are off for the user projects (the key is typed, the avatar menu shows the Access ID); masked step pictures are kept.

## 2. B8-1.2 login: wrong key is rejected (negative, once)

- File: `playwright-ts/tests/login-negative.spec.ts`. A well-formed unknown Access ID with a wrong key (fake values from `data/invalid-credentials.json`) must not start a session: the login page stays and shows "Authentication failed.".

## 3. E2E-1 create, verify in UI and CLI, delete, verify gone (builder only)

- File: `playwright-ts/tests/e2e.spec.ts` (project `e2e`, Allure stage `4. E2E`). The assignment flow in one test: create a Static Secret in the console with a fake value (Finish), check the list row and location, read the value with the CLI (`get-secret-value`, compared in code and shown masked), delete it in the UI, then check it is gone in the CLI (exit code not 0) and in the UI list. The fixture deletes it in the teardown if a step fails. Skipped when the CLI or the builder profile is missing.
- The restricted user is skipped (it must not create; refusal is B8.4-1). Expectation: `data/expected-by-user.json` (`E2E-1`).

## Planned only (not written)

- B8-1.3 empty fields (negative).
- B8-1.4 protected page without a session.

## Open

- Navigation (one data-driven test), Items + static secret and Gateway are separate areas from the tests ideas page; they get their own spec files when written (see Tests to add).

## Tests to add (not implemented yet)

These are plans, not results. Every locator and message below is TODO: verify (the create form and the error text have not been seen yet).

| ID | Task | Test | Notes |
|---|---|---|---|
| B8 (idea 3.1) | 5 | Create a static secret with a unique name (`PlaywrightSecret_<timestamp>`) under `/Candidate GitHub Access/login/<user>/`; assert it appears in the Items list or details page; second check with the CLI; delete it in teardown, also when the test fails | needs a key that may create items: the `builder` user in `data/akeyless-users.json` (the `restricted` key may not) |
| B8 (idea 3.6) | 5 | Missing permissions (negative): with the `restricted` key, trying to create a secret fails; `MySecret` stays visible, other items are not | CLI already showed 401 UnauthorizedAccess for the reader creating a secret (`docs/evidence/api-keys-cli-check.md`); the UI error text is TODO: verify |
| B9 | 5 | Same tests headed and headless, trace on failure, one intentional failure for diagnosis | DONE locally (B9, PR pending): `tests/diagnose-demo.spec.ts` (@intentional-fail, project `diagnose-demo`, only with `DIAGNOSE_DEMO=1`, `npm run test:fail-demo`); trace stays OFF for every real-login project |
| B13 | extra | Regression extension: create/read/update/delete, negative cases | optional |

