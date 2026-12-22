# Akeyless

Akeyless technical assignment (Automation & QA). A local lab: an Akeyless Gateway and a Postgres database in Docker, a Python script that fetches secrets, a Playwright (TypeScript) UI test project, and a set of lab checks.

Everything here is written in English. Real credentials are never in this repo (see "Secrets").

## Contents (every folder)

| Path | What it is | Details |
|---|---|---|
| `docker/` | `docker-compose.yml`: Akeyless Gateway (task 3), Postgres (task 4), and the Playwright test container (profile `tests`). `docker/db/` has the DB seed and notes. | `docker/README.md` |
| `dynamic-secret/` | `fetch_secret.py`: logs in with an API Key and fetches a static or a dynamic secret (task 4, script part). Prints no secret values. | `dynamic-secret/README.md` |
| `playwright-ts/` | Playwright tests (task 5): UI tests for the Gateway console, CLI tests, E2E tests and direct REST API tests (project `api`: `tests/api/api-secret.spec.ts`, helper `utils/akeyless-api.ts`). The full list is the generated `docs/test-catalog.md`. | `playwright-ts/README.md` |
| `checks/` | `pytest` lab checks for the whole lab (Gateway, DB, CLI, script, repo hygiene). | `checks/README.md` |
| `data/akeyless-users.json` | The two test users (API Key + Access Role) and a permission matrix. Names of env variables only, never values. | section "Test users" below |
| `docs/lab-journal.md` | Dated log: what was done, commands, versions, results, hurdles, decisions, what is not verified. | the journal |
| `docs/test-catalog.md` | The tests that exist, their assertions and steps, and the tests still to add. | the catalog |
| `docs/evidence/` | Screenshots and redacted outputs. | "Evidence index" below |
| `.github/`, `scripts/` | The CI: workflows `ci.yml` (orchestrator), `lint.yml`, `allure.yml`; local actions in `.github/actions/`; helper scripts `scripts/ci-*.sh`. | section "CI" below, `playwright-ts/ci/README.md` |
| `.env.example` | Template for the git-ignored `.env`, fake values only. `docker/.env.example` is the template for the Gateway/DB variables. | |

## How to run each part

All commands assume the repo root `.env` exists (copy `.env.example` and `docker/.env.example`, put the real values there; `.env` is git-ignored).

**1. Gateway and Postgres (tasks 3 and 4, from `docker/`)**

    cd docker
    docker compose --env-file ../.env config        # check the file, starts nothing
    docker compose --env-file ../.env up -d         # start gateway + postgres
    docker compose --env-file ../.env ps            # wait for "healthy" on postgres
    docker compose --env-file ../.env logs -f gateway
    docker compose --env-file ../.env down          # stop (the DB data volume stays)

Console: `http://localhost:8000/console`. Log in with the **Access Key** tab (the Email form fails for an API Key). Details: `docker/README.md`.

**2. Fetch a secret by script (task 4, from `dynamic-secret/`)**

    python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
    .venv/bin/python fetch_secret.py "/path/to/item"                 # type detected
    .venv/bin/python fetch_secret.py "/path/to/item" --type dynamic

Works today on the static secret `MySecret`. The dynamic path also ran successfully end to end on 2026-12-20 (see "Status"). **Local only:** CI does not run this script; CI runs the equivalent pytest check `checks/test_ds_fetch.py` (PDF task 4b asks for a script or a pipeline; the script is kept for the local demo).

**3. Playwright UI tests (task 5)**

In a container (the way CI runs them), from `docker/`:

    docker compose --env-file ../.env --profile tests run --rm playwright

On the host, from `playwright-ts/`:

    npm ci && npx playwright install chromium
    npx playwright test            # headless
    npm run test:headed            # see the browser
    npm run report                 # open the HTML report
    npm run typecheck
    npx playwright test --project=api    # only the REST API tests (no browser)
    npm run test:fail-demo               # intentional failure, writes a trace.zip (local only, see "Local only" below)

**4. Lab checks (from the repo root)**

    dynamic-secret/.venv/bin/python -m pip install -r checks/requirements.txt   # once
    dynamic-secret/.venv/bin/python -m pytest checks -v

