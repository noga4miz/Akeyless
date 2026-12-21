# Gateway console UI map

Only facts seen in real runs (gateway 5.9.0, local console `http://localhost:8000/console`, 2026-12-21). Locators live in `locators/locators.json`; this file says where they are used and what was learned. Unknown items are marked `TODO: verify`.

## Pages (URLs)
| URL | What it is | Notes |
|---|---|---|
| `/console/` | Login page | Tabs; only the "Access Key" tab is used (API key, no 2FA) |
| `/console/home` | Home after login | Side menu with an "Items" link is the "logged in" marker |
| `/console/items` | Items list | With no session it redirects to the login page (planned test B8-1.4) |
| `/console/targets` | Targets page | Opens only for users whose role allows it; others are sent back to home (TODO: verify, seen in an earlier run, no test now) |

## Login page (`pages/LoginPage.ts`, group `login`)
- Tab: role `tab` "Access Key". Fields: role `textbox` "Access ID" and "Access Key". Button: role `button` "Sign in".
- The page is a single-page app: wait for the tab to be visible before typing, or the screenshot is blank.
- Messages (exact text): empty Access ID "The Access ID field is required."; empty key "The Access Key field is required."; malformed ID "The Access ID format is invalid."; well-formed unknown ID with a wrong key "Authentication failed." (used by B8-1.2, values in `data/invalid-credentials.json`).
- Logged in = URL contains `/console/home`, the "Items" link is visible, "Sign in" is gone.

## Session
- No saved login state (B16). Every test logs in by itself with the key of its user (project `restricted` or `builder`).
- Sign Out ends the token on the server: a saved state used afterwards is no longer logged in, so a shared state would break other tests of the same user.

## Test structure and ids (B16)
| Id | Where | Per user? |
|---|---|---|
| B8-1.1 session persists | `tests/login.spec.ts`, step of the E2E test | yes (restricted, builder) |
| B8-1.5 Sign Out | `tests/login.spec.ts`, step of the E2E test | yes |
| B8-1.2 wrong key | `tests/login-negative.spec.ts` | once |
| B8-1.3 empty fields, B8-1.4 protected page without a session | planned only | once |
Allure: `2. UI > Login > Functional: user <name>` and `2. UI > Login > Negative`. Expected result per user: `data/expected-by-user.json`.

## Avatar menu and Sign Out (`pages/ConsolePage.ts`, group `console`)
- Avatar button, top right: no accessible name, so css `[data-test="appAccountBtn"] button`.
- The menu shows the user's Access ID line (a `p` like `p-xxxxxx`): every picture of it is masked, and the logout test turns the automatic screenshot and trace off.
- The menu slides in: wait for finite animations to end before taking a masked picture.
- "Sign Out" is text (exact) in the menu; after it the login tab is visible. Opening `/console/home` afterwards shows the login page.
- A failed test saves a text snapshot with the menu open (it contains the Access ID), so the test leaves to `about:blank` on failure.

## Side menu / Items
- Links are role `link` with the exact name (e.g. "Items"). A link hidden by role can pass an absence check too early: also check the URL. 
- Items list filter: role `textbox` "Filter by name"; type it only after a row is drawn. Items inside a folder are not at top level (TODO: verify folder navigation, no test now).
- Create form, delete dialog: not mapped now (parked, TODO: verify).
