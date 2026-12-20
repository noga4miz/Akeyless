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

## 2. Smoke: saved session opens the console home page

- File: `playwright-ts/tests/login.spec.ts`, test "saved session opens the console home page".
- Assertions: the same three as above.
- Steps with screenshots:
  1. Open the console home page with the saved session
  2. Check we are logged in
  - step 1 waits for the nav Items link to be visible before the screenshot (the console is a single-page app).
  - plus the automatic end-of-test screenshot (`screenshot: 'on'`).
- Result: passed (2026-12-20, container).

## Open

- Step pictures verified (2026-12-20, container run, 2 passed): both smoke pictures show the drawn Home page (sidebar Items, Gateways, Products Overview); the setup test has 4 pictures with both credential fields masked in steps 2 and 3.