PASSED, FAILED and SKIPPED are different results; SKIPPED is not a pass. The environment checks (pytest `checks/`, Gateway, DB, CLI) run on the host or on the CI runner, NOT inside a container; this is intentional (the checks look at the containers from outside, for example with `docker ps`). Only the Playwright UI tests run in a container.

## Which tests the PDF required, and which we added
The assignment PDF itself required the tests below. They are not tests we invented. Every other test is "Added by us". The mapping is one file, `playwright-ts/data/pdf-requirements.json` (test ID -> PDF line); `describeTest` in `playwright-ts/utils/allure-meta.ts` reads it and sets the Allure label `requirement`, a tag and the first description line on every test.

| Test ID | PDF line | Marking |
|---|---|---|
| E2E-1 | Task 5b-5d: create a static secret in the console with a unique name, assert it in the UI and by CLI/API, clean up (the mandatory test; also in the CI smoke run) | Required by the PDF |
| B8-1.1, B8-1.5 | Task 5a: authenticate to the console with an API key (login, session, sign out) | Required by the PDF |
| B19.4-1 | Task 2: fetch the static secret MySecret with the CLI using the API key | Required by the PDF |
| B19.3-3 | Task 2: access role with Read + List only | Required by the PDF |
| all other tests in `docs/test-catalog.md` | not asked by the PDF | Added by us |

Task 4 (the Dynamic Secret, `checks/` and `dynamic-secret/`) is also a PDF requirement, but it is not a Playwright test. The generated `docs/test-catalog.md` has no marking column yet (its generator is code, not changed here); the marking is in the Allure report and on `docs/tests-explained.html`.

