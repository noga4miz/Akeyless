# Playwright UI tests for the Akeyless Gateway console (task 5)

Playwright (TypeScript) tests that log in to the Akeyless Gateway console with an API key and check the home page.

## Layout
| Path | Purpose |
|---|---|
| `auth/login.setup.ts` | Setup project: logs in with the Access Key and saves `auth/state.json` (git-ignored) |
| `pages/LoginPage.ts` | Page object for the login page |
| `locators/locators.json` | All locators in one file |
| `utils/locators.ts` | `loc()` helper that reads the locators |
| `tests/login.spec.ts` | B8-1.1 saved session opens the home page, B8-1.2 wrong key is rejected |
| `tests/logout.spec.ts` | B8-1.5 Sign Out |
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
- `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY`: from the repo-root `.env` (git-ignored). Never commit or print them.
- `BASE_URL`: default `http://127.0.0.1:8000`; in the container `http://gateway:8000`.

## Auth notes and limits
- Login uses the **Access Key** tab (API key), so there is no 2FA and it can run in CI.
- The Email tab fails; do not use it.
- The session expires, so each run logs in again.
- The saved state is tied to the origin. A state saved in the container (`gateway:8000`) does not work on the host (`127.0.0.1:8000`); each run logs in again.
- Trace and screenshot are off in the setup project, so the typed key is never recorded.

## Screenshots (test evidence)
- Every test (except login setup) saves a screenshot at the end: `test-results/<test-folder>/test-finished-1.png`. The same image is attached in the HTML report (`npm run report`, open the test, see the screenshot attachment).
- Video is off (screenshots take less space).
- The login setup (`auth/login.setup.ts`) has automatic trace, screenshot and video off, because it types the Access Key.
- Instead, the setup takes 4 per-step pictures with `evidence()` (`utils/evidence.ts`), saved in `docs/evidence/`:
  - `b7-step1-login-page.png`
  - `b7-step2-access-key-tab.png`
  - `b7-step3-fields-masked.png`
  - `b7-step4-home.png`
- The Access ID and Access Key fields are masked in these pictures, so no key is visible.
