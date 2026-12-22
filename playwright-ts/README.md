# Playwright UI tests for the Akeyless Gateway console (task 5)

Playwright (TypeScript) tests that log in to the Akeyless Gateway console with an API key and check the home page.

## Layout
| Path | Purpose |
|---|---|
| `data/expected-by-user.json` | Expected result per test id and user: pass / denied |
| `data/invalid-credentials.json` | FAKE values for the wrong-key test |
| `utils/users.ts` | Reads users (names of env variables) from `../data/akeyless-users.json` and the expected results |
| `utils/allure-meta.ts` | Allure fields and the report tree (2. UI > area > group), set centrally |
| `pages/LoginPage.ts` | Page object for the login page |
| `locators/locators.json` | All locators in one file |
| `utils/locators.ts` | `loc()` helper that reads the locators |
| `tests/login.spec.ts` | Functional, once per user (project `restricted`, `builder`): B8-1.1, B8-1.5 Login: sign in, the session survives a page reload, Sign Out ends it (one login-flow test) |
| `tests/login-negative.spec.ts` | Negative, once (project `negative`): B8-1.2 a wrong key is refused, B8-1.3 empty fields are refused, B8-1.4 a protected page without a session shows the login page |
| `tests/e2e.spec.ts` | E2E, builder only (project `e2e`, depends on `builder-setup`): E2E-1 Static Secret (builder): create in the console, check in console and CLI, delete, check it is gone. Run: `npx playwright test --project=e2e` |
| `tests/e2e-identity.spec.ts` | E2E, read only, per user (projects `restricted-identity`, `builder-identity`): E2E-3.1 the Access ID shown in the console, the CLI and `.env` is the same; E2E-3.2 the Account ID shown in the console and by the CLI is the same. CLI profile per user: `data/identity.json`. Automatic screenshot/trace/video are off (private values); masked step pictures only. Run: `npx playwright test --project=restricted-identity --project=builder-identity` |
| `tests/navigation.spec.ts` | Per user (projects `restricted-pages`, `builder-pages`): B20-2.1 the side-menu links open their pages, data-driven from `data/navigation.json` |
| `tests/items.spec.ts` | Per user: B22-3.3 Filter by name keeps only the matching rows, B22-3.4 the New menu lists all item types (read only) |
| `tests/gateways.spec.ts` | Per user: B21-4.1 the lab gateway row is Healthy for the builder and only Inactive for the reader (`status` and `statusForReader` in `data/gateway.json`; why the reader sees Inactive: TODO: verify) |
| `tests/api/api-secret.spec.ts` | REST API, reader key, read only (project `api`, no browser, no login state): API-1 `/auth` returns a token, `/describe-item` of the lab secret returns its name (the value is never read), a fake token gives 401, a missing item gives 404 NotFound. Helper: `utils/akeyless-api.ts` (Playwright `request` fixture; base URL `https://api.akeyless.io`, env `AKEYLESS_API_URL` overrides it). It also gives the third check of E2E-1. Run: `npx playwright test --project=api` |
| `data/protected-urls.json` | URLs opened without a session (B8-1.4) |
| Test ids and titles | Ids like B20-2.1 come from the tests ideas list: task id, then idea number. Title format: `<ID> <Area>: <what is checked>`. The full, generated list of tests is `../docs/test-catalog.md` (regenerate with `npm run catalog`); it is not copied here |
| `docs/ui-map.md` (in `playwright-ts/`) | Map of the console UI (pages, locators, notes) |

## Run on the host
```
npm ci
npx playwright install chromium
npx playwright test
npm run test:headed   # see the browser (default `npm test` is headless, as in CI)
npm run test:fail-demo   # intentional failure: exits 1 and writes a trace.zip (see "Trace and the intentional failure")
npm run report        # open the HTML report
```

## Run in the container
From `docker/` (the Gateway must be running):
```
docker compose --env-file ../.env --profile tests run --rm playwright
```

## Environment variables
- `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (user `restricted`) and `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (user `builder`): from the repo-root `.env` (git-ignored). The names come from `../data/akeyless-users.json`. Never commit or print them.
- `AKEYLESS_TEST_FOLDER` (required, no default): the Akeyless folder of ALL test objects, for example `/Some/Folder`; read by `utils/test-folder.ts`; in CI it is the GitHub Variable of the same name. Tests fail with a clear message when it is unset.
- `BASE_URL`: default `http://127.0.0.1:8000`; in the container `http://gateway:8000`.