## Test users (data/akeyless-users.json)
One file lists the test users and their type. A "user" here is an API Key auth method plus its Access Role (not a human login). Today: `restricted` (read+list only, exists; auth method `lab-reader`, formerly `Cli`) and `builder` (create/update/delete on items and targets; auth method `lab-builder`, role `lab-builder-role`; verified by CLI on 2026-12-20, see `docs/evidence/api-keys-cli-check.md`). The file holds env variable names, the rules, and a permission matrix (each cell marked verified, expected or TODO: verify). Real Access IDs and Keys are only in the git-ignored `.env` (template `.env.example`), never in this file. The `builder` user is an additional API Key with more permissions than `lab-reader`, for the automation (it is the Gateway container's identity, it created the Target and the Dynamic Secret from the CLI, and it is the user of the Playwright tests that create and delete secrets, for example `tests/e2e.spec.ts`); its role has Read, List and more on Items and Targets and Read, List on Auth Methods and Access Roles. The builder key (API Key auth method `lab-builder` and its role) was created in the console UI by the user; the repo has no CLI command that creates it. It is a builder role, not admin, no test needs admin, and this work added no new GitHub Secret (the two `AKEYLESS_BUILDER_*` Secrets already existed for the Gateway).

## Authentication of the UI tests, and its limits
- The tests log in to the Gateway console with an **API Key** on the **Access Key** tab (Access ID + Access Key from `.env` or from CI secrets). An API Key has no 2FA, so the login can be automated and can run in CI.
- Shared login (B24, supersedes the B16 "no saved login state" decision): per user, a `<user>-setup` project logs in once and saves `playwright-ts/auth/<user>.json` (git-ignored, in `.dockerignore`; the token sits in localStorage, so treat the file as a secret). The `<user>-pages` projects load it; `login.spec` runs last in a fresh context, so Sign Out cannot break the others. If a saved state is missing, the `loggedIn` fixture falls back to a typed login with masked values.
- Limits:
  - The Email tab (email + password) fails for an API Key; do not use it.
  - The session expires, so every run logs in again.
  - The per-user tests record no automatic trace or screenshot, because they type the key; their step pictures mask the credential fields.
  - A missing or empty key variable of a user fails the test with a message naming the variable (decided in PIPE-DESIGN: fail, never skip).
- **Open decision (for the user):** the assignment text says "SaaS console" (console.akeyless.io). Our tests run against the local **Gateway console** (`http://127.0.0.1:8000/console`, Gateway 5.9.0). `BASE_URL` is a parameter, so it can change. Whether console.akeyless.io accepts API-key login: TODO: verify. GitHub OIDC login is the other method the assignment names; it was not used.

## Status against the assignment (updated 2026-12-22)

| Assignment item | Status | Where |
|---|---|---|
| Task 1: console tour (auth methods, access roles, kinds of secrets) | done by the user; three console screens kept (2026-12-22); the New dialogs with all types are not captured yet | `docs/evidence/console-*.png` |
| Task 2: `MySecret`, API Key, Access Role Read+List, CLI fetch | done | journal "Earlier tasks" |
| Task 3: Gateway in Docker (`:8000/console`) | done, login verified | `docker/`, journal B3 |
| Task 4: Postgres, Target, Dynamic Secret, fetch by script | done (2026-12-20): Target and Dynamic Secret created with the builder key, reader fetched it by script, temporary user proved in the DB and expired after the TTL. `fetch_secret.py` runs locally only; CI runs the equivalent pytest check `test_ds_fetch` (`checks/test_ds_fetch.py`) fetches the Dynamic Secret through the Gateway with the CLI (only key names are checked). An extra SDK step (B11) is optional and not done | journal "B5a final", `docs/evidence/dynamic-secret-run.md` |
| Task 5 gap: console under test | decision, not forgotten (2026-12-22): the assignment text names the SaaS console; the tests run on the Gateway console. Not tested: the SaaS console. Missing test: update-secret (value update) | `playwright-ts/tests/` |
| Task 5: Playwright login test, step pictures, container run | done (2 passed) | `playwright-ts/`, `docs/test-catalog.md` |
| Task 5: create a static secret, assert, second check (CLI), cleanup | done (B8, PR #6 merged, CI run 50808709201 green per the status page) | `docs/test-catalog.md` |
| Task 5 bonus: headed/headless, trace on failure, parameterized name/path | done and merged (B9, PR #19): `npm test` headless, `npm run test:headed` headed; trace stays OFF for real-login projects on purpose (session data found in a test trace); trace is shown by the intentional failure `npm run test:fail-demo`; the folder is a parameter (`AKEYLESS_TEST_FOLDER`) and the secret name is the prefix `AKEYLESS_TEST_PREFIX` plus a timestamp, unique per run (`tests/fixtures.ts`). `test:headed` and `test:fail-demo` are local only (CI runs headless and has no intentional failure) | `playwright-ts/README.md`, journal B9 |
| Task 5 extra: REST API test | done and merged (B29, PR #22): project `api`, test API-1 (reader key: `/auth`, `/describe-item` of the lab secret, a fake token gives 401, a missing item gives 404; read only, no admin), and a third check in E2E-1 (after the UI and CLI checks the item is read through the API) | `playwright-ts/tests/api/api-secret.spec.ts`, `playwright-ts/utils/akeyless-api.ts`, `docs/test-catalog.md` |
| CI (GitHub Actions) | PR runs are green on GitHub (see "CI"); the per-run report on `gh-pages` (run 50757512328) is green; the Dynamic Secret is fetched in CI by the pytest check `test_ds_fetch` (the script `fetch_secret.py` is local only). Latest run checked: 51038358222 (22 environment checks + 46 Playwright results = 68, 0 skipped, 33 test cases in `docs/test-catalog.md`) | section "CI" |
| Regression-suite extension (CRUD, negative, missing permissions) | partly done: create, read and delete are covered (E2E-1 console + CLI + REST API, B19.7-1 CLI lifecycle, API-1 read); negative cases are covered (reader cannot create or delete: B8.4-1, B19.6-1, B19.6-2; wrong key refused). Missing: an update-secret test (B13, not started) and more negative cases | `docs/test-catalog.md` |

Dynamic Secret (2026-12-20): created and fetched. The blocker was the Gateway identity: creating a Dynamic Secret makes the Gateway read the Target with its OWN identity, and the Gateway was running with the reader key (read+list only). The Gateway now runs with the builder key (compose maps `AKEYLESS_BUILDER_ACCESS_ID` and `AKEYLESS_BUILDER_ACCESS_KEY` from `.env`). Details: `docs/evidence/dynamic-secret-run.md`.

### Gateway allowed-access (B5a, solved by changing the Gateway identity)

Two permission layers must both allow an action: the Gateway's own allowed-access list (errors: 401 `NotAllowedForThisGateway`) and the account role (errors: 403 "missing read permissions on target ...").

Change made, with explicit approval, using the reader token on the local Gateway (the builder cannot edit this list). First `gateway-create-allowed-access` with `--permissions dynamic_secret` (not enough, the 401 stayed), then the update to the final list:

    akeyless gateway-update-allowed-access --name lab-builder-allowed --access-id <lab-builder access id> --permissions defaults,general,dynamic_secret --gateway-url http://127.0.0.1:8000

- Final permissions: `defaults,general,dynamic_secret` (`is_valid` true, entry id 4258647). `admin` not used, `targets` not tried.
- Result: the 401 is gone. New error: `403 Forbidden ... missing read permissions on target ".../lab-postgres-target"`. Correction: an earlier note said the id in the 403 was the builder. It was the READER id, because the Gateway identity was the reader. No role was changed; the reader stays Read+List. Fix: the Gateway now runs with the builder key. The entry `lab-builder-allowed` is no longer present (`gateway-get-allowed-access` gives 404) and is no longer needed.
- Show one entry: `akeyless gateway-get-allowed-access --name lab-builder-allowed --gateway-url http://127.0.0.1:8000` (there is no list command).
- Undo: `akeyless gateway-delete-allowed-access --name lab-builder-allowed --gateway-url http://127.0.0.1:8000` (reader token).
- UI alternative (Manage Gateway in the Gateway console): not available to our keys.
- Sources: `docs/evidence/gateway-allowed-access-help.md` (local `--help`), https://docs.akeyless.io/docs/cli-reference-gateway, https://docs.akeyless.io/docs/gateway-access-permissions, https://docs.akeyless.io/docs/gateway-access-permissions-reference. The error name is not in the docs (TODO: verify).

## Evidence index (`docs/evidence/`)

| File | What it shows |
|---|---|
| `b7-step1-login-page.png` | Login page opened |
| `b7-step2-access-key-tab.png` | Access Key tab selected (fields masked) |
| `b7-step3-fields-masked.png` | Access ID and Access Key typed, both fields masked |
| `b7-step4-home.png` | Console home page after Sign in |
| `b7-playwright-report.png` | HTML report of the container run (2 passed) |
| `cli-help.md` | Text of `akeyless -h` and related help screens (CLI 1.158.0) |
| `api-keys-cli-check.md` | Table: what each API key may do, checked with the CLI |
| `api-keys-cli-check.raw.txt` | Redacted raw output behind that table |
| `gateway-allowed-access-help.md` | Local `--help` text of the four `gateway-*-allowed-access` commands (CLI 1.158.0) |
| `dynamic-secret-run.md` | The runs: 401, 403, then the final success (create, reader fetch, DB proof, expiry) |
| `console-static-secret-mysecret.png` | Items list and the static secret `MySecret`, General tab (value hidden) |
| `console-auth-method-lab-reader.png`, `console-auth-method-lab-builder.png` | Users & Auth Methods: both API Key auth methods (Access IDs masked) |
| `console-access-role-static-secret-lab-reader.png` | Reader role: Items, Read + List, recursive |
| `console-access-role-lab-builder.png` | Builder role ("Role lab builder role"): Items and Targets (Read, List, +3), Auth Methods and Access Roles (Read, List) |
| `console-dynamic-secret-general.png`, `console-dynamic-secret-permissions.png` | Dynamic Secret `lab-postgres-dynamic`: General tab (status Connected) and Permissions tab (statements, TTL 2 min, password length 20) |
| `cli-1-install-and-first-profile.png` to `cli-4-get-secret-value-run-masked.png` | CLI story in run order: install and first-run profile (Access ID masked), `akeyless -h`, `get-secret-value -h`, the fetch (returned value masked) |
| `allure-summary-old-grouping.png` | Job summary "allure / build report summary" of CI run 51045029249 in the earlier grouping (22 Environment passed, 46 UI passed, 0 failed, 0 skipped); no secret visible, the report URL is the public Allure site |
| `ci-run71-smoke-scope.png` | GitHub Actions page of CI run #71 (pull request, docs-only change, smoke scope): graph lint and scope, env and tests, allure build and publish; result table 22 Environment + 2 UI + 1 CLI = 25 passed, 0 skipped |
| `ci-docs-automerge-workflow-run.png` | GitHub Actions page of the "Docs auto-merge" workflow run #1 (pull request): jobs lint and merge, both green, 48 s |
| `tests/t-*.png` (39 pictures) | One or more real screenshots for each of the UI test cases (CLI, API and environment cards have no picture: the page shows the real command and result as text), taken from real runs (Allure step pictures, Playwright result screenshots); the key-typing login steps show masked fields only. The English page `docs/tests-explained.html` shows them as one card per test (open it in a browser; the pictures are loaded from this folder) |
| `allure-overview-pr18.png`, `allure-cli-describe-item.png` | Allure report of the CI run for PR 18 (overview) and one CLI test open (item ids covered) |
| `ci-actions-graph.png` | GitHub Actions run page: the job graph of the CI workflow (real screenshot) |
| `ci-demo-1-docs-only.png`, `ci-demo-2-code-smoke.png`, `ci-demo-3-tests-all.png` | GitHub run pages of the three demo runs of PR #31 (docs only: scope none, 42 s; a comment in `pages/LoginPage.ts`: smoke, 3 tests, 5 m 52 s; a touched test file: all, 68 tests). The PR was closed, not merged |
| `ci-pr30-code-smoke.png` | Run #71 of PR #30 (a workflow file change): smoke scope, 25 tests; the code-change example |
| `ci-docs-automerge-run.png` | The run of `docs-automerge.yml` on PR #30 (jobs lint and merge); a workflow-file PR is code, so it was not merged by it |
| `ci-pipeline-graph-real-run.png` | GitHub Actions job graph of CI run 51025372226 (push to main): lint and scope in parallel, then env and tests, build report, publish report |
| `docker-ps-gateway-postgres.png` | `docker ps` of the lab: Gateway and Postgres containers (container ids covered) |
| `allure-ui-gateways-page-restricted.png` | Allure, test B21-4.1 for the restricted (reader) user, taken before the test was renamed: the lab gateway is not shown as Healthy; the reader sees the row only as Inactive and the current test expects exactly that (gateway ids covered); the reason is a known issue and is not explained (KI-8) |
| `github-actions-secrets.png`, `github-actions-variables.png` | GitHub > Settings > Secrets and variables > Actions: the Secret names (5) and the Variable names with values (AKEYLESS_TEST_FOLDER, GATEWAY_TAG, POSTGRES_DB, POSTGRES_USER). GitHub never shows Secret values. The folder value is the candidate path shown elsewhere in these docs |
| `../ci-walkthrough-img/` (14 pictures) and `../ci-walkthrough.html` | Internal CI walkthrough page of run 50987976842: `ci-01`, `ci-08` to `ci-13` are real screenshots; `ci-02` to `ci-07` are rendered from the job log (yellow banner) because GitHub shows logs only to signed-in users |

No file in `docs/evidence/` contains a key or a secret value. Console screens were added on 2026-12-22 (rows above). Still not in the repo: the Auth Methods > New and Items > New dialogs that list every type (Task 1), Gateway login at `:8000/console`, the Targets page in the console, an HTML report of the B8 run. The original screenshot of the CLI fetch showed the secret value; only the masked copy is kept.

## CI (GitHub Actions)

One YAML per topic. `.github/workflows/ci.yml` is a short main on one runner (triggers, permissions, concurrency, and the calls); each topic lives in its own file. The runner (a GitHub-hosted Ubuntu VM) builds the whole lab itself: it does not use anything from a laptop. Nothing is tested against console.akeyless.io.

**Docs-only auto-merge:** `.github/workflows/docs-automerge.yml` merges a pull request by itself when `scripts/ci-scope.sh` says `none` (only documentation changed), the PR comes from this repository, is not a draft, is not a `demo` branch and has no label `no-automerge`; lint must be green first. Everything else (code, tests, workflows, mixed) needs a human. A push to main that only changes docs does not run CI. If the organization blocks the merge call: Settings > Actions > General > Workflow permissions > Read and write permissions.

**What runs, depending on what changed** (`scripts/ci-scope.sh`; any doubt means all):

| What changed | Scope | What runs | Proof (demo PR #31, closed, not merged) |
|---|---|---|---|
| Only documentation (`*.md`, and under `docs/`: html, png, jpg, svg, pdf, pptx, docx) | `none` | Only `scope` and `lint` (42 s, 0 tests). A docs-only PR is then merged automatically | [run 51053906049](https://github.com/noga4miz/Akeyless/actions/runs/51053906049), `docs/evidence/ci-demo-1-docs-only.png` |
| General code (`pages/`, `utils/`, config, scripts, workflows, `docker/`) | `smoke` | 4 tests (`SMOKE=1 --grep @smoke`: login for restricted and builder, CLI B19.1-1, E2E-1) plus the 2 gate tests (builder-setup, cli-canary) and the 22 Environment checks; the 5 m 52 s of the demo run below was measured when the smoke had only 3 tests | [run 51054127853](https://github.com/noga4miz/Akeyless/actions/runs/51054127853), `docs/evidence/ci-demo-2-code-smoke.png`; real example: PR #30 (a workflow file), run #71, 25 tests, 6 m 32 s, `docs/evidence/ci-pr30-code-smoke.png` |
| Tests, data, `package*.json`, push to `main`, manual run `all` | `all` | 46 Playwright + 22 pytest = 68 passed, 0 failed (run page: 7 m 50 s) | [run 51055532627](https://github.com/noga4miz/Akeyless/actions/runs/51055532627), `docs/evidence/ci-demo-3-tests-all.png` |

Correction: an earlier rule said "only `docker/` changed = login test". That rule is gone: a change in `docker/` is general code, so `smoke`.

Honest status: verified are the three scopes above and that the auto-merge guards (draft, `DEMO` branch name, label) stop the merge. NOT proven yet: the positive path, a real automatic merge of a docs-only PR; the first real docs PR will show it. `docs/evidence/ci-docs-automerge-run.png` is the run of `docs-automerge.yml` itself on PR #30 (a workflow file, so code); by design it was not merged by it.

**Job Summary table (run page):** one row per area, from `scripts/ci-summary.sh`: Environment, UI, CLI, E2E, API and Login setup, plus a Total row. Example, full run 51055532627: 22 + 26 + 12 + 5 + 1 + 2 = 68. The login setups are their own row, not part of UI.

| File | Role |
|---|---|
| `.github/workflows/ci.yml` | Short main: triggers, `permissions`, concurrency; calls the two actions below on one runner, a plain step "Fail when tests failed" (reads the output `failed`), and job `allure`. |
| `.github/workflows/lint.yml` | Job `lint`: gitleaks action + `scripts/ci-lint.sh`. |
| `.github/workflows/allure.yml` | ONE reusable workflow (replaces the two old Allure workflows), called once by job `allure` in `ci.yml` (condition: lab ready and scan clean; the five Secrets passed explicitly, no `secrets: inherit`). Jobs: `report` (build the report, PR comment; no secrets; `pull-requests` + `checks` write) and `publish` (`contents: write`, environment `allure-report`; the Secrets only in the scan step; a fork-PR check inside as a second guard). |
| `.github/actions/env` | Function 1, the environment: secrets guard, lab up, CLI install, lab down (down also uploads the lab logs on failure, input `job-status`). |
| `.github/actions/tests` | Function 2, the tests: pytest `checks/`, UI tests, then calls the helper `.github/actions/evidence`. It always ends green and exposes outputs, including `failed`. |
| `.github/actions/evidence` | Helper: stage raw Allure, secret scan, uploads; used by `env` (lab logs on down) and by `tests`. |
| `.github/actions/gitleaks` | The gitleaks scan used by `lint.yml`. |
| `scripts/ci-*.sh` | The logic the actions call (new: `ci-env-up.sh` = guard + `.env` + lab up; `ci-report-url.sh`, `ci-stage-allure.sh`, `ci-tests.sh`; `ci-lab-down.sh` changed). |

**When it runs**
- `pull_request` to `main`: the merge gate. Run from the PR branch before the merge.
- `push` to `main`: runs again after a merge.
- `workflow_dispatch`: the "Run workflow" button (works once `ci.yml` is on `main`).
- No schedule.

**Jobs**
1. `lint` (`lint.yml`, no secrets; starts at the same time as `scope`): the gitleaks action scans the git history for secrets (`.gitleaks.toml`); `scripts/ci-lint.sh` checks the YAML, the Compose file, the TypeScript types and the Python syntax.
1b. `scope` (`scripts/ci-scope.sh`, decides which tests run: none, smoke (4 tests (login for restricted and builder, CLI B19.1-1, E2E-1) plus the 2 gate tests E2E-1 needs (builder-setup, cli-canary)), or all).
2. `env and tests` (one runner, waits for `scope` only; `lint` runs in parallel on purpose, a known trade-off in `ci.yml`, so a red `lint` still makes the PR red):
   - Environment (action `.github/actions/env`, `scripts/ci-env-up.sh`): the secrets guard (on a pull request, missing Secrets make the job red; on a manual run or a push, a "SKIPPED (not passed)" notice and green), the `.env` file, Docker Compose up (Akeyless Gateway and Postgres, the same compose file as locally; the Gateway connects out to Akeyless SaaS with an API key), and the Akeyless CLI install.
   - Tests (action `.github/actions/tests`): pytest `checks/` (these environment checks run on the runner, not in a container) (`pytest -x`, `test_cli_installed` first; the three checks that called akeyless.io were deleted, see PIPE-DESIGN in the journal; such tests should also exist against Akeyless's own account/server, not done because they need a real profile and must not run in CI, so CI has no coverage of the SDK static fetch), the Playwright UI tests in a container against the local Gateway console (`:8000/console`, API key login), and the nested evidence: stage the raw Allure results, secret scan (`scripts/ci-secret-scan.sh`), uploads. A found Secret value makes the run red and nothing is uploaded or published. The action always ends green and returns outputs, including `failed`.
   - "Fail when tests failed" (plain step in `ci.yml`): turns the job red when the output `failed` says so, so `clean` stays available after failed tests and the report still gets built.
   - Environment down (`always()` once checkout succeeded; containers and volumes removed, the CI-written `.env` deleted). On failure it also uploads the lab logs (input `job-status`).
3. `allure` (no lab; waits for `lint` and `env and tests`; calls the reusable `allure.yml`, only when ready and `clean`):
   - Graph note: GitHub draws the `lint` line close to `env and tests`, but it really goes to `allure`. The YAML says `env-and-tests: needs: scope` only, and `allure: needs: [lint, env-and-tests]`. So `env and tests` does not wait for `lint`; only the report and its publishing do.
   - `report`: ONE Allure report with two stages ("1. Environment" and "2. UI") from `scripts/ci-allure.sh`, a pass/fail table on the run page, one row per area, Login setup separate (Job Summary, `scripts/ci-summary.sh`), and on a PR the official `allure-framework/allure-action` comment with the link.
   - `publish` (second job of `allure.yml`): scans the built report, then pushes it to the `gh-pages` branch as `runs/<run_id>/` (one report per run, the last 20 kept, an index page lists them). Skipped for fork PRs (read-only token). The site is public, so only the scanned report goes there.

**Secrets and Variables** (names only; values are set in GitHub > Settings, never in the repo)
- Secrets: `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (the UI tests), `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (the Gateway), `POSTGRES_PASSWORD`.
- Variables: `POSTGRES_DB` (`labdb`), `POSTGRES_USER` (`labadmin`), `GATEWAY_TAG` (`5.9.0`; `latest` is refused), and `AKEYLESS_TEST_FOLDER` (required, no default: the folder of ALL test objects, UI and CLI; the env variable of the same name; `ci.yml` passes `vars.AKEYLESS_TEST_FOLDER` to the input `akeyless-test-folder` of `.github/actions/env/action.yml`, and `playwright-ts/utils/test-folder.ts` reads it; object names live in `data/lab-objects.json`). Optional: `CLUSTER_NAME` (default `ci-lab`).
- Screenshots of both tabs, names only: `docs/evidence/github-actions-secrets.png`, `docs/evidence/github-actions-variables.png`.

**Where to see the results**
- The run page (Actions > the CI run) shows the Job Summary table. The "button" to the report is the `allure-report` environment link in the `publish report` job box: `https://<owner>.github.io/<repo>/runs/<run_id>/` (the owner comes from `github.repository_owner`).
- Artifacts at the bottom of the run page, kept 7 days: `ui-screenshots` (always), `allure-report`, `allure-results` (1 day, internal hand-off to the report job), and on failure only `playwright-report`, `playwright-traces`, `lab-logs`.
- One-time setting (needed for the link to open; the `gh-pages` branch exists since the first publish run): Settings > Pages > Source = "Deploy from a branch", branch `gh-pages`, folder `/ (root)`.

**Secret protection**
- Before every commit: `.pre-commit-config.yaml` runs gitleaks (pinned v8.30.1, needs Docker). After cloning, run once: `pip install pre-commit && pre-commit install` (the hook is not installed by git itself).
- In CI: the `lint` job runs the same gitleaks config over the whole history; the runtime artifact scan is a separate layer.
- Audit (B10.12, gitleaks v8.30.1): all refs history (25 commits) 0 leaks, tracked tree 0 leaks. No custom Akeyless rule (the key format is not documented).
- GitHub setting (the user): Settings > Security and quality > Advanced Security: enable Secret Protection and Push protection (free for public repos).

**Status (2026-12-22):** the work branches B9, B27, B28, B29 and DOC-1 are merged into `main` (PRs #19 to #24; PR #18 was closed without a merge) and there is no open PR. CI run 51038358222 (pull request run of B28, head `021d7e4`) is green: scope, lint, env and tests, build report, publish report; the log shows pytest 22 passed, Playwright 46 passed (44 tests + 2 login setups), no skipped line. The older run 50757512328 (B10.10) was the first with the per-run `gh-pages` report; the link opens only after the Pages switch above. The script `fetch_secret.py` is local only (not run in CI); the pytest check `test_ds_fetch`, which fetches a Dynamic Secret through the Gateway, does run in CI. Details and design notes: `playwright-ts/ci/README.md`.

## Local only (not run by CI)

Rule: what CI does not run is either not in the assignment PDF (then it is not presented as part of the solution) or it is asked for by the PDF (then it is kept, and labelled local only). The CI list is read from `.github/workflows/*.yml` and the scripts they call.

| What | Runs where | PDF section | In CI instead |
|---|---|---|---|
| `dynamic-secret/fetch_secret.py` | local only | task 4b (script or pipeline fetches the Dynamic Secret) | the pytest check `checks/test_ds_fetch.py` fetches a Dynamic Secret through the Gateway |
| `npm run test:headed` (headed browser) | local only | task 5, Bonus (headed and headless) | CI runs headless |
| `npm run test:fail-demo` (intentional failure with a `trace.zip`) | local only | task 5, Bonus (trace on failure) and "how failures would be diagnosed" | none; the project `diagnose-demo` exists only when `DIAGNOSE_DEMO=1` |
| Console tour and creating `MySecret`, the API Key and the Access Role by hand | manual in the console | tasks 1 and 2a-2c | none (the automated tests use these objects) |

Dynamic Secret fetches create a temporary database user that expires after the TTL; the checks and tests create no permanent items in Akeyless (the UI and CLI tests delete what they create).

## Secrets
Credentials go only in a git-ignored `.env` (templates: `.env.example` at the repo root and `docker/.env.example`, fake values) or in CI secrets. Never commit real keys. The tests, the script and the checks never print a key or a secret value.
