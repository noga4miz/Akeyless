# Playwright UI tests for the Akeyless Gateway console (task 5)

Playwright (TypeScript) tests that log in to the Akeyless Gateway console with an API key and check the home page.

## Layout
| Path | Purpose |
|---|---|
| `data/expected-by-user.json` | Expected result per test id and user: pass / denied / skip |
| `data/invalid-credentials.json` | FAKE values for the wrong-key test |
| `utils/users.ts` | Reads users (names of env variables) from `../data/akeyless-users.json` and the expected results |
| `utils/allure-meta.ts` | Allure fields and the report tree (2. UI > area > group), set centrally |
| `pages/LoginPage.ts` | Page object for the login page |
| `locators/locators.json` | All locators in one file |
| `utils/locators.ts` | `loc()` helper that reads the locators |
| `tests/login.spec.ts` | Functional, once per user (project `restricted`, `builder`): B8-1.1 + B8-1.5 login, session persists, Sign Out (one login-flow test) |
| `tests/login-negative.spec.ts` | Negative, once (project `negative`): B8-1.2 wrong key, B8-1.3 empty fields, B8-1.4 protected page without a session |
| `tests/e2e.spec.ts` | E2E, builder only (project `e2e`, depends on `builder-setup`): E2E-1 create a Static Secret in the console, verify in UI and CLI, delete, verify gone. Run: `npx playwright test --project=e2e` |
| `tests/navigation.spec.ts` | Per user (projects `restricted-pages`, `builder-pages`): B20-2.1 side-menu links, data-driven from `data/navigation.json` |
| `tests/items.spec.ts` | Per user: B22-3.3 Filter by name, B22-3.4 New menu lists the 12 item types (read only) |
| `tests/gateways.spec.ts` | Per user: B21-4.1 the lab gateway is Healthy (the reader key sees it only as Inactive: expected `denied`) |
| `data/protected-urls.json` | URLs opened without a session (B8-1.4) |
| Test ids | Ids like B20-2.1 come from the tests ideas list (`docs-he/tests-ideas`): task id, then idea number |
| `docs/ui-map.md` (in `playwright-ts/`) | Map of the console UI (pages, locators, notes) |

## Run on the host
```
npm ci
npx playwright install chromium
npx playwright test
npm run test:headed   # see the browser
npm run report        # open the HTML report
```

## Run in the container
From `docker/` (the Gateway must be running):
```
docker compose --env-file ../.env --profile tests run --rm playwright
```

## Environment variables
- `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (user `restricted`) and `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (user `builder`): from the repo-root `.env` (git-ignored). The names come from `../data/akeyless-users.json`. Never commit or print them.
- `BASE_URL`: default `http://127.0.0.1:8000`; in the container `http://gateway:8000`.

## Auth notes and limits
- Login uses the **Access Key** tab (API key), so there is no 2FA and it can run in CI.
- The Email tab fails; do not use it.
- There is no saved login state: Sign Out ends the token on the server, so every test logs in by itself. If a later area (items, gateway) needs a logged-in start, add one setup project per user then.
- Trace and screenshot are off in the user projects, so the typed key and the Access ID in the avatar menu are never recorded.
- Adding a test: add its id to `data/expected-by-user.json` for every user, call `expectedResult(id, account.userName)` and `describeTest(...)`. A permission check uses `denied`, not `skip`.

## Screenshots (test evidence)
- Every test of the `negative` project saves a screenshot at the end: `test-results/<test-folder>/test-finished-1.png`. The same image is attached in the HTML report (`npm run report`, open the test, see the screenshot attachment).
- Video is off (screenshots take less space).
- The per-user tests have automatic trace, screenshot and video off, because they type the Access Key; they take masked step pictures with `evidence()` (`utils/evidence.ts`) instead.
