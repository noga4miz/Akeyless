# Playwright tests (task 5)

Playwright (TypeScript) tests for the Akeyless Gateway console, the CLI and the REST API. The full list of tests is the generated `../docs/test-catalog.md` (`npm run catalog`); it is not copied here. Test titles are `<ID> <Area>: <what is checked>`.

## Structure

| Path | Purpose |
|---|---|
| `tests/*.spec.ts` | UI specs (login, navigation, items, gateways, negative), E2E (`e2e.spec.ts`, `e2e-identity.spec.ts`), gate `cli-canary.spec.ts` |
| `tests/cli/`, `tests/api/` | CLI tests (data-driven from `data/cli-commands.json`) and REST API tests (`utils/akeyless-api.ts`, base URL `https://api.akeyless.io`, env `AKEYLESS_API_URL` overrides) |
| `pages/`, `locators/locators.json`, `utils/locators.ts` | Page objects and all locators in one file (`loc()` helper) |
| `tests/fixtures.ts`, `utils/` | `loggedIn` fixture, CLI helper, step pictures (`evidence.ts`), Allure fields (`allure-meta.ts`), test folder and prefix (`test-folder.ts`) |
| `data/` | Test data and expectations: `expected-by-user.json` (pass / denied per user), `navigation.json`, `connections.json`, `pdf-requirements.json`, fake values in `invalid-credentials.json` |
| `playwright.config.ts` | One project per user and area; the user list comes from `../data/akeyless-users.json` |
| `docs/ui-map.md` | Map of the console UI (pages, locators, notes) |

Projects: `<user>-setup` logs in once and saves `auth/<user>.json` (git-ignored; the token sits in localStorage, so treat it as a secret); `<user>-pages` projects load it; `login.spec` runs last in a fresh context so Sign Out cannot break the others; `negative`, `cli`, `api`, `e2e`, `*-identity`. E2E projects wait for two gates, `builder-setup` (UI) and `cli-canary` (CLI); `globalSetup` fails the run when the CLI or a profile is missing.

Adding a test: add its id to `data/expected-by-user.json` for every user, call `expectedResult(id, account.userName)` and `describeTest(...)`. A test that does not apply to a user is left out of that user's project (`pagesScope` in the config), never skipped.

## Run

    npm ci && npx playwright install chromium
    npx playwright test                    # headless, as in CI
    npm run test:headed                    # see the browser (local only)
    npm run test:fail-demo                 # intentional failure, writes trace.zip (local only)
    npx playwright test --project=api      # REST API tests only
    npm run report                         # HTML report
    npm run typecheck

In the container (the Gateway must be running), from `docker/`: `docker compose --env-file ../.env --profile tests run --rm playwright`.

Environment variables: `AKEYLESS_ACCESS_ID`/`AKEYLESS_ACCESS_KEY` (user `restricted`) and `AKEYLESS_BUILDER_ACCESS_ID`/`AKEYLESS_BUILDER_ACCESS_KEY` (user `builder`) from the git-ignored `../.env`; `AKEYLESS_TEST_FOLDER` (required, no default; GitHub Variable in CI); `AKEYLESS_TEST_PREFIX` (default `PlaywrightSecret_`, the secret name is the prefix plus a timestamp); `BASE_URL` (default `http://127.0.0.1:8000`, in the container `http://gateway:8000`). Missing values fail with a message naming the variable.

## Auth and evidence

- Login uses the **Access Key** tab (API key): no 2FA, so it can run in CI. The Email tab fails for an API key.
- Screenshot is `on` by default and off in projects that type or show a key; video is off; trace is off in every real-login project because a trace holds session data (tested in B9, see the journal) and on only for `negative`. Typed fields are masked in step pictures.
- Where tests connect: UI tests to the local Gateway console; CLI and API tests to the Akeyless cloud (mapping in `data/connections.json`, shown in Allure as `connects to`).

## Tests the PDF required

Mapped in `data/pdf-requirements.json`; `describeTest` sets the Allure label `requirement` for them. Required: E2E-1 (task 5b-5d, also `@smoke`), B8-1.1 and B8-1.5 (5a login), B19.4-1 (task 2, fetch `MySecret` by CLI), B19.3-3 (task 2, role Read + List). All other tests are added by us. Task 4 (`checks/`, `dynamic-secret/`) is also required but is not a Playwright test.

## CI

CI runs these tests in the container against the local Gateway; scope (all, smoke, none) depends on what changed. Everything about it is in `../docs/ci.md` and `../.github/workflows/ci.yml`. The environment checks (`../checks/`) run on the runner, not in a container.
