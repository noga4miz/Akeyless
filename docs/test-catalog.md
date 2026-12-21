# Test catalog

The tests that exist today. Last update: 2026-12-20, branch `akeyless/B7-ui-login-container`.

Run (from `docker/`): `docker compose --env-file ../.env --profile tests run --rm playwright`
Report: `playwright-ts/playwright-report/index.html` (`npm run report`).

Last result: 2026-12-20, in the container: 2 passed (setup + chromium), exit 0. `tsc --noEmit` ok on the host. Secret scan of `playwright-report/` and `test-results/` on the host: clean.

## Screenshot helper

`playwright-ts/utils/evidence.ts`: `evidence(page, testInfo, name, mask[])` takes a named screenshot with a mask over the given locators and attaches it to the HTML report (`testInfo.attach`). `LoginPage.secretFields()` returns the Access ID and Access Key textboxes; they are masked in every login screenshot, whatever the input type.

## 1. Setup: login with Access Key and save the session

- File: `playwright-ts/auth/login.setup.ts`, test "login with Access Key and save the session".
- Assertions (`expectLoggedIn`): the URL matches `/console/home`; the link "Items" is visible; the button "Sign in" is hidden.
- Steps with screenshots:
  1. Login page opened
  2. Access Key tab selected
  3. Access ID and Access Key filled (both fields masked)
  4. Sign in clicked, home page shown
- Trace is OFF in this project, because a trace would record the typed key. Video is off.
- Result: passed (2026-12-20, container).

## 2. B8-1.1 login: saved session opens the console home page

- File: `playwright-ts/tests/login.spec.ts` (this was the old test "saved session opens the console home page").
- Assertions: the same three as above.
- Result: passed earlier (2026-12-20, container); the renamed version is written and reviewed (PASS), CI run pending.

## 3. B8-1.2 login: wrong key is rejected (negative)

- File: `playwright-ts/tests/login.spec.ts`. A well-formed unknown Access ID with a wrong key (fake values only) must not start a session: the login page stays and shows "Authentication failed.".
- Result: written and reviewed (PASS), CI run pending.

## 4. B8-1.5 Sign Out

- File: `playwright-ts/tests/logout.spec.ts`. After Sign Out, `/console/home` returns to the login page.
- Finding: Sign Out ends the token on the server, so the saved session is no longer valid afterwards.
- Result: written and reviewed (PASS), CI run pending.

## Planned only (not written)

- B8-1.3 empty fields (negative).
- B8-1.4 protected page without a session.

## Open

- Step pictures verified (2026-12-20, container run, 2 passed): both smoke pictures show the drawn Home page (sidebar Items, Gateways, Products Overview); the setup test has 4 pictures with both credential fields masked in steps 2 and 3.

## Tests to add (not implemented yet)

These are plans, not results. Every locator and message below is TODO: verify (the create form and the error text have not been seen yet).

| ID | Task | Test | Notes |
|---|---|---|---|
| B8 (idea 3.1) | 5 | Create a static secret with a unique name (`PlaywrightSecret_<timestamp>`) under `/Candidate GitHub Access/login/<user>/`; assert it appears in the Items list or details page; second check with the CLI; delete it in teardown, also when the test fails | needs a key that may create items: the `builder` user in `data/akeyless-users.json` (the `restricted` key may not) |
| B8 (idea 3.6) | 5 | Missing permissions (negative): with the `restricted` key, trying to create a secret fails; `MySecret` stays visible, other items are not | CLI already showed 401 UnauthorizedAccess for the reader creating a secret (`docs/evidence/api-keys-cli-check.md`); the UI error text is TODO: verify |
| B9 | 5 | Same tests headed and headless, trace on failure, one intentional failure for diagnosis | keep trace OFF for any step that types a key |
| B13 | extra | Regression extension: create/read/update/delete, negative cases | optional |