## Auth notes and limits
- Login uses the **Access Key** tab (API key), so there is no 2FA and it can run in CI.
- The Email tab fails; do not use it.
- Shared login (B24, supersedes the B16 "no saved login state" decision): per user, a `<user>-setup` project logs in once and saves `auth/<user>.json` (git-ignored, in `.dockerignore`; the token sits in localStorage, so treat the file as a secret). The `<user>-pages` projects load it; `login.spec` runs last in a fresh context, so Sign Out cannot break the others. If a saved state is missing, the `loggedIn` fixture falls back to a typed login with masked values.
- Trace and screenshot are off in the user projects, so the typed key and the Access ID in the avatar menu are never recorded.
- Adding a test: add its id to `data/expected-by-user.json` for every user, call `expectedResult(id, account.userName)` and `describeTest(...)`. A permission check uses `denied`; a test that does not apply to a user is left out of that user's project in `playwright.config.ts` (`pagesScope`), never skipped. E2E projects wait for two gates: `builder-setup` (UI) and `cli-canary` (CLI); `globalSetup` fails the run when the CLI or a profile is missing.

## Screenshots (test evidence)
- The automatic screenshot is `on` by default (`playwright.config.ts`) and off in the projects that type or show a key (setup, login, identity, cli-canary, cli). For example every test of the `negative` project saves a screenshot at the end: `test-results/<test-folder>/test-finished-1.png`. The same image is attached in the HTML report (`npm run report`, open the test, see the screenshot attachment).
- Video is off (screenshots take less space).
- The per-user tests have automatic trace, screenshot and video off, because they type the Access Key; they take masked step pictures with `evidence()` (`utils/evidence.ts`) instead.

Rules: no test needs an admin key or user, and nothing is skipped to look green (a missing key or prerequisite fails with a clear message). The environment checks (pytest `../checks/`) are not part of this project: they run on the host or the CI runner, not in a container, on purpose.

## Where the tests connect
One mapping, `data/connections.json` (shown in every Allure test as the parameter `connects to`):

| Stage | Tests | Connects to |
|---|---|---|
| UI | `login`, `navigation`, `items*`, `gateways`, negative | the LOCAL Gateway console: host `http://127.0.0.1:8000`, container `http://gateway:8000` (`BASE_URL`) |
| CLI | `tests/cli/*.spec.ts` | the Akeyless cloud API: the profiles in `.tools/profiles` have an empty `gateway_url`, so the CLI uses its default endpoint (TODO: verify the exact URL in the docs) |
| API | `tests/api/*.spec.ts` | the Akeyless cloud REST API (`https://api.akeyless.io`, env `AKEYLESS_API_URL` overrides) |
| E2E | `e2e.spec.ts`, `e2e-identity.spec.ts` | both: the UI part on the local Gateway console, the CLI and API parts on the cloud API (same account) |

## Headed, headless, trace and parameters (B9)
- `npm test` runs headless (also in CI). `npm run test:headed` shows the browser. WSL has no display, so headed was proven with `xvfb-run -a npm run test:headed -- --project=negative` (4 passed). The user agent differs: `HeadlessChrome/161` headless, `Chrome/161` headed.
- Trace and the intentional failure: trace was tried with `retain-on-failure` on the `*-pages` and `e2e` projects. After failing one test on purpose, the trace was searched for the real saved-session values (counts only): the pages project matched 8 of 24 patterns, e2e had 9 hits, and Authorization/cookie words appeared 188 / 865 times. Session data is in the trace, so trace stays OFF for every real-login project (reason in the comments of `playwright.config.ts`). Allure drops traces anyway.
- `tests/diagnose-demo.spec.ts` (tag `@intentional-fail`, no login, no typing) is in project `diagnose-demo`, which exists only when `DIAGNOSE_DEMO=1`. Run `npm run test:fail-demo` on the host; it exits 1 and writes `trace.zip`. In the container, from `docker/`: `docker compose --env-file ../.env --profile tests run --rm -e PW_ARGS="--project=diagnose-demo" -e DIAGNOSE_DEMO=1 playwright`. A plain `playwright test --list` shows 0 diagnose tests; CI is unchanged.
- Parameters: `AKEYLESS_TEST_FOLDER` (existing) and the new `AKEYLESS_TEST_PREFIX` (default `PlaywrightSecret_`, read as `TEST_PREFIX` in `utils/test-folder.ts`; `{prefix}` placeholder in `data/cli-commands.json`).
- Known open item: the default folder in `data/static-secret-create.json` contains a personal user name (not fixed).
