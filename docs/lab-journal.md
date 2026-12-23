# Lab journal

Numbering: the sections use our own task IDs (B0-B14). They map to the assignment tasks like this: task 1 = B1, task 2 = B2-B3, task 3 = B4 (git branch `akeyless/B3-gateway-docker`, named after the assignment number), task 4 = B5-B6 (+ B5a), task 5 = B7-B9, CI = B10-B11, extra tests = B13. Each task is its own git branch `akeyless/<ID>-<what-it-does>`; commits only after the user approves. The journal lives in `docs/` of this repo.

## 2026-12-20 - Task 3: Akeyless Gateway in Docker (branch `akeyless/B3-gateway-docker`)

**Status:** done. Files were prepared first; after the assignment clock started the gateway was started with the real API Key (see results below). Console login verified.

**What was done**
- Researched docker deploy on docs.akeyless.io (standalone Docker, advanced Docker configuration, gateway network connectivity, create dynamic secret to SQL DB).
- Created `docker/docker-compose.yml`, `docker/.env.example` (fake values), `docker/README.md`, and the root `.gitignore` (`.env`, `node_modules/`, `test-results/`, `playwright-report/`).

**Verified from the docs**
- Image `akeyless/gateway:latest`. The docs also show `akeyless/base:latest-akeyless` and the pages disagree; `gateway` was chosen.
- Minimal run: `docker run -d -p 8000:8000 -p 5696:5696 --name akeyless-gateway akeyless/gateway:latest`.
- API Key auth env vars: `GATEWAY_ACCESS_ID`, `GATEWAY_ACCESS_KEY`, `GATEWAY_ACCESS_TYPE=access_key`. Alternative `ADMIN_ACCESS_ID` / `ADMIN_PASSWORD` is not for production and has no MFA.
- Ports: 8000 console, 5696 KMIP; optional 8080, 8081, 8200, 18888.
- Outbound: TCP 443 to `*.akeyless.io`, TCP 5671 to `mq.akeyless.io`.
- Login: `http://<host>:8000/console` (the lab gateway does not appear in console.akeyless.io).

**Environment checks**
- Docker 29.1.3 works without sudo. Ports 8000, 8080, 8081, 5696, 5432, 3306 were free.
- `docker compose` plugin is NOT installed in WSL (fix: `sudo apt install docker-compose-v2`). So `compose config` was NOT run; only a YAML parse passed.

**Decisions**
- No data volume, because none is documented.
- Compose uses a named network `akeyless-lab-net`, so a future DB container can be reached by service name.

**Not verified (TODO: verify)**
- Version tag to pin instead of `latest`.
- Health endpoint for the standalone gateway.
- DB reachability from the gateway: shared Docker network + service name, or host IP (not `localhost`).

**Notes**
- There was no "tasks" folder in `/home/ubuntu/main`.


## 2026-12-20 - B3 Gateway in Docker: first run (branch `akeyless/B3-gateway-docker`)

**What was done**
- Installed Docker Compose v5.8.1 at user level in `~/.docker/cli-plugins` (no sudo). The sha256 was verified against the release checksum file.
- Put the credentials in the git-ignored repo-root `.env` (values are never printed or written in docs).
- Ran `cd docker && docker compose --env-file ../.env up -d`. Image `akeyless/gateway:latest` was pulled.

**Result (from logs and checks)**
- Container `akeyless-lab-gateway` is Up.
- Logs: gateway version 5.9.0, "New configuration successfully applied", config handler on port 8000, API proxy on 18888 (inside the container, not published). Cluster name: `defaultCluster`.
- `http://localhost:8000/console` returns HTTP 307 (a redirect), so the console answers.
- The log says the SDR engine is not supported in this account tier. Not relevant to the task.

**Still unverified (TODO: verify)**
- Version tag to pin instead of `latest`.
- Per-container health endpoint.
- How the gateway reaches the DB (task 4).

**Console login attempt (2026-12-20)**
- **Problem:** at `http://localhost:8000/console` the default "Email / Username" + "Password" form was filled with the API Key Access ID and Access Key. Result: "Authentication failed."
- **Why:** that form is for email + password users. An API Key is a different auth method.
- **Solution:** under "Or continue with" choose the **Access Key** tab and enter Access ID + Access Key there (values from the git-ignored `.env`). Decline the browser's "save password" offer so the key is not stored in the browser.
- **Status:** verified - login through the Access Key tab works. Documented in `docker/README.md`, section "Logging in to the Gateway console".

## 2026-12-20 - Task 4 (B5): Postgres, Target, Dynamic Secret (branch `akeyless/B5-postgres-dynamic-secret`)

**Status: IN PROGRESS.** The DB part is done and verified by running. The Akeyless part (Target, Dynamic Secret, fetch by script/CI) is not started.

**What was done (verified by running)**
- Added service `postgres` (container `akeyless-lab-postgres`, image `postgres:${POSTGRES_TAG:-16}`) to `docker/docker-compose.yml`, on network `akeyless-lab-net`. Tag 16 is our choice, not from the Akeyless docs.
- Named volume `akeyless-lab-postgres-data`; healthcheck `pg_isready`; port published only on `127.0.0.1:5432`.
- The container reached `healthy`. `psql` `select version()` returned PostgreSQL 16.16. The lab user is a superuser.
- The Gateway container (not restarted) resolves `postgres` to 172.18.0.3 with `getent`.
- `.env` got three new variables `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` (fake lab values, never written here). They are documented in `docker/.env.example`.

**Values for the Target (later):** host `postgres`, port `5432`, db/user/password from `.env`. Use the service name, not `localhost`.

**Researched from docs.akeyless.io (read in docs, NOT yet run)**
- `akeyless target create db --db-type postgres --host postgres --port 5432 --user-name .. --pwd .. --db-name ..`
- `akeyless dynamic-secret create postgresql --name .. --target-name .. --gateway-url http://<gw>:8000 --user-ttl .. --postgresql-statements ".." --postgresql-revoke-statement ".."`
- Fetch: `akeyless dynamic-secret get-value --name .. [--profile ..]`
- Auth: `akeyless configure --profile .. --access-id .. --access-key .. --access-type access_key`
- Corrections to the old draft: `get-dynamic-secret-value --gateway-url` is not the CLI form; `localhost` and `-p 5432` are not needed.
- Doc page: https://docs.akeyless.io/docs/create-dynamic-secret-to-sql-db.

**Still unverified (TODO: verify)**
- Real TCP from the Gateway to `postgres:5432`: the Gateway image has no `nc`, `curl` or `bash`, so only name resolution was checked.
- Gateway log "SDR engine not supported in this account tier": not found in the docs; unknown whether it affects Dynamic Secrets. Test at creation.
- TTL value format (for example `15m`).
- `target create db` vs `create-db-target`: check `--help`.
- Minimal DB grants (the lab uses a superuser).
- Supported Postgres versions.
- Exact output format of `get-value`.

**CLI `--help` check (2026-12-20, local only, no network)** - CLI version 1.158.0
- `akeyless target create db` has `-t, --db-type` (mysql/mssql/hanadb/postgres/...), `--host`, `--port`, `--user-name`, `--pwd`, `--db-name`. Confirms the researched command.
- `akeyless dynamic-secret create postgresql` has `-u, --gateway-url` (default `http://localhost:8000`, matches our Gateway), `--target-name`, `--user-ttl` (default `60m`), `--postgresql-statements`, `--postgresql-revoke-statement`.
- The default creation statement grants `CONNECT ON DATABASE postgres`. Our DB is `labdb`, so we must pass our own statements.
- `akeyless dynamic-secret get-value` has `--name`, `--target`, `--host`, `--profile`. It has NO `--gateway-url`.

**DB users map**: `docker/db/users-map.md`, seed in `docker/db/seed.sql` + `docker/db/seed.sh`. Two fixed users (`lab_reader`, `lab_writer`) were tried and checked from another container (select/insert/drop/wrong-password results matched), and were then removed (see "Change" below). Lesson: a login from inside the DB container ignores passwords (trust), so test from another container.

## 2026-12-20 - Task 4b (B6): fetch a secret with the Akeyless Python SDK (branch `akeyless/B5-postgres-dynamic-secret`, not committed)

**Status: PARTLY VERIFIED.** The static-secret path was run for real. The dynamic-secret path is written but NOT run, because no Dynamic Secret exists yet.

**Files**
- `dynamic-secret/fetch_secret.py` - the script.
- `dynamic-secret/requirements.txt` - pinned: `akeyless==5.0.47`, `python-dotenv==1.2.4`.
- `dynamic-secret/README.md` - how to run it.
- `dynamic-secret/.venv` - local virtual environment (git-ignored).
- `.env.example` (repo root, new) - fake placeholders for `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (a third placeholder for the item name was removed later: unused). The real values stay in the git-ignored `.env`.
- `.gitignore` - added `.venv/` and `__pycache__/`.

**Flow in the script**
1. `Auth` with access id + access key returns a token.
2. `describe_item` finds the item type (`--type auto|static|dynamic`; `auto` is the default).
3. Static item: `get_secret_value`. Dynamic item: `get_dynamic_secret_value`.
- The item name is a CLI argument (an env default was removed later: unused). Credentials come from the root `.env`.
- Safe output: values are never printed. A static secret prints `ok` and the key names; a dynamic secret prints the username and the password length only.

**Verified from the docs/SDK:** pip package `akeyless`; classes/methods `Auth`, `get_secret_value`, `get_dynamic_secret_value`, `describe_item`; default host `https://api.akeyless.io`.

**Real test today (redacted)**
- Static secret `/Candidate GitHub Access/login/noga4miz/MySecret`, read with the restricted API Key: OK. `item_type` = `STATIC_SECRET`, value length 6 (the value itself is not recorded).
- The role permissions were not changed.

**Still unverified (TODO: verify)**
- Field names in the dynamic-secret response (the code accepts `user`/`username` and `password`).
- The `item_type` string for dynamic secrets.
- The local Gateway URL: `http://localhost:8081` is only a guess.
- Whether the restricted key may read dynamic secrets. This is a user decision; the requirement was not to widen the permissions.

**Next step:** after the Target and the Dynamic Secret exist, run `fetch_secret.py <name> --type dynamic`.

## 2026-12-20 - Earlier tasks (written from the assignment presentation, which is not kept in git)

- **B0 - login and clock start:** done on 2026-12-20 (exact hour not recorded, not critical). Access ID/Key stored only in the git-ignored `.env`. TODO: verify the Access Role was viewed. (Correction 2026-12-20: `GITHUB_USERNAME` is NOT used. The `GITHUB_` prefix is reserved by GitHub; the GitHub username is not stored and CI uses the built-in `github.repository_owner`.)
- **B1 - console tour:** marked done by the user (screens captured). The deck has no tour slide yet. Needed screens: Auth Methods list, an Access Role with its Rules and associated auth methods, Items > New showing the secret types.
- **B2 - static secret:** `MySecret` under `/Candidate GitHub Access/login/noga4miz`, API Key auth method `Cli` (now named `lab-reader`; was `Cli`), Access Role with an Items rule (Read + List). Hurdle: 401 on the first fetch, caused by a role rule of type Auth Methods instead of Items; fixed with an Items rule and the full secret path.
- **B3 - CLI:** installed from the Akeyless site, profile configured with the API Key, `akeyless get-secret-value --name "<full path>/MySecret"` works. `akeyless -h` and `get-secret-value -h` outputs were captured as evidence.

**Hurdle (2026-12-20): 401 when creating the Target from the CLI**
- Command: `akeyless target create db --db-type postgres --host postgres ...` with the `default` CLI profile.
- Result: `401 UnauthorizedAccess` for the profile's access id (the same API Key the Gateway uses). Nothing was created.
- Cause (from B2): the Access Role of this API Key only has an Items rule with Read + List. It has no rule for Targets and no Create on Items.
- Fix options: add rules to the role in the console (Targets: Read/Create/Update/Delete/List; Items: Create/Update/Delete on the candidate path), or create the Target and Dynamic Secret in the console logged in as the user. Decision pending.

CLI help screens (full text) are saved in `docs/evidence/cli-help.md` as reference.

**Decision (2026-12-20): the API Key role stays least-privilege**
- Task 2 requires the API Key's Access Role to be Read + List only, so it must NOT be widened. Therefore the CLI profile `default` (this API Key) cannot create the Target or the Dynamic Secret.
- The Target and the Dynamic Secret are created by the user in a console (logged in as herself, not with the API Key). The API Key is only used to FETCH the dynamic secret by script, so the Dynamic Secret must live under the same folder the role covers: `/Candidate GitHub Access/login/noga4miz/`.
- TODO: verify that the existing Items rule (Read + List) is enough for `akeyless dynamic-secret get-value` with this API Key.

**Change (2026-12-20):** the fixed DB users `lab_reader` and `lab_writer` were removed (dropped from the DB; seed.sql keeps only the sample table). User testing is now an optional section in `docker/db/users-map.md`.

## 2026-12-20 - Automated checks for this branch (`checks/`)
- `pytest` checks: 14 passed, 1 skipped (Dynamic Secret fetch, not created yet). Run: `dynamic-secret/.venv/bin/python -m pytest checks -v`. (superseded by PIPE-DESIGN, 2026-12-22)
- Covers: `.env` ignored by git, no secret value in files to commit, compose config valid, both containers running, Gateway console answers, Gateway resolves `postgres`, DB healthy, only the admin DB user exists, right DB password accepted and wrong one refused, CLI lists items, SDK script fetches the static secret without printing it.
- Lesson: pytest prints parameter values in test names; use `ids=` so a password never shows in the output.
- The `pr-reviewer` agent now runs these checks and reports PASSED / FAILED / SKIPPED separately.

**Board (2026-12-20):** B5 and B6 closed (DB in compose, SDK script, `checks/`, PR #2). New open mandatory task **B5a**: create the Target and the Dynamic Secret in the console as the GitHub user, then one successful `fetch_secret.py <name> --type dynamic` and `checks/`.

## 2026-12-20 - B7: UI login test in a container (branch `akeyless/B7-ui-login-container`)

> HISTORICAL: the setup project, `auth/login.setup.ts`, `auth/paths.ts` and the saved login state described in the B7/B8 entries below were removed in B16 (see the 2026-12-21 B16 entry at the end of this journal).

**What was done**
- New Playwright project in `playwright-ts/`: one setup project that logs in to the Gateway console with the Access Key and one smoke test.
- `@playwright/test` is pinned to `1.66.1` (exact, no `^`) because the Docker image tag must match the library. The image `mcr.microsoft.com/playwright:v1.66.1-noble` was verified to exist with `docker manifest inspect`.

**Login page (inspected read-only with an aria snapshot, Gateway 5.9.0)**
- Tabs: Email / SAML / OIDC / Access Key / Certificate / Universal ID / Alias.
- The Access Key tab shows textboxes "Access ID" and "Access Key" and a button "Sign in".
- After login the URL is `/console/home` and the side nav has a link "Items".
- The page footer mentions reCAPTCHA; it did not block the API-key login.

**Design decisions**
- Locators by role and name, taken from the real page, all in `locators/locators.json`.
- A setup project with `dependencies` instead of a manual `npm run login` step.
- Explicit assertions (`toHaveURL` /console/home, "Items" link visible, "Sign in" hidden); no sleeps.

**Container**
- Compose service `playwright` under the profile `tests`, user `1000:1000` (no root-owned files; verified).
- `ipc: host` (verified at https://playwright.dev/docs/docker: "Using --ipc=host is recommended when using Chromium"); `init: true` added (same page recommends --init).
- Only `AKEYLESS_ACCESS_ID` and `AKEYLESS_ACCESS_KEY` are passed in.
- `BASE_URL=http://gateway:8000`, because `127.0.0.1` inside a container is the container itself.
- The service runs `npm ci` and then `npx playwright test`; the browsers come from the image.
- Run (from `docker/`): `docker compose --env-file ../.env --profile tests run --rm playwright`

**Results**
- Host, headless: 2 passed (setup 3.0s, smoke 1.3s).
- Container: 2 passed (3.1s, 1.4s).
- Secret scan: the access key was not found in `playwright-report/` or `test-results/`.
- `auth/state.json` is git-ignored (checked with `git check-ignore`).

**Hurdle:** a `state.json` saved in the container redirected to the login page on the host, because the saved session is bound to the origin (`gateway:8000` vs `127.0.0.1:8000`). Solution: every run logs in again; the state file is not shared between host and container.

**Decision**
- UI tests run on the Gateway console (API-key login, CI-ready). The assignment text says "SaaS console"; `BASE_URL` is a parameter, so it can be changed. TODO: verify whether console.akeyless.io accepts API-key login.
- CI plan (B10): start the Gateway inside the GitHub Actions job (with secrets) and run the same compose service.
- Evidence: clean container run (old report deleted first) -> 2 passed, exit code 0; HTML report screenshot: `docs/evidence/b7-playwright-report.png`. Report folder `playwright-ts/playwright-report/` is git-ignored; open it with `npm run report`.

## B8-basic: screenshots as test evidence (2026-12-20)

Branch: `akeyless/B7-ui-login-container`

- `playwright-ts/playwright.config.ts`: global `use` now has `screenshot: 'on'` and `video: 'off'` (implements the project rule "screenshot every test, no video").
- Why screenshots and not video: the user chose whichever takes less space. Each screenshot is about 81K.
- The "setup" project (`auth/login.setup.ts`) keeps trace, screenshot and video `'off'`, because it types the Access Key and a recording could capture it.
- Run: container (`docker compose --env-file ../.env --profile tests run --rm playwright`, from `docker/`): 2 passed, exit 0; `tsc` ok.
- Output: `test-results/<test-folder>/test-finished-1.png` and copies inside `playwright-report/data/*.png`. No automatic screenshot for the setup test.
- Setup evidence (branch `akeyless/B7-ui-login-container`): instead of automatic recording, `auth/login.setup.ts` takes 4 per-step pictures with `evidence()` from `utils/evidence.ts`: `docs/evidence/b7-step1-login-page.png`, `b7-step2-access-key-tab.png`, `b7-step3-fields-masked.png`, `b7-step4-home.png`. The Access ID and Access Key fields are masked in them. Automatic trace, screenshot and video stay off in the setup project.
- Sizes: `playwright-report` 604K, `test-results` 96K. Secret scan: the access key was not found in either folder.
- `docs/evidence/b7-playwright-report.png` was left unchanged.

## B8-evidence: step screenshots and test catalog (2026-12-20)

Branch: `akeyless/B7-ui-login-container`

- New helper `playwright-ts/utils/evidence.ts`: `evidence(page, testInfo, name, mask[])` takes a named screenshot with a mask and attaches it to the HTML report.
- `pages/LoginPage.ts`: `loginWithAccessKey` was split into `selectAccessKeyTab`, `fillCredentials`, `signIn`, so each step can have a screenshot. `secretFields()` returns the Access ID and Access Key textboxes.
- Setup test: 4 step screenshots (login page, Access Key tab, fields filled, home page after Sign in). Smoke test: 2 step screenshots plus the automatic end-of-test one.
- **Decision (masking):** both credential fields are masked in every login screenshot, whatever the input type. Trace stays OFF in the setup project (a trace would record the typed key). Video stays off: the user prefers the smallest evidence, screenshots.
- **Hurdle:** the first screenshot was blank, because the console is a single-page app and the page was captured before it rendered. Solution: `open()` now waits for the Access Key tab.
- Result: container, 2 passed, exit 0; `tsc --noEmit` ok on the host; secret scan of `playwright-report/` and `test-results/` clean.
- **Hurdle (2026-12-20, task B8-evidence, branch `akeyless/B7-ui-login-container`):** blank screenshot on an SPA right after goto -> wait for a visible element (nav Items link) before the screenshot. In the smoke test "saved session opens the console home page", step 1 took its picture right after `page.goto('/console/home')`, so it showed a blank grey page. Fix: `await expect(loc(page, 'nav.items')).toBeVisible();` before the screenshot (no sleeps). Same cause as the first login picture, already fixed in `LoginPage.open()`.
- Verified (fresh container run, `docker compose --env-file ../.env --profile tests run --rm playwright`): 2 passed (setup + smoke), exit 0; `tsc` clean. Both smoke pictures show the drawn Home page (sidebar Items, Gateways, Products Overview). Setup test: 4 pictures, both credential fields masked (solid magenta) in steps 2 and 3; secret grep clean.
- The test list with assertions and steps is in `docs/test-catalog.md`.

## B7/B8: review fixes (2026-12-20)

Branch: `akeyless/B7-ui-login-container`

- `STATE_FILE` now lives in `playwright-ts/auth/paths.ts` (single source, imported by `playwright.config.ts` and `auth/login.setup.ts`).
- A missing or empty `AKEYLESS_ACCESS_ID` or `AKEYLESS_ACCESS_KEY` now fails the setup with "AKEYLESS_ACCESS_ID is missing or empty (set it in .env or CI secrets)" (verified, exit 1).
- `docker/docker-compose.yml`, service `playwright`: the two vars use `${VAR:-}`, so compose does not need them at parse time (the setup test reports the problem instead). `ipc: host` kept and `init: true` added (see above).
- Image tag `v1.66.1-noble` equals `@playwright/test` 1.66.1 in `package.json` (the docs page examples show v1.66.0; matching the npm version is what matters).
- Open note for B10: a plain `docker compose up -d` still needs `GATEWAY_ACCESS_ID`, `GATEWAY_ACCESS_KEY`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` (their `:?` guards stay); CI must set them.
- Container run after the fixes: 2 passed, exit 0.
- New pytest check `test_playwright_container_matches_package_version` in `checks/test_lab.py`: the image tag equals the `@playwright/test` version, the `playwright` service is in profile `tests`, and the login files exist. Lab checks now: 15 passed, 1 skipped (the Dynamic Secret check, not ready yet). (superseded by PIPE-DESIGN, 2026-12-22)
- Open decision (user): a missing Access ID/Key now fails the setup instead of skipping it. (superseded by PIPE-DESIGN, 2026-12-22)

## B5a: test users file (2026-12-20)

Branch: `akeyless/B5a-users-dynamic-secret` (created from `akeyless/B7-ui-login-container`, B7 not merged to main yet)

- Added `data/akeyless-users.json`: two users, `restricted` (exists, read+list) and `builder` (to-create, proposed names `lab-builder` / `lab-builder-role`), their rules and a permission matrix with verified/expected marks. Env names only, no values.
- `.env.example` got `AKEYLESS_BUILDER_ACCESS_ID` and `AKEYLESS_BUILDER_ACCESS_KEY` (fake values).
- Status: file ready, user creation pending in the console (the user's step). Nothing was run against Akeyless; only the JSON syntax check ran on the host.
- Open TODO: verify items are listed in the file under `unknowns` (role console screens, association button labels, whether a candidate may create auth methods/roles, Gateway permission for the builder access id).

## B5a-rename: auth method `Cli` renamed to `lab-reader` (2026-12-20)

Branch: `akeyless/B5a-users-dynamic-secret`

- The user renamed the API Key auth method `Cli` to `lab-reader` in the console. Reason: the key now serves the CLI, the Python script, the Gateway login and the UI test, not only the CLI.
- Effect: login is by Access ID, which did not change, so `.env`, the Gateway, the script and the tests are unaffected.
- Whether the Access Role association survived the rename: TODO: verify (until the user confirms).
- The second key keeps the names `lab-builder` (auth method) and `lab-builder-role` (role); these are now confirmed choices, not proposals.
- Docs updated: `data/akeyless-users.json` (restricted.authMethodName, note, builder states), `README.md` (Test users). Older B2/B3 entries stay as written, with a "now named lab-reader" note.

## B5a-verify: CLI check of both API keys (2026-12-20)

Branch: `akeyless/B5a-users-dynamic-secret`

- Tool: Akeyless CLI 1.158.0 against the real system, keys from `.env` (never printed; secret values checked by length only). Evidence: `docs/evidence/api-keys-cli-check.md` (table) and `docs/evidence/api-keys-cli-check.raw.txt` (redacted raw output).
- Results: auth ok for `lab-reader` and `lab-builder` (role `lab-builder-role`). Read `MySecret` and list-items ok for both. Reader `client_permissions` = read, list; builder = read, list, update, delete, create.
- Reader create static secret: 401 `UnauthorizedAccess ... unauthorized access for access id ****`. Reader delete (non-existing name, nothing deleted): 401 `UnauthorizedAccess`.
- Builder cycle ok: create `PlaywrightPermCheck_<timestamp>`, read (length 12), update-secret-val (length 13), delete, then read gives 404 NotFound (gone).
- `target list`: both exit 0 with `targets` = null (no targets exist). Builder `next_page` is `e30=`, unexplained. `target create db` as reader was 401 earlier; as builder NOT tested yet.
- describe-permissions on `MySecret`: reader read, list; builder read, list, update, delete, create.
- Surprise: builder can also update and delete the existing `MySecret`, so its rule covers existing items in the folder. Whether the reader rule is `MySecret` only or the whole folder is still unproven.
- **Hurdle:** list-roles, auth-method list, get-role and describe-role-am-assoc return exit 0 but empty (null) for both keys. The role rules and the link of the renamed auth method could not be viewed (likely missing management permission, unverified). Only the console or an admin key shows them.
- **Hurdle:** the first attempt was blocked by the safety classifier because the script also tried to create a temporary Target. Solution: rerun without it (the builder target create stays untested).
- Docs updated: `data/akeyless-users.json` (matrix entries really run are now "verified"; TODO: verify kept for role rule scope, auth-method link, builder target create), Hebrew page `create-builder-key-2026-12-20.html`.

## B5a-run: Target created, Dynamic Secret failed (2026-12-20)

Branch: `akeyless/B5a-users-dynamic-secret`. Source: `docs/evidence/dynamic-secret-run.md` (the only record; nothing else was re-run for this entry).

> Superseded by the "B5a final: Dynamic Secret works" entry below.

- Run on the host with the Akeyless CLI as the builder key (values never printed). Postgres and the Gateway are containers on `akeyless-lab-net`.
- Step 1: Target `/Candidate GitHub Access/login/noga4miz/lab-postgres-target` (db-type postgres, host `postgres`, port 5432): created ("successfully created").
- Step 2: Dynamic Secret `/Candidate GitHub Access/login/noga4miz/lab-postgres-dynamic` (gateway-url `http://127.0.0.1:8000`, user-ttl 2m): FAILED, exit code 1: `NotAllowedForThisGateway ... AccessId **** isn't authorized to perform actions on this route` (HTTP 401).
- Cause: a guess, NOT verified: the Gateway only accepts access ids on its allowed/admin list, and the builder access id is not on it. Candidate fix to test (TODO: verify): add the access id to the Gateway allowed list, or create the Dynamic Secret in the console as the GitHub user.
- Not run: step 3 (fetch as reader) and step 4 (DB proof). Left in the account: the Target only.
- Effect on the board: B5a stays open, B6's dynamic path stays not run, the pytest check for the Dynamic Secret stays SKIPPED. (superseded by PIPE-DESIGN, 2026-12-22)

## Documentation review against the assignment PDF (2026-12-20)

Branch: `akeyless/B5a-users-dynamic-secret` (documents only, nothing run against Akeyless).

- Compared the PDF requirements with the repo. Results are in the root `README.md`, section "Status against the assignment".
- Done and documented: tasks 1 to 3, the Postgres + script part of task 4, the Playwright login test (task 5, B7) with step pictures, auth handling and its limits.
- Not done (described as not done): static-secret creation test with assertion, CLI second check and cleanup (B8); (B9 was done later, see its entry); CI (B10, B11); regression extension (B13); a successful Dynamic Secret and its fetch (B5a).
- Gaps found in the docs and fixed: the root `README.md` described only `docker/` and carried a stale "not yet run" line; it now lists every folder, how to run each part, auth and limits, and an evidence index. `docs/test-catalog.md` got a "Tests to add" section.
- Open decision for the user: the assignment says "SaaS console", the tests run on the Gateway console (journal B7, README).
- The assignment presentation (not kept in git; read as text): slides 3, 10, 11, 12 are placeholders marked MISSING SLIDE; slide 2 still says task 4 and 5 in progress; there is no slide yet for the second check and redaction, the regression extension, CI, or failure diagnosis with a trace. It was not edited (no pptx library on the host).

## B5a-gateway: allowed-access entry added, error persists (2026-12-20)

Branch: `akeyless/B5a-users-dynamic-secret`. Status: B5, B5a and B6 are NOT done (blocked). *Superseded by the "B5a final: Dynamic Secret works" entry below.* Sources: `docs/evidence/dynamic-secret-run.md`, `docs/evidence/gateway-allowed-access-help.md`.

- Verified state: Target `/Candidate GitHub Access/login/noga4miz/lab-postgres-target` was created with the builder key (`akeyless target create db --db-type postgres`). Dynamic Secret `/Candidate GitHub Access/login/noga4miz/lab-postgres-dynamic` was NOT created. Exact error, seen twice: HTTP 401 `NotAllowedForThisGateway` "Invalid client credentials - AccessId **** isn't authorized to perform actions on this route". The error names no permission.
- Two permission layers apply: the account RBAC role (`lab-builder-role`) and the Gateway's own allowed-access list (docs: both must allow). The error text above is not on any docs.akeyless.io page (TODO: verify - not found in docs.akeyless.io), so that it points to the second layer is a reading, not a proven fact.
- Change made (with explicit user approval), using the READER token against the local Gateway `http://127.0.0.1:8000`:

      akeyless gateway-create-allowed-access --name lab-builder-allowed --access-id <lab-builder access id> --permissions dynamic_secret --gateway-url http://127.0.0.1:8000

  Response (redacted): `is_valid` true, entry id 4258647, cluster 96637. Before: Dynamic Secret create gave the 401 above. After: the same 401 persisted, so `dynamic_secret` alone was not enough.
- Related commands (from https://docs.akeyless.io/docs/cli-reference-gateway): `gateway-get-allowed-access --name <name>` shows one entry (there is no list command; the reader got 404 for unknown names); undo: `akeyless gateway-delete-allowed-access --name lab-builder-allowed --gateway-url http://127.0.0.1:8000` (run with the reader token). Local `--help` text: `docs/evidence/gateway-allowed-access-help.md`.
- Permission names: CLI 1.158.0 `--help` lists defaults, classic_keys, automatic_migration, ldap_auth, kerberos_auth, dynamic_secret, k8s_auth, log_forwarding, zero_knowledge_encryption, rotated_secret, caching, event_forwarding, admin, kmip, general, sra_config, hsm, acme, scep, sdr, rotate_secret_value. There is no `targets` in this list, but the website permission reference (https://docs.akeyless.io/docs/gateway-access-permissions-reference, 21 keys, general/defaults pairing) lists `targets`. Using `targets` was not tested. Page https://docs.akeyless.io/docs/gateway-access-permissions describes `allowedAccessPermissions`.
- Next candidates (need a user decision, nothing run yet): add `general` (+ `defaults`, they are a pair) and maybe `targets`; or use the reader key for the Dynamic Secret.
- **Hurdle:** UI alternative (Manage Gateway in the Gateway console) was not available to our keys: the builder does not see the Gateway on the Gateways page; the reader sees it Healthy but Manage Gateway is disabled.
- **Hurdle:** the builder key cannot add itself to the allowed list, so the reader token ran the command.
- Not run: reader fetch of the dynamic secret, DB proof, `checks/test_lab.py`. Known mismatch for later: its dynamic check uses item name `pg-dynamic-ro`, the real path is `lab-postgres-dynamic`.
- Docs updated: root `README.md` (new section, status row, evidence index), `data/akeyless-users.json` (builder gatewayPermission, matrix), `dynamic-secret/README.md` (current status). Deck slides 11-12 untouched (no verified result yet).

## B5a-gateway-2: permissions widened, new 403 on the Target (2026-12-20)

Branch: `akeyless/B5a-users-dynamic-secret`. Status: B5, B5a and B6 are still OPEN. Source: `docs/evidence/dynamic-secret-run.md` (third-run section).

- Change made (with explicit user approval), reader token, local Gateway `http://127.0.0.1:8000`: `akeyless gateway-update-allowed-access --name lab-builder-allowed --access-id <lab-builder access id> --permissions defaults,general,dynamic_secret --gateway-url http://127.0.0.1:8000`. Check with `gateway-get-allowed-access`: `is_valid` true. `admin` was not used; `targets` was not tried.
- Result 1: the `401 NotAllowedForThisGateway` is gone. So `dynamic_secret` alone was not enough; the `general` + `defaults` pair was needed too.
- Result 2, new error (exit code 1): `403 Forbidden ... missing read permissions on target "/Candidate GitHub Access/login/noga4miz/lab-postgres-target" for access id <builder>`.
- **Lesson, two permission layers:** (1) the Gateway allowed-access list decides which access ids may use the Gateway routes (401 `NotAllowedForThisGateway`). (2) The account role (RBAC) decides what the id may do with items and Targets (403 "missing read permissions on target"). Passing layer 1 only moves the failure to layer 2.
- Cause of the 403 (from the message): the role of `lab-builder` has no read on the Target. Nothing was widened by us. Needed from the user in the console: add read on `/Candidate GitHub Access/login/noga4miz/*` (Targets) to the `lab-builder` role.
- Not run: Dynamic Secret create, reader fetch, DB proof, expiry. Account now: Target `lab-postgres-target` and allowed-access `lab-builder-allowed`; no Dynamic Secret. Undo: `akeyless gateway-delete-allowed-access --name lab-builder-allowed --gateway-url http://127.0.0.1:8000` (reader token).
- `checks/test_lab.py`: the dynamic item name changed from `pg-dynamic-ro` to `lab-postgres-dynamic`; the dynamic check still skips until the object exists. pytest: 15 passed, 1 skipped. (superseded by PIPE-DESIGN, 2026-12-22)
- Deck: new slide 8 (amber TODO: up-to-date screenshots of the API keys) and slide 14 (CLI commands used, flags only, verified or not verified). Slides 11-13 stay placeholders.
- Hebrew page: `cli-commands-he.html` (outside this repo).

### B5a-gateway-2 diagnosis: builder Target permission (read-only, 2026-12-20 ~19:45)

Read-only commands with the builder token (flags only, ids/tokens redacted): `auth --json`, `describe-permissions -t target|item -p <path>`, `target get -n`, `target get-details -n`, `target list`, `list-roles`, `get-role -n`. Nothing created, changed or retried.

- Fact: `describe-permissions -t target` on `/Candidate GitHub Access/login/noga4miz/lab-postgres-target` = read, list, update, delete, create (same without the leading slash). The same five capabilities come back for `-t item` on that path and on `.../noga4miz/MySecret`.
- Fact: `target get`, `target get-details` and `target list` all succeed (exit 0) for the builder and show `client_permissions` read, list, update, delete, create. So the builder CAN read the Target now.
- Fact: the folder `/Candidate GitHub Access/login/noga4miz` itself (no trailing slash) gives `deny`; with a trailing slash it gives all five. This matches a recursive `.../noga4miz/*` rule (children yes, the folder object itself no). `MySecret` as a bare name gives `deny` (only the full path matches).
- Fact: `list-roles` is empty and `get-role` gives 401 for the builder (no role-management right), so the rule cannot be read through the CLI.
- Conclusion (fact): the rule is saved as intended (path, recursive, Read/List/Create/Update/Delete). It is not the cause of the 403 in terms of what the builder holds in the API.
- Guess (not verified): the 403 text names the builder id, but the check may run on another path form or at another moment (for example a role change that had not propagated when the create ran, or the gateway sending the Target name in a form that does not match the rule). Only a new create attempt would show whether it still fails; it was NOT run (out of scope).
- Next: in the console open Audit log and search the session id of the 403 (shown in the error link) to see the exact path and rule evaluated; role `lab-builder-role` > rules > Targets rule: confirm path is exactly `/Candidate GitHub Access/login/noga4miz/*`, "recursive" on, Read ticked, and that there is no second Targets rule or a Deny rule; then, with user approval, retry the create once.
- Note: `target get-details` prints the Target's DB connection values (fake lab values). Not copied here; do not log its output.

### B5a-gateway-2 retry: 403 persists (2026-12-20 ~19:43 IST)

- Done: the Dynamic Secret create was retried with the builder token twice, once with the exact Target name from `target list` (leading slash) and once without the leading slash.
- Result (fact): both gave `403 Forbidden ... missing read permissions on target "/Candidate GitHub Access/login/noga4miz/lab-postgres-target" for access id "p-****"`. The error has no audit-log link and no session id. The Gateway accepts the builder (the 401 is gone).
- Unexplained: `describe-permissions` shows read/list/update/delete/create on the Target for the builder. TODO: verify. Guesses (not verified): propagation delay, or a different scope/path form evaluated server-side.
- Correct flag names for the create: `--postgresql-statements` and `--postgresql-revoke-statement` (`--creation-statements` gives "undefined option").
- Next steps for the user: in the console open the Audit log; open role `lab-builder-role` > rules > Targets rule (exact path `/Candidate GitHub Access/login/noga4miz/*`, recursive, Read ticked, no second or Deny rule). Alternative: create the Dynamic Secret in the console UI as the owner, then fetch it with the reader.
- Still not done: reader fetch, DB proof, pytest un-skip. B5, B5a and B6 stay open.

## B5a final: Dynamic Secret works (2026-12-20)

Branch: `akeyless/B5a-users-dynamic-secret` (no commit yet). Status: B5, B5a and B6 are DONE for what passed: create, reader fetch, DB proof with expiry, checks. Not done: CI fetch (B11), console screenshots. Source: `docs/evidence/dynamic-secret-run.md` (section FINAL).

- **Diagnosis (and a correction):** creating a Dynamic Secret makes the Gateway read the Target with its OWN identity. The Gateway 403 "missing read permissions on target ... for access id" named the lab-READER id, so the Gateway identity was the reader. An earlier journal note said it was the builder: that was wrong. Docs: https://docs.akeyless.io/docs/gateway-access-permissions ("both scopes must allow"; the primary Gateway identity needs its own RBAC policy incl. an Administrative rule scoped to Gateway management) and https://docs.akeyless.io/docs/targets (list on the Target lets a user create dynamic secrets). No role was changed; the reader stays Read+List.
- **Fix (user approved "replace the Gateway identity"):** in `docker/docker-compose.yml`, `GATEWAY_ACCESS_ID/KEY` now come from `AKEYLESS_BUILDER_ACCESS_ID/KEY` in `.env` (empty default, so `docker compose config` and CI stay safe). `docker/.env.example` and `docker/README.md` were updated. Playwright B7 keeps the reader key (`AKEYLESS_ACCESS_ID/KEY`).
- **Why:** the Gateway is a separate actor with its own login; the key it starts with decides what it may read.
- **Results (all run today):** the Gateway container was recreated alone (postgres untouched); its log shows the builder id and not the reader id (compared in a script: True); the console answers (307). The log line "SDR: Engine not supported in tier" is an unrelated engine, harmless. B7 UI test in the container: 2 passed.
- `gateway-get-allowed-access --name lab-builder-allowed` now returns 404 NotFound. The entry is no longer present after the identity change and is no longer needed; nothing more is claimed.
- **Create (builder token):** `akeyless dynamic-secret create postgresql` with `--user-ttl 2m`, `--postgresql-statements`, `--postgresql-revoke-statement`: "successfully created", exit 0. `target get-details` was never used (it prints connection values).
- **Reader fetch:** `dynamic-secret/fetch_secret.py --type dynamic`: OK, keys `id, password, ttl_in_minutes, user`, password length 16.
- **DB proof from another container** (postgres:16 psql on `akeyless-lab-net`, temp user `tmp_Candidate_GitH_...`): `SELECT count(*)` on `public.lab_items` = 3; `INSERT` = "permission denied for table lab_items". Admin check: the role exists before the wait (1), is gone after about 200 s (0); a login with the old credentials gives "password authentication failed".
- **Checks:** `checks/` pytest 16 passed. `test_only_the_admin_db_user_exists` now ignores `tmp_*` roles (they live only for the TTL and the dynamic fetch check creates one). It failed once (1 failed, 15 passed) because a temp user existed, then 16 passed after the fix.
- **Hurdles:** 401 `NotAllowedForThisGateway` (needed an allowed-access entry); then 403 read permission on the Target (cause: Gateway identity = reader); a wrong first diagnosis (builder vs reader); the checks failing once on a live temp user.
- Docs updated: this journal, `docs/evidence/dynamic-secret-run.md`, `data/akeyless-users.json`, root `README.md`, `dynamic-secret/README.md`, `checks/README.md`. Deck: slides 2, 11, 12, 13 and 14 (verified commands only). Hebrew pages: `all.html` (B5a), `akeyless-status.html`.
- Still TODO: up-to-date screenshots of the API keys and of the Target and Dynamic Secret in the console (slide 8 placeholder); Task 4 in CI (B11).

- Review note: `docs/evidence/api-keys-cli-check.raw.txt` was reviewed and contains no access IDs, tokens or secret values.

## 2026-12-20 - B10 planned requirement (definition only, no work done)
- B10 must produce Allure reports for both test kinds, the Playwright UI tests (`playwright-ts`, allure-playwright) and the pytest lab checks (`checks/`, allure-pytest), combined into ONE Allure report uploaded as a CI artifact. CORRECTION (same day): a later requirement said two reports, and the FINAL decision is ONE unified report again (see the last entry).
- Fallback only if Allure proves too complex: JUnit XML from both plus one GitHub job summary.
- CI order: bring up the environment (Postgres and Gateway, wait for healthy), run `checks/`, run the UI tests, merge into one report, upload.
- Secrets/Variables come from GitHub repo Secrets/Variables; `.env` never goes to git.
- Plugin names and flags are not verified (TODO: verify). The researcher agent must confirm them from the official docs before implementation.

## 2026-12-20 - B10 opened, subtasks defined, B10.1 done
- Branch `akeyless/B10-ci-cd` opened from main at `d7a1c86` (B5a closed, merged by PR #3).
- B10 split into six subtasks, tracked on the Hebrew status page: B10.1 docs housekeeping; B10.2 `scripts/ci-lint.sh` and `.github/workflows/ci.yml` skeleton with the lint job; B10.3 lab helper scripts (write `.env` on the runner, wait for Gateway console and Postgres, compose logs on failure); B10.4 main job (secrets guard, compose up, Playwright container, `checks/`, B11 fetch, compose down); B10.5 artifacts (7 days); B10.6 originally one combined Allure report, finally ONE unified report with two visible stages (see the last entry) (plugin names TODO: verify, fallback JUnit + job summary).
- B10.1 done (documentation only): CLAUDE.md CI line rewritten to the approved decisions; `playwright-ts/ci/README.md` created (points to the workflow, names of Secrets/Variables only); `GITHUB_USERNAME` correction note added above. No code, no run, no push.
- Not a subtask, needs the user: create GitHub Secrets/Variables, approve push, manual rehearsal run.

## 2026-12-20 - B10.2 done, B10.3 written (review running), intermediate two-report requirement (superseded)
- Branch `akeyless/B10-ci-cd`. No commit, no push.
- B10.2 done: `scripts/ci-lint.sh` (4 steps: YAML parse of workflows; `docker compose config` with dummy Postgres values; `npm run typecheck`, with `npm ci` only when `node_modules` is missing; `py_compile`) and `.github/workflows/ci.yml` (`workflow_dispatch` only, `permissions: contents: read`, concurrency, one lint job, no secrets).
- B10.2 checks: on the host `ci-lint.sh` printed LINT OK, exit 0 (re-run by pm). actionlint and shellcheck clean (run in containers). pr-reviewer: no blockers; its 2 SHOULD and 3 NIT items were fixed.
- Unverified: action tags checkout/setup-node/setup-python v7 were seen via `git ls-remote` on 2026-12-20, the first GitHub run still proves them; Compose v2 on the runner: TODO: verify.
- B10.3 written by the docker agent, review IN PROGRESS: `scripts/ci-lab-up.sh`, `ci-lab-down.sh`, `ci-lab-lib.sh` (shared helper). `up` keeps an existing `.env` or writes it from env vars (mode 600, missing names only), starts gateway and postgres, applies `docker/db/seed.sh` (the check `test_sample_table_has_rows` needs `lab_items`; a fresh CI volume is empty), waits up to `LAB_WAIT_SECONDS` (default 600) for postgres healthy and `/console` answering 200/301/302/307; on timeout it saves masked logs (values of names ending KEY/PASSWORD/SECRET become `***`) to `lab-logs/`. `down` saves masked logs and runs compose down; `-v` and deleting `.env` happen only when `CI=true`.
- B10.3 checks: shellcheck clean (container); `ci-lab-up.sh` with the real `.env` exit 0, `.env` unchanged, lab still up (gateway Up, postgres healthy). Not run: `ci-lab-down.sh`, the `CI=true` branch, first start from an empty volume (runner only). Gateway health endpoint: TODO: verify. `lab-logs/` goes into `.gitignore` in B10.4.
- SUPERSEDED by the final decision (see the last entry): an intermediate requirement said TWO separate Allure reports, each its own artifact, kept 7 days. (1) Environment report: pytest `checks/test_lab.py` (Gateway up, console answers, Postgres healthy, gateway resolves postgres, seed rows, dynamic secret fetch); the bring-up scripts are verified by these checks. (2) UI report: Playwright via allure-playwright.
- Researcher recommendation (official docs): npm package `allure` 3.34.1 (Node >=22.18; runner Node 22.23.5) with `npx allure generate <resultsDir> --output <dir> --name "..."`; `allure-playwright` 3.16.0 with reporter `['allure-playwright', { resultsDir: 'allure-results/ui' }]`; `allure-pytest==2.16.2` with `--alluredir allure-results/env`. TODO: verify: single-file HTML (documented only via `allure awesome --single-file` or `singleFile` in `allurerc.mjs`), whether Playwright screenshots attach automatically (only traces are documented), Java not needed (inferred). Fallback JUnit + job summary only if Allure proves too complex.

## 2026-12-20 - B10.3 closed, ONE unified Allure report (correction)
- Branch `akeyless/B10-ci-cd`. Commits are local only, one per subtask (decision of the user); B10.1, B10.2, B10.3 are committed by pm after this entry, hashes follow in the next update (commit: pending).
- B10.3 closed. pr-reviewer found no blockers; the docker agent fixed all findings: `ci-lab-down.sh` skips compose with an INFO message and exits 0 when `.env` is absent; log masking fails closed (the raw log is deleted, not saved, if awk fails), strips single and double quotes and masks the longest values first; `ci-lab-up.sh` saves logs and exits 1 when compose up fails; `curl --max-time 5`; the gateway wait is skipped when postgres failed.
- B10.3 checks: shellcheck clean on all 3 scripts (container); `ci-lab-up.sh` with the real `.env` exit 0; scratch tests (fake root) passed for down-without-`.env` and for masking. Not run: the awk-failure and compose-up-failure branches (code reading only) and the `CI=true` path of down (first GitHub run). Local lab unchanged (gateway up, postgres healthy).
- CORRECTION: the user's FINAL decision is ONE unified Allure report in which both stages are visible, not two reports. B10.6 is renamed accordingly. Plan: stage "1. Environment" = pytest `checks/` (allure-pytest==2.16.2, `--alluredir allure-results/env`, parentSuite set by an autouse fixture in `checks/conftest.py` via `allure.dynamic.parent_suite`); stage "2. UI" = Playwright (allure-playwright 3.16.0, `resultsDir` `playwright-ts/allure-results/ui`, parentSuite "2. UI" via the Playwright project name or an auto-fixture). The documented `globalLabels` option was not found in the 3.16.0 package code: TODO: verify.
- One command: `npx allure generate allure-results/env playwright-ts/allure-results/ui --config allurerc.mjs` (Allure 3, npm `allure` 3.34.1, awesome plugin with `singleFile: true`, groupBy parentSuite/suite/subSuite) gives one `index.html`; the researcher ran it in a scratch folder: about 1.4 MB. One CI artifact "allure-report", 7 days, `if: always()`. Screenshots inside the report: inferred from code, TODO: verify. Research page (Hebrew, outside the repo): `docs-he/b10-allure-unified-report-2026-12-20.html`.
- Next: B10.4 (main job).

## 2026-12-20 - B10.4 done (main job), commits B10.1-B10.4, open question on B11
- Branch `akeyless/B10-ci-cd`. Local commits, one per subtask, never pushed: `7dde5b8` B10.1 (ci/README), `32144c8` B10.2 (workflow + lint), `fab1173` B10.3 (lab scripts + docs for B10.1-B10.3 and the unified Allure decision), `8fcb871` B10.4 (main job). `CLAUDE.md` was NOT committed: it was never tracked and is agent tooling, not the deliverable; its CI line was updated locally only.
- B10.4 (ci-cd agent; pr-reviewer: 0 blockers, 3 SHOULD + NITs fixed): job `main` in `.github/workflows/ci.yml`, needs `lint`, timeout 45 min. Steps: checkout, guard (`scripts/ci-guard.sh`: missing secrets/vars give a `::notice::` "B10 main job SKIPPED (not passed)", `ready=false`, the job stays green), setup-python, Lab up (`scripts/ci-lab-up.sh`, id `up`), Stage Environment (`scripts/ci-checks.sh`: venv `dynamic-secret/.venv`, pytest `checks/` with 3 checks deselected because they call akeyless.io from the runner: `test_cli_can_list_my_items`, `test_sdk_script_fetches_static_secret_without_printing_it`, `test_dynamic_secret_fetch_returns_a_temporary_user`), Stage UI (Playwright compose container, `HOST_UID`/`HOST_GID` from `id`), Lab down (always). (superseded by PIPE-DESIGN, 2026-12-22)
- Secrets per step (least privilege): the builder key only in guard and Lab up; the UI step gets only `AKEYLESS_ACCESS_ID` and `AKEYLESS_ACCESS_KEY`. Both test stages run only if the guard is ready and Lab up succeeded. `CLUSTER_NAME` = `vars.CLUSTER_NAME` or `ci-lab` (re-registration behavior: TODO: verify). Deferred: pin actions to commit SHAs. `.gitignore` gained `lab-logs/`, `allure-results/`, `playwright-ts/allure-results/`, `allure-report/`.
- Checked on the host: ci-lint LINT OK, actionlint 0 (re-run by pm), shellcheck clean, guard simulation OK, `ci-checks.sh` 13 passed / 3 deselected, Playwright container 2 passed. Not proven until the first GitHub run: runner Docker/Compose, uid, venv creation, `.env` written from Secrets, action tags.
- B10.5 (artifacts) is in progress (ci-cd agent). B10.6 not started.
- OPEN QUESTION for the user: the B11 Dynamic Secret fetch (decision 7: a step in the main job) would call `api.akeyless.io` from the runner through the SDK (default URL), which conflicts with the rule "the runner does not access akeyless.io". The same applies to the 3 deselected checks. Options: (A) allow this one fetch from the runner as the explicit task-4 requirement; (B) point the SDK at the local gateway API (port and path: TODO: verify, researcher needed); (C) leave B11 out of CI. Recommendation: B, falling back to A if B cannot be verified. Not decided yet.

## 2026-12-20 - B10.5 and B10.6 done; all six B10 subtasks committed locally, waiting for the user
- Local commits (never pushed): `7dde5b8` B10.1, `32144c8` B10.2, `fab1173` B10.3, `8fcb871` B10.4, `19f59f1` B10.5, `6a4ae78` B10.6. Branch `akeyless/B10-ci-cd`.
- B10.5 (ci-cd; pr-reviewer: SHOULD items fixed): four `actions/upload-artifact@v7` steps, retention 7 days. Always: `ui-screenshots` (`playwright-ts/test-results/**/*.png` and `playwright-ts/playwright-report/data/*.png`, because the step screenshots from `evidence.ts` exist only in the report data folder; missing files give a warning). Only on failure: `playwright-report`, `playwright-traces`, `lab-logs` (the last one after "Lab down"; missing files are ignored). Checked on the host: ci-lint OK, actionlint 0 (re-run by pm), the globs matched 1 + 5 local files. Who can download artifacts of a public repo: TODO: verify.
- B10.6 (playwright-test-writer + ci-cd, research by the researcher): ONE unified Allure 3 single-file report, artifact `allure-report`, 7 days, on pass and on fail. Stage "1. Environment" = `checks/` through `allure-pytest==2.16.2` (autouse `parent_suite` in `checks/conftest.py`). Stage "2. UI" = Playwright through `allure-playwright` 3.16.0 via `playwright-ts/reporters/allure-safe.ts` plus an auto fixture `parentSuite` in `tests/fixtures.ts`. `allure` 3.34.1 and `allure-js-commons` 3.16.0 are pinned exactly. `playwright-ts/allurerc.mjs` (awesome plugin, singleFile, groupBy parentSuite/suite/subSuite); `scripts/ci-allure.sh` builds from the result folders that exist (runs `npm ci` if needed). Workflow: setup-node@v7 (Node 22), Build, Upload.
- Problem found by pr-reviewer BEFORE the commit (2 blockers): the typed Access ID/Key (the `Fill "<value>"` steps) and the Postgres password (a pytest parameter value) were written into the LOCAL Allure results. Those folders are git-ignored and were never committed or pushed. Fix: `detail: false` in the reporter (hides Playwright action steps and drops the trace attachment; traces stay only in the failure-only `playwright-traces` artifact), and the test now parametrizes `use_right_password` and reads the password inside. The leaked local outputs were deleted and regenerated.
- Check after the fix (pm scan of the rebuilt `index.html`, 2.97 MB, 101 base64 blobs decoded): 0 secret values; "1. Environment" 93 hits, "2. UI" 9, `Fill` 0. Re-review: no blocker, no should. Local runs: UI container 2 passed; `checks/` 13 passed / 3 deselected.
- Lesson: never parametrize tests with secrets (the value becomes part of the test name or parameters), and step titles can contain typed values, so a report must be scanned for secrets before it is trusted.
- Not proven: that the trace is dropped in a FAILING run (NIT); the Node version on the runner (TODO: verify).
- Waiting for the user (not a subtask): (1) create the GitHub Secrets `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY`, `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY`, `POSTGRES_PASSWORD` and the Variables `POSTGRES_DB`, `POSTGRES_USER`, `GATEWAY_TAG` (pinned; an item-name Variable listed here was removed later: unused) (optional `CLUSTER_NAME`, default `ci-lab`); (2) approve the push of the branch. `workflow_dispatch` needs the workflow on the default branch (verified in the GitHub docs), so a manual run needs a merge or PR to `main` first: her decision; (3) the first manual run will prove the action tags, Compose, uid, Node, `.env` from Secrets and the artifacts; (4) the open B11 question (options A/B/C, recommendation B) is still unanswered.

## 2026-12-21 - B10.7 to B10.11: PR trigger, three jobs, composite actions, Pages, README
- Branch `akeyless/B10-ci-cd`. PR runs on GitHub are green (runs 50748480750 and 50749831811). The latest PR run (50753424300) is green. The Pages publish has not run yet (it runs only after a merge to `main`). B10.10 run history is in the entry below.
- B10.7 `6be6c91`: CI also runs on `pull_request` to `main`. On a PR, missing Secrets or a fork PR make the job red; a manual run still skips green.
- B10.8 `da4c490`: CI split into three jobs: `lint`, `env and tests`, `report`.
- B10.9 `dd5a62b`: the env and tests job calls two local composite actions: `.github/actions/env` (steps up / checks / down) and `.github/actions/tests` (UI).
- B10.10 `ee585d7`: the Allure report is published to GitHub Pages from `main` only (job `publish report`); Job Summary table per stage; `scripts/ci-secret-scan.sh` gates every upload. Review findings fixed: the lab logs get their own scan, concurrency is per event (a push to `main` is never cancelled), the scan also covers base64-encoded values and zip content, and it fails closed.
- D1 (was B10.11): the root `README.md` now describes only files that are in git (removed: the presentation file, the presentation row in the status table, "pptx" slide references) and has a "CI" section (triggers, jobs, Secrets/Variables names, where to see results). `playwright-ts/ci/README.md` status line updated. Pages URL: TODO: verify after the first publish.
- B10.10 run history (verified with `gh`, 2026-12-21): run 50751581342 (`ee585d7`) was RED. The step "Secret scan (lab logs)" found the values of `AKEYLESS_ACCESS_ID` and `AKEYLESS_BUILDER_ACCESS_ID` in `lab-logs/lab-down.log`; the `lab-logs` upload was skipped, so nothing was uploaded. Root cause (fact): `save_logs` in `scripts/ci-lab-lib.sh` masked only names ending in `KEY`, `PASSWORD` or `SECRET`.
- Fix 1 `394873b`: also mask names ending in `ACCESS_ID`. Run 50752761445 was still RED: only the builder Access ID was found, in a form the plain-value masking did not cover. The exact form is not confirmed (guess: an encoded form in the Gateway log).
- Fix 2 `d02e5cf`: `save_logs` now masks the same values and forms as the scan: the 5 scanned env names plus secret-named `.env` values, each plain, base64, JSON-escaped and URL-encoded, longest first, fail closed. Run 50753424300 is GREEN: lint, env and tests (1m50s), report (17s); `publish report` skipped (a PR, as designed).
- Lesson: the secret scan is the safety net and it worked twice (nothing was uploaded in either red run). Masking and scan must use one list of values and encoded forms.
- Artifacts now also include `allure-results` (1 day, an internal hand-off from the test job to the `report` job, not for download).

## 2026-12-21 - B10.12, B10.13, B10.12b (per-run report on gh-pages), D1 docs cleanup
- Branch `akeyless/B10-ci-cd`. Numbering note: the user later renumbered these tasks (per-run Allure report = B10.10, secret protection = B10.12, README/docs cleanup = D1). The commit messages below keep the numbers used at the time.
- B10.12 `798e50c`: the Allure part moved into its own reusable workflow `.github/workflows/allure-report.yml`, called by the `allure report` job of `ci.yml` (only the five secrets are passed, for the scan step). The report job also adds the official `allure-framework/allure-action` PR comment and a Pages link on the run page.
- B10.13 `5261b23`: gitleaks before commit (`.pre-commit-config.yaml`, pinned v8.30.1, Docker) and as a step of the `lint` job (`scripts/ci-gitleaks.sh`), both with one shared `.gitleaks.toml`. The history scan was clean. CI run 50756134220 (green) is the one checked after this step.
- B10.12b `8e6acbc`: the report is no longer a GitHub Pages deployment. Each run publishes its own report to the `gh-pages` branch as `runs/<run_id>/`, the last 20 are kept, an index page lists them, and the environment `allure-report` (its url is the clickable button on the run page) points to the run's report. The built report is secret-scanned before the push. Result of the first run with this commit: pending (not verified).
- Superseded decisions (now removed from the docs): "two Allure reports" (one unified report), the variable `GITHUB_USERNAME` (the owner comes from `github.repository_owner`), the template `playwright-ts/ci/playwright.yml` (the workflow is `.github/workflows/ci.yml`), the `deploy-pages` / `github-pages` environment, and the name "main job" (jobs: `lint`, `env and tests`, `allure report`).
- D1 repo docs cleanup (akeyless-doc, outside B10): all tracked docs were checked against `git ls-files`. Removed the references to files that are not in git (the presentation file, the Hebrew research pages, `CLAUDE.md`) in the journal and `docs/evidence/cli-help.md`. The root `README.md` CI section and `playwright-ts/ci/README.md` now use the current job names and the per-run `gh-pages` report. Old journal entries are history and were not rewritten, except for those references.

## 2026-12-21 - B10.10 result, B10.12 secret audit, B10.14 one YAML per topic
- Branch `akeyless/B10-ci-cd`. Numbering as renumbered by the user: B10.10 = per-run Allure report (commit `8e6acbc`), B10.12 = secret protection, B10.14 = structure.
- B10.10 result (verified with `gh`): run 50757512328 is GREEN: lint, env and tests, allure report / build report, allure report / publish report (9s). The `gh-pages` branch was created by this run. Deployment environment `allure-report`, state success, environment_url `https://noga4miz.github.io/Akeyless/runs/50757512328/`: this is the button on the run page. The link works only after the user switches Settings > Pages > Source to "Deploy from a branch", `gh-pages`, `/ (root)` (the branch exists now, so it can be done now). Not verified: opening the link in a browser.
- B10.12 audit (pr-reviewer): gitleaks v8.30.1, all refs history (25 commits) 0 leaks, tracked tree 0 leaks. The pre-commit hook is NOT installed locally yet: once per clone run `pip install pre-commit && pre-commit install` (needs Docker). No custom Akeyless rule (the key format is not documented). User action in GitHub: Settings > Security and quality > Advanced Security: enable Secret Protection and Push protection (free for public repos).
- B10.14 `f6e9699` (one YAML per topic): `.github/workflows/ci.yml` is the orchestrator (triggers, permissions, concurrency, guard, calls); `lint.yml` (job `lint`: gitleaks action + `scripts/ci-lint.sh`); `allure-report.yml` (build report only, allure-action PR comment); `allure-publish.yml` (publish report: `contents: write`, environment `allure-report` url, the 5 secrets only for the scan step). Composite actions in `.github/actions/`: `env`, `tests`, `evidence` (step results: stage raw Allure, secret scan, uploads; step logs: lab-logs scan and upload), `gitleaks`. New scripts: `ci-report-url.sh`, `ci-stage-allure.sh`, `ci-tests.sh`. Run result: pending (not verified).
- Open TODO: verify on the first red run that the evidence uploads after a failed UI test (`job.status` inside a composite action).
- New agent rule (ci-cd): "One YAML per topic".

## 2026-12-21 - B10 closed, B14 redefined
- B10 DONE: PR #4 merged into `main` (merge commit `2d9f6dd`); B10.9 and B10.15 done. Final CI run 50800283486 fully green (lint, env and tests, allure build, publish); pr-reviewer: 0 leaks.
- CI failure 1, run 50763503231: the first-use wizard of the Akeyless CLI aborted `akeyless configure` on a clean runner. Fix `f5c96fd`: `AKEYLESS_CLI_NON_INTERACTIVE=true` in `scripts/install-akeyless-cli.sh`.
- CI failure 2, run 50799365678: the same wizard inside the `run()` helper of `checks/test_lab.py`. Fix `a02ffb2`: pass the variable to the CLI calls. Lesson: set the non-interactive variable everywhere the CLI is called on a clean machine.
- B14 is now "test that the Akeyless CLI is installed and works" (branch `akeyless/B14-cli-installed-check`, new file `checks/test_cli_installed.py`, Allure stage "1. Environment"). Status: in progress; local check passes; review and CI run pending. The old B14 (Dockerfile for the tests) is now B15 (approved, not started).

## 2026-12-21 - B8 UI login and session tests (3 tests)
- Branch `akeyless/B8-ui-static-secret`, worktree `/home/ubuntu/Akeyless-B8`, not committed yet.
- Scope: tests-ideas section 1 has 5 ideas; by user decision it was cut from 5 to 3: B8-1.1 (saved session opens home), B8-1.2 (wrong key shows "Authentication failed.", fake values), B8-1.5 (Sign Out). B8-1.3 (empty fields) and B8-1.4 (protected page without session) are planned only.
- Files: `tests/login.spec.ts`, `tests/logout.spec.ts`, `pages/ConsolePage.ts`, `utils/allure-meta.ts`, `utils/steps.ts`, UI map `playwright-ts/docs/ui-map.md`.
- Finding: Sign Out ends the token on the server (not only in the browser).
- Status: 3 tests written and reviewed (PASS). CI run pending (not verified). Merge needs the user's approval.

## 2026-12-21 - B16: test structure per user (branch `akeyless/B16-test-structure`, not committed)
- Projects: one project per user (`restricted`, `builder`, read from `playwright-ts/data/akeyless-users.json`), each running one E2E login+logout test with 4 `test.step` (covers B8-1.1 and B8-1.5). A `negative` project runs the wrong-key test B8-1.2 (fake values in `playwright-ts/data/invalid-credentials.json`).
- Expected result per user: `playwright-ts/data/expected-by-user.json`, read by `expectedResult()` in `utils/users.ts` (values pass / denied / skip). Today all are `pass`. (superseded by PIPE-DESIGN, 2026-12-22)
- Allure tree `2. UI > Login > Functional: user X / Negative` is set centrally in `describeTest`.
- Decision: no saved storageState and no setup projects, because Sign Out revokes the token on the server; every test does a fresh login. A setup is added back when the items tests need it.
- Docker: `docker/docker-compose.yml` gets `AKEYLESS_BUILDER_ACCESS_ID` / `AKEYLESS_BUILDER_ACCESS_KEY` and a read-only mount `../data:/data`.
- Deleted: `auth/login.setup.ts`, `auth/paths.ts`, `tests/logout.spec.ts`.
- Result: 3 tests pass in the container (about 8 s). CI run: pending.
- Planned, not written: B8-1.3, B8-1.4, navigation, items + static secret, gateway.

## 2026-12-21 - B16-ci-split: CI restructured into two functions and one Allure workflow
- Branch `akeyless/B16-ci-split` (worktree `/home/ubuntu/Akeyless-ci-split`), not committed. The old journal lines B10.12/B10.14 stay as history.
- Why: the user asked to treat CI as two functions (build the environment, run the tests) called by one main file, and to merge the two Allure workflows into one.
- Done: `ci.yml` is a short main on one runner calling two composite actions. `.github/actions/env` = guard, lab up, CLI install, lab down (down uploads lab logs on failure via input `job-status`). `.github/actions/tests` = pytest `checks/`, UI tests, nested evidence (stage raw Allure, secret scan, uploads); it always ends green and exposes outputs incl. new `failed`. A plain step "Fail when tests failed" in `ci.yml` turns the job red, so `clean` stays available after failed tests; Environment down is `always()` once checkout succeeded.
- Scripts: new `scripts/ci-env-up.sh` (guard + `.env` + lab up), changed `scripts/ci-lab-down.sh`.
- Allure: the two workflows are now ONE reusable `.github/workflows/allure.yml`: job `report` (no secrets; `pull-requests` + `checks` write) and job `publish` (`contents: write`, environment `allure-report`; the 5 secrets only in the scan step; fork-PR check inside). Called once by job `allure` in `ci.yml` (condition ready and clean; explicit 5 secrets, no `secrets: inherit`).
- Verified locally: actionlint 1.7.12 no findings; YAML parse of 3 workflows and 4 actions; `bash -n` on the CI scripts; `env -i` dry run of `ci-env-up.sh` (SKIPPED, exit 0; PR event: exit 1 with an error) and `ci-lab-down.sh` (exit 0, no docker).
- Not verified: any real GitHub run (result pending); `checks/test_lab.py` not run (needs the live lab); shellcheck not installed; `test_cli_installed` fails in the worktree only because `.tools/bin/akeyless` is not installed there.
- Open TODO: on the first red run verify that the job is red, that `allure` still runs when `clean` is true, and that the lab logs are uploaded.

## 2026-12-21 - B15, B24, B25 merged into main
- **B15** (PR #15, merge `76fa8b8`): `docker/Dockerfile.tests` = pinned Playwright image plus pinned Akeyless CLI; compose builds it and CI builds it. Last green run `50873822080`, after two red runs. The UI cleanup change `deleteByName` joined this PR.
- **B24** (PR #16, CI run `50879751194` green). User claim checked and confirmed: B8.1-1..4 only looked at the form (never filled it, never pressed Finish); B8.2/B8.3 did press it. The real final button is "Finish" (no Save, no wizard).
  - B8.1-1 is now 3 tests (Text, JSON, Key/value): fill fake data, press Finish, assert the item page and the list row plus folder, then delete. It absorbed the old B8.1-3 and B8.2-1. B8.1-2 stays look-only. B8.1-4 types Name/Location/Value, presses Cancel and asserts nothing was created.
  - Cleanup: `ItemsPage.deleteByName` (prefix guard, own secret only). The old prefix sweep let parallel workers delete each other's secrets (cause of the two red B15 runs).
  - Shared login: per user a `<user>-setup` project saves `auth/<user>.json` (git-ignored, in `.dockerignore`, token in localStorage); `<user>-pages` projects load it; `login.spec` runs last in a fresh context; the `loggedIn` fixture keeps its name and falls back to a masked typed login.
  - CORRECTION: the B16 decision "no saved login state" is superseded. Reason: the Sign Out problem is solved by the fresh context and the run order.
  - Times: 34 tests 1m27s before, about 2m07s-2m27s after (4 real creates, about 17-20 s each). Login took only about 3 s, so the saving from the shared login is small. Host: 29 passed, 5 skipped; 0 `PlaywrightSecret_` leftovers.
- **B25** (PR #17, CI run `50881457834` green, scope=all, `[e2e] E2E-1` passed). `tests/e2e.spec.ts`, project `e2e`, builder only, Allure stage "4. E2E". It follows PDF task 5: create a Static Secret in the UI, assert it in the UI, verify the value with the CLI (masked), delete, prove it is gone (CLI exit code non-zero; wording TODO: verify; UI `expectNoItems`). B8.3-1 was removed as redundant (moved into E2E-1); the "(E2E)" label in `login.spec` was renamed "(login flow)". New helpers: `expectCliSecretValue`, `expectCliSecretGone`, `TEST_FOLDER_SHOWN`. Host and container: 40 passed, 4 skipped.
- Decision (user): create for real, but always delete (the earlier "do not create" was retracted).
- PDF task 5 coverage: 5a login = `auth.setup`/`login.spec`; 5b create = B8.1-1 + E2E-1; 5c UI check = B8.1-1/E2E-1, CLI second check = E2E-1; 5d cleanup = `deleteByName` + E2E proves gone. Task 2 (API key + Access Role creation) is not automated (optional).
- Open: B8.1-1 and E2E-1 both create a secret and check the list row (overlap, to decide); the "4. E2E" label in the Allure UI is not visually confirmed; local branches B24/B25 can be deleted.

## 2026-12-22 - B27 notes: Access Role rules screen (branch `akeyless/B27-task2-api-key-access-role`)
- Verified from the user's screenshots of console.akeyless.io (not re-run by an agent). Path: Access Roles > Candidate GitHub Access > login > user folder > "Role lab builder role" (title "Edit Role").
- Tabs: General, Rules, Administrative Rules, Event Rules, Item Stat. The Rules tab lists Access Path, Type, Permissions, Apply Recursive, Actions; existing rows: Items and Targets.
- The "Add" button opens a panel: Type options Items, Access Roles, Auth Methods, Targets (Secure Remote Access and Agentic Runtime Authority are disabled), a path field, permissions, Cancel/Add.
- Role and auth-method rules are NOT in the Administrative Rules tab (it holds Audit Log, Analytics, Gateways, Secure Remote Access, Reverse RBAC, Unlock Secrets, Approve Access Request, Usage Reports).
- B27 blocker explained: builder/restricted keys saw no Users/Roles menu because the lab builder role had no Auth Methods / Access Roles rules.
- Decision (user): edit the existing role, no new role. She adds Read + List rules for Auth Methods and Access Roles by hand in the UI.
- TODO: verify: permission checkbox labels, path field label, and whether the Auth Methods / Access Roles screens appear after the change.
- Status: B27 is not approved and not finished; the E2E-3 draft is not approved.

## 2026-12-22 - DOC-SHOTS: console and CLI screenshots, deck, gap check (branch `akeyless/B27-task2-api-key-access-role`, docs only, not committed)
- Added 11 screenshots from the user to `docs/evidence/` (index in `README.md`): 7 console screens (MySecret, both auth methods, both access roles, the Dynamic Secret General and Permissions tabs) and 4 CLI screens, renamed `cli-1` to `cli-4` in RUN order (the user's files were in reverse order): install and first-run profile, `akeyless -h`, `akeyless get-secret-value -h`, the fetch.
- Masking (fact): the fetch screenshot printed the value of `MySecret` (6 characters, same length as in `api-keys-cli-check.md`); the value line was blanked in the kept copy. The install screenshot had the Access ID typed in: masked (the Access Key was already stars). Access IDs in the two auth-method lists were masked too. The originals are not in the repo.
- Deck `docs/Akeyless-Assignment.pptx` (24 slides now): slide 3 (Task 1, replaced the placeholder), 6 (MySecret General tab), 9 (two API keys), 10 (two roles, replaced the API key placeholder), 12-14 (CLI 1/3 to 3/3), 18-19 (Dynamic Secret in the console). Verified by reloading the file with python-pptx and a geometry check (no shape outside the slide, text fits by estimate); a visual render was not possible here (no LibreOffice on the host), so open it once in PowerPoint or Google Slides.
- Additional identity for the automation (fact from the console screenshots and repo files): auth method `lab-builder` (API Key, expires Dec 31, 2026, description `lab-builder-role`) with the access role shown as "Role lab builder role" (the repo calls it `lab-builder-role`: the exact stored name is TODO: verify). Rules in the screenshot, all recursive under the candidate folder: Items (Read, List, +3), Targets (Read, List, +3), Auth Methods (Read, List), Access Roles (Read, List). The reader role has one rule: Items, Read + List.
- It is a builder role, not admin. Where it is used (from the repo): the Gateway container logs in with the builder key (`docker/docker-compose.yml`, CI secrets `AKEYLESS_BUILDER_ACCESS_ID/KEY`), it created the Target and the Dynamic Secret from the CLI (B5a), and it is the user (`builder`, via `data/akeyless-users.json`) of the Playwright tests that must create or delete secrets (`tests/e2e.spec.ts`, `items-create.spec.ts`, the CLI lifecycle spec). That is why the automation got a second, wider key: the reader cannot create or delete. No new GitHub Secret was added by this work (`.github/` has no change; the two builder Secrets existed since B5a/B10). The Auth Methods and Access Roles rules were added by hand in the console for B27 (see the notes above).
- Dynamic Secret screenshots (facts and limits): the item shows status Connected, creation statement `CREATE USER "{{name}}" WITH PASSWORD '{{password}}'; GRANT CONNECT ON DATABASE labdb TO "{{name}}"; ...` (cut off by the field), revocation statement `REASSIGN OWNED BY ... DROP OWNED BY ... pg_terminate_backend ...`, password length 20, user TTL 2 minutes, Gateway field N/A. Source of the SQL text: the repo never saved the exact statements that were passed to `dynamic-secret create` (only the flag names and `--user-ttl 2m`). The shape equals the CLI default text in `docs/evidence/cli-help.md` with `postgres` replaced by `labdb`, which is what the journal says to do. Whether the text was typed or pasted by a person or an agent: TODO: verify (not reported). What exactly the Connected badge checks: TODO: verify.
- Gap check against PDF sections 1-4 (the README status table has the same state):
  - Task 1: three screens kept; MISSING: Auth Methods > New and Items > New dialogs with all types (only the user can capture them).
  - Task 2: a-d all documented with screens; the deck slide 7 still says the auth method is named `Cli` (renamed to `lab-reader` on 2026-12-20; the screenshot on that slide is the old one): to re-take.
  - Task 3: journal and compose documented; MISSING screens: Gateway login at `:8000/console` and `docker ps` (IDs hidden), only the user can capture them.
  - Task 4: a and b documented, evidence file and console screens added; MISSING: the Targets page screen, CI fetch (B11, not required because a script is allowed), 4c (AWS IAM) is optional and not applicable on a laptop (should be stated in the talk).
  - Journal for tasks 3-5: present, dated, with commands and versions.

## 2026-12-22 - PIPE-DESIGN: gates instead of skips (branch `akeyless/B27-task2-api-key-access-role`, not committed, not run in CI)
- CORRECTION (user decision, principle: no patches, design the flow first): the skip logic (`requireCli`, `cliReady`, `cliCredentials`, the `skip` result and skip records in `data/expected-by-user.json`) and the pytest `--deselect` of 3 checks are superseded. Reason: a green test that is skipped is not a pass, and the CI also runs a local Gateway, so there is no reason to skip. Earlier entries that mention them carry a "superseded" note.
- Gates, one canary per side: UI canary = project `builder-setup`; CLI canary = new project `cli-canary` (`tests/cli-canary.spec.ts`, runs `akeyless auth --json --jq-expression keys` with profile `builder`, expects exit 0 and `[expiration token]`). `e2e`, `restricted-identity` and `builder-identity` depend on `E2E_GATE = ['builder-setup', 'cli-canary']`.
- Preflight: `assertCliInstalled(['reader','builder'])` in `globalSetup` fails loudly, never skips. pytest side: `scripts/ci-checks.sh` runs `pytest checks -x`, `test_cli_installed` first by name.
- Removed: `requireCli`, `cliReady`, `cliCredentials` (callers use `credentialsOf`). Per-user scope is now a data-driven `pagesScope` map in `playwright.config.ts` (the restricted user uses `grepInvert` B8.1-1; a comment warns about renaming). No test was deleted for this.
- Deleted 3 checks that called akeyless.io and never ran in CI: `test_cli_can_list_my_items`, `test_sdk_script_fetches_static_secret_without_printing_it`, `test_dynamic_secret_fetch_returns_a_temporary_user`. Such tests should also exist against Akeyless's own account/server; not done because they need a real profile and must not run in CI. CI therefore has no coverage of the SDK static fetch.
- New check `checks/test_ds_fetch.py`: Dynamic Secret get-value through the LOCAL Gateway works with no gateway-url flag (verified). Setting `AKEYLESS_GATEWAY_URL=http://127.0.0.1:8000` fails (exit 1, "unexpected end of JSON input"; cause TODO: verify). Output is a Go list of keys, only key names are asserted; each fetch creates a temporary DB user. (A Variable for the DS name was wired in then; removed later: unused.) The Variables list in `CLAUDE.md` was not edited.
- Results (host and container): full suite 45 passed, 0 skipped; `--project=e2e` 3 passed (pulls both canaries); single test 3 passed; `--no-deps` 1 passed; CLI hidden: preflight FAILED, not skipped (both); `tsc` clean; `pytest checks` 21 passed, 0 skipped; CLI hidden: `test_cli_installed` FAILED.
- Not run: `scripts/ci-checks.sh` with the allure flags, any CI run, actionlint (not installed). CI steps use `continue-on-error`, so the order there is sequential, not a hard gate in YAML (Playwright dependencies do gate). The `login` scope with gates is not verified in CI.
- (The Variable for the DS name was never needed; removed, unused.) Commit approval and a CI run were pending.
- Deck: `docs/Akeyless-Assignment.pptx` NOT edited (unsafe without a visual check). Slide text to add (CI slide / hurdles slide): "Gates, not skips: one canary per side (UI login, CLI auth) must pass before the E2E runs; a missing CLI fails the run loudly. Three tests that need a real Akeyless profile were removed from CI; they should also exist against Akeyless's own account/server, not done because they need a real profile and must not run in CI. Lesson: design the flow first, do not patch." Evidence: this entry.

## 2026-12-22 - CI-WALK: internal CI walkthrough pages, test inventory, deck slide (branch `akeyless/B27-task2-api-key-access-role`, docs only, not committed)
- Done: two internal pages with the same content and order, not linked from the deck: `docs/ci-walkthrough.html` (English) and, outside the repo, `docs-he/ci-walkthrough-he.html` (Hebrew). Images are relative (`docs/ci-walkthrough-img/`, copy in `docs-he/ci-walkthrough-img/`); checked by opening both files with the Playwright Chromium (`file://`): 0 broken images. Sections: overview and job graph, the 7 job steps (lint, scope, env up, tests, env down, allure build, allure publish) with bullets and a picture, how scope picks the tests, test inventory, the 4 skipped tests, safety, the B21-4.1 note, Allure group screenshots.
- Source of every number: run 50987976842 (PR #18, committed version of the pipeline; 64 results: 60 passed, 4 skipped). Pictures `ci-02` to `ci-07` are rendered from the job log (a yellow banner says so) because GitHub shows logs only to signed-in users; `ci-01` and `ci-08` to `ci-12` are real screenshots. All 13 pictures were viewed once; no key, Access ID or email is visible (the log shows `***`).
- Counts: Environment 22 (20 pytest + 2 login setups), UI 30 (26 passed, 4 skipped), CLI 11, E2E 1. By user: reader 22 (UI 13, CLI 9), builder 16 (UI 13, CLI 2, E2E 1), no user 26.
- The 4 skips (exact cause from the committed code): `expectedResult()` in `utils/users.ts` calls `test.skip()` for entries with `"skip"` in `data/expected-by-user.json`: B8.1-1 (3 formats) for the restricted user and B8.4-1 for the builder. By design. The uncommitted B27 working tree replaced skips by a per-user project map, so these 4 will disappear (not yet run in CI).
- B21-4.1 note: the title says "Healthy" for both users, but for the restricted (reader) user the test passes by asserting that Healthy is NOT shown (expected `denied`; the reader key sees the lab gateway as Inactive; cause unverified, TODO: verify). Proposed fix: a user-dependent title. NOT applied, the user decides. Real Allure screenshot kept as `docs/evidence/allure-ui-gateways-page-restricted.png` (gateway ids covered), only in the evidence and on the internal pages, not in the deck. (superseded by the B27 follow-up entry below: the test was renamed and the reader assertion is now exact)
- Deck (`docs/Akeyless-Assignment.pptx`, now 28 slides): new slide 27 "Tests overview" (table per area, users, the 4 skips, the Gateways note); slide 24 wording now says what lint, scope and env and tests do; slide 20 "Same step in CI (TODO)" replaced by "Not in the latest green run (the check is skipped there); planned next" (verified: the committed `scripts/ci-checks.sh` deselects the Dynamic Secret fetch check). Rendered with LibreOffice and viewed (2 rounds: table row height, column width).
- Triggers: `ci.yml` has `workflow_dispatch`, `pull_request` to main and `push` to main (read from the file). The sentence "manual `workflow_dispatch` only" in CLAUDE.md is outdated; CLAUDE.md was not edited.
- Not consistent: `docs/test-catalog.md` (last update 2026-12-20) lists only login, E2E-1 and planned items; it is not the current inventory. This page and the pages above are. TODO: refresh or retire the catalog.
- Lesson: when a log-based picture is used, say so on the picture and on the page; run the page through a headless browser (`file://`) and view it once, because RTL pages with English phrases need `<bdi>` around the quoted English parts.

## 2026-12-22 - B27 variable consolidation (written on branch `akeyless/B27-task2-api-key-access-role`; these changes travel in B28, see the correction below)
- CORRECTION: `AKEYLESS_ITEM_NAME` and `AKEYLESS_DS_NAME` are removed everywhere (the user deleted both GitHub Variables). The optional default in `playwright-ts/data/static-secret-create.json` (B19.9a) is superseded. Earlier entries that mention these variables are history.
- `AKEYLESS_TEST_FOLDER` is the only path variable. It is REQUIRED and has no default in git. Object names live in the new `data/lab-objects.json` (staticSecret `MySecret`, dynamicSecret `lab-postgres-dynamic`); the full path is built as folder + name. The file is untracked and must be added at commit.
- Code: `lab_path()` in `checks/cli_helper.py`; `default_item()` in `dynamic-secret/fetch_secret.py`; `STATIC_SECRET_PATH` and `DYNAMIC_SECRET_PATH` exported from `playwright-ts/utils/test-folder.ts` (no consumer yet). `globalSetup` `assertTestFolder` fails with a clear message when the folder is unset.
- CI: `ci.yml`, the env action (input `required: false` on purpose, because the down step does not pass it; the guard in `ci-env-up.sh` enforces it for up), `ci-env-up.sh`, `ci-lab-up.sh`. README and `playwright-ts/ci/README.md` variable lists updated. Final GitHub Variables: `POSTGRES_DB`, `POSTGRES_USER`, `GATEWAY_TAG`, `AKEYLESS_TEST_FOLDER` (required), optional `CLUSTER_NAME`. `CLAUDE.md` still lists the old names (not edited).
- Results: host Playwright 34 + 28 passed; container 23 passed + 1 flake (B19.7-1 get-secret-value 404 right after create; rerun passed; probably eventual consistency, cause TODO: verify); pytest checks 21 passed with the folder set; unset folder fails clearly in both. pr-reviewer: APPROVE, no blocker.
- OPEN: the local `.env` has no `AKEYLESS_TEST_FOLDER` yet (user must add it). Merge order: `main` and B26 still read the old item-name variable, so their CI runs fail the guard until B27 is merged. The old personal path remains only in earlier evidence docs.

## 2026-12-21 - B9: headed/headless, trace decision, intentional failure, parameters
- Branch `akeyless/B9-trace-intentional-fail` (worktree `/home/ubuntu/Akeyless-b9`), not committed, PR pending. pr-reviewer approved.
- Headed/headless: `npm test` headless (CI), `npm run test:headed` headed. WSL has no display, so proven with `xvfb-run -a npm run test:headed -- --project=negative`: 4 passed. User agent: `HeadlessChrome/161` headless, `Chrome/161` headed.
- Trace: enabled `retain-on-failure` for the `*-pages` and `e2e` projects, failed one test on purpose, and grepped the trace for the real saved-session values (counts only). Pages: 8 of 24 patterns; e2e: 9 hits; Authorization/cookie mentions: 188 / 865. Decision: session data is in the trace, so trace stays OFF for all real-login projects (matches the PDF "redact secrets in traces"; Allure drops traces anyway). Reason is in the comments of `playwright.config.ts`.
- Intentional failure: `tests/diagnose-demo.spec.ts`, tag `@intentional-fail`, no login, no typing; project `diagnose-demo` exists only with `DIAGNOSE_DEMO=1`; `npm run test:fail-demo` exits 1 and writes `trace.zip`. Same in the container (`docker compose --env-file ../.env --profile tests run --rm -e PW_ARGS="--project=diagnose-demo" -e DIAGNOSE_DEMO=1 playwright`, from `docker/`). `playwright test --list` shows 0 diagnose tests; CI untouched.
- Parameters: `AKEYLESS_TEST_FOLDER` (existing) plus new `AKEYLESS_TEST_PREFIX` (default `PlaywrightSecret_`), `TEST_PREFIX` in `utils/test-folder.ts`, `{prefix}` placeholder in `data/cli-commands.json`. The cli project: 11 passed with the default and with `PlaywrightB9_`.
- Results: full suite on host and container: 40 passed, 4 skipped (the skips were not investigated). `tsc` clean; leftover check: 0 Playwright items.
- Open: the default folder in `data/static-secret-create.json` contains a personal user name (not fixed).

## 2026-12-22 - B27 follow-up: test renames and GitHub Secrets/Variables documented (branch `akeyless/B27-task2-api-key-access-role`, not committed, not pushed)
- Test titles now follow `<ID> <Area>: <what is checked>` (ids unchanged); the list is generated into `docs/test-catalog.md` by `npm run catalog` (`playwright-ts/scripts/gen-test-catalog.mjs`, 32 rows) and is no longer copied by hand. Renames that matter: B21-4.1 is now "Gateways: the lab gateway row is Healthy for the builder and only Inactive for the reader" (verified in a real read-only run: the reader sees the row `akeyless-lab-gateway` as Inactive; new field `statusForReader` in `data/gateway.json`; WHY the reader sees Inactive: TODO: verify); B8-1.1 + B8-1.5 became "B8-1.1, B8-1.5 Login: sign in, the session survives a page reload, Sign Out ends it"; E2E-3.1 and E2E-3.2 became "Identity: the Access ID (Account ID) shown in the console, the CLI ... is the same"; GATE-CLI is "CLI gate: the builder profile can log in (E2E tests start only if this passes)".
- Docs updated to the new names: `README.md`, `playwright-ts/README.md` (now points to the catalog), `docs/ci-walkthrough.html` and the Hebrew page (test tables, skipped tests, section 7 rewritten; the Allure screenshots in it still show the old names because they are pictures of the run), the deck (slide 28 "Tests overview" text; counts stay those of the CI run of PR 18).
- GitHub Secrets and Variables documented with two real screenshots (`docs/evidence/github-actions-secrets.png`, `docs/evidence/github-actions-variables.png`): Secrets `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY`, `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY`, `POSTGRES_PASSWORD`; Variables `AKEYLESS_TEST_FOLDER`, `GATEWAY_TAG` 5.9.0, `POSTGRES_DB` labdb, `POSTGRES_USER` labadmin. Path of the folder variable: `ci.yml` (`vars.AKEYLESS_TEST_FOLDER`) -> input `akeyless-test-folder` of `.github/actions/env/action.yml` -> env `AKEYLESS_TEST_FOLDER` -> `playwright-ts/utils/test-folder.ts`. New deck slide 25 "CI: Secrets and Variables (names only)", new section 9 on both walkthrough pages, README CI section. The folder value in the screenshot contains the candidate path (as elsewhere in the docs); masking is the user's decision.
- Removed item-name variable: grep over `.github/`, `scripts/`, `playwright-ts/`, `docker/`, `checks/`, `dynamic-secret/` and `.env.example` finds no use (CLAUDE.md was refreshed in DOC-4).
- README fix: the walkthrough picture folder has 14 pictures (was written as 13). `docs/evidence/` now holds 23 PNG files.
- Deck now has 29 slides; rendered with LibreOffice (PDF to PNG) and slides 25 and 28 checked by eye.
- Slide-19 note: the only speaker-note TODO in the deck is on slide 18 (what the Connected badge checks); it needs the Akeyless docs and cannot be verified from the repo (TODO: verify). Slide 19 notes say the statement text is cut off in the screenshot; left as is.

## 2026-12-22 - B27-followup: numbered presentations (branch `akeyless/B27-task2-api-key-access-role`)
- Found one deck only (`docs/Akeyless-Assignment.pptx`, 29 slides); no script generates it (edited by hand/agent). Earlier lines in this journal name the unnumbered path; the file now lives at the numbered path below.
- Created `docs/presentations/`, saved the deck as `docs/presentations/Akeyless-Assignment-v01.pptx` (checked identical with `cmp`), then removed the unnumbered copy so there is no second place to edit by mistake.
- Rule (in the akeyless-doc agent file and the project lessons): every deck edit starts by copying the latest file to the next free `vNN`; never overwrite a numbered file.
- README: new "Presentations" section; the stale B8 row in "Status against the assignment" now says done (PR #6 merged, CI run 50808709201 green, from the status page). The B13 row stays "NOT done" (status page says not started; not verified otherwise).

## 2026-12-22 - B28: corrections to the B27 follow-up entries (branch `akeyless/B28-test-titles-catalog`)
- CORRECTION: the B27 follow-up entries above say the renames, catalog generator, B21-4.1 per-user gateway check and `docs/evidence/` additions are "on the B27 branch". B27 (PR #20) was merged to main after green CI run `51020234676` (45 passed, 0 skipped; pytest 21 passed). The renames, the test catalog generator, the B21-4.1 per-user gateway check and the docs/evidence files travel in B28 (`akeyless/B28-test-titles-catalog`).
- B26 PR #18 was closed as superseded: its commit `328c6f3` reached main through B27.
- The CI walkthrough screenshots come from run #50 and show the titles from before the renames (reference run); the current names are in `docs/test-catalog.md`.
- README: the Presentations section no longer names a path in the repo; the deck is kept locally and is not committed.

## 2026-12-22 - B27-DECK-V02: the deck order now follows the assignment PDF
- Branch `akeyless/B27-task2-api-key-access-role`; no commit; the deck is local only (git-ignored).
- New file `docs/presentations/Akeyless-Assignment-v02.pptx` (35 slides), copied from v01 (v01 sha256 unchanged: 11645e95...). Built with python-pptx; rendered with LibreOffice and every slide viewed.
- Order (PDF section in brackets): title, agenda (site tour, tests, pipeline), Task 1 console tour, Task 2 (overview, 2a x2, 2b, 2c, 2d CLI install, -h, fetch, hurdle 401), Task 3 Gateway, Task 4 (4a x3, 4b, CLI commands for the lab journal), divider "Automation" (Task 5: two API keys, access roles, login test and run, tests overview, two Allure slides), divider "Pipeline / CI" (workflow diagram, diagram of the job "env and tests", real run, Secrets and Variables), what I learned and next, divider "Appendix" (lab at a glance status, the CLI session as text).
- Decisions: v01 slide 3 stays first because it is Task 1 of the PDF (not extra); the CLI text slide (v01 slide 11) moved to the appendix because the three real CLI screenshots replace it; the 401 hurdle stays after 2d because the PDF asks to document hurdles. The pipeline diagrams were checked against `.github/workflows/ci.yml`, `lint.yml`, `allure.yml`.
- Missing and not invented: a slide on the test structure (page objects, selectors, waits), failure diagnosis with a trace, and the regression-suite extension beyond one "Next" line.

## 2026-12-22 - B27-DECK-V02 pass 2: one "Additions for the automation" section (branch `akeyless/B27-task2-api-key-access-role`, deck not in git, no commit)
- `docs/presentations/Akeyless-Assignment-v02.pptx` now has 37 slides (was 35); v01 unchanged (sha256 11645e95...). Rendered with LibreOffice and every changed slide viewed.
- Main flow = what the PDF asked, in PDF order: 1 title, 2 agenda, 3 Task 1, 4-12 Task 2 (CLI slides 9-11, hurdle 12), 13 Task 3, 14-17 Task 4, 18 CLI commands for the journal, 19 divider Automation, 20-21 login test and run, 22 tests overview, 23 Allure overview.
- New section "Additions for the automation" (inside Automation, after the requested work): slide 24 overview ("We added X in order to do Y"), 25 builder identity (role lab-builder-role, one image), 26 GitHub Secrets and Variables (Secrets image). Then 27-30 Pipeline / CI, 31 learned and next, 32 Appendix divider, 33-37 appendix (status glance, CLI session as text, the two API keys, Allure one CLI test, akeyless -h).
- Moved or removed: the two-keys slide and the Allure CLI test slide went to the appendix; the reader role image and the GitHub Variables image are not in the deck (files stay in `docs/evidence/`); the tiny Allure thumbnail on the login slide was removed; slide 10 keeps one image (`get-secret-value -h`), the `akeyless -h` image is in the appendix.
- Fixes: slide 11 text now says the image shows the command line only (value line not in the image); the "TODO: verify" about the reader seeing Inactive is no longer on the tests slide (it stays an open item here and on the status page).
- Not verified: why the reader sees the lab gateway as Inactive; the Connected badge meaning (needs Akeyless docs).

## 2026-12-22 - DECK-V03: three new Automation slides, Task 1 redesigned (branch `akeyless/B28-api-tests`, deck not in git, no commit)
- New file `docs/presentations/Akeyless-Assignment-v03.pptx` (43 slides), a copy of v02 edited by a script (scratchpad `deck_v03.py`, re-runnable from a fresh v02 copy). v01 and v02 unchanged (sha256 11645e95... and b134923c...). Rendered with LibreOffice; every new or changed slide was viewed, then a contact-sheet pass over all 43 slides.
- Three slides that were MISSING are now in the Automation part, after the Allure slides and before "Additions for the automation": 27 test structure (folder tree, page objects, 40 locators in `locators.json` of which 29 by role, waits, fixtures and data), 28 failure diagnosis, 29 regression extension (6 numbered steps checked against `data/*.json`, `data/expected-by-user.json`, `pagesScope` in `playwright.config.ts`, `npm run catalog`, `scripts/ci-scope.sh`).
- Slide 28 is honest: the config has `trace: 'retain-on-failure'` as default but `'off'` in the projects that type or show a key (setup, login, identity, e2e, cli, api); only the `negative` project (fake values) keeps it. No failing run with a trace was captured, so the slide says "Procedure (not an incident)" and shows `npx playwright show-trace <trace.zip>`. The earlier lesson about a `diagnose-demo` project (`npm run test:fail-demo`) refers to B9, which is not in this branch (no such project in the config). TODO: verify with a deliberate failing run in the `negative` project.
- Task 1 (old slide 3): was three tiny screenshots plus bullets. Now an overview slide (Auth Method = who is calling, Access Role = what it may do, Items = what is protected, with arrows) followed by one slide per PDF question 1a, 1b, 1c with a large cropped console screenshot and two short cards (the screen, why it matters). The 12 item types are from `data/item-types.json`, observed on the Gateway console (not on console.akeyless.io; TODO: verify the SaaS list).
- The stray `#` at the bottom right: the slide-number field kept the placeholder text `‹#›` as its cached text, which some viewers show as `#`. Every slide-number field now caches its real number (no `‹#›` left in any slide).
- Consistency fixes: the agenda item 2 text no longer wraps into its title; the "Lab journal: CLI commands used" slide title is 24 pt like the others; the title slide subtitle no longer touches the title; the "What I learned" text no longer runs into the circle and its "Next" bullet now names the update-secret test and more negative cases.
- Known gap (not invented): the deck has no slide for Task 5b-d (create the secret, assert in the UI, second check by CLI/API, clean-up) and no live-run slide; E2E-1 is only counted on the tests overview.

## 2026-12-22 - DECK-V04: tests in detail, one pipeline slide, appendix removed (branch `akeyless/B28-api-tests`, deck local only and git-ignored, no commit)
- New file `docs/presentations/Akeyless-Assignment-v04.pptx` (43 slides), a copy of v03 edited by a script; v01 to v03 unchanged. Rendered with LibreOffice and every changed slide viewed. The slide order is the order of the assignment PDF.
- CORRECTION (pipeline diagram): the v03 diagram drew lint and scope in a sequence. That was wrong. In `.github/workflows/ci.yml` `lint` has no `needs` and `scope` has no `needs`, so both start together; `env-and-tests` has `needs: scope` only; the called Allure workflow has `needs: [lint, env-and-tests]` and runs only if lint succeeded. The new slide 39 draws exactly this. In the real run 51025372226 `env and tests` started at 09:44:06, before lint ended at 09:44:35, which agrees with the YAML. In the GitHub picture the line of lint seems to run into `env and tests`; the YAML has no such `needs`, so the line is read as passing behind that box on its way to the report job (TODO: verify how GitHub routes the line).
- Merged: the explanation slide and "The pipeline in a real run" are one slide now: corrected diagram plus the real graph (`docs/evidence/ci-pipeline-graph-real-run.png`, run 51025372226, push to main) and timings (lint 31 s, scope 5 s, env and tests 4 min 28 s, build report 18 s, publish report 2 min 30 s). No blurring on slides.
- Deleted: "Appendix: the lab at a glance (status)", "Appendix: the CLI session as text (masked)", "Appendix: akeyless -h (command list)" and the Appendix divider. The two API keys slide moved next to the builder identity slide; "Appendix: Allure, one CLI test" became "Allure: what the publish job shows" and sits right after the pipeline slides; GitHub Secrets and Variables ("CI credentials: Secrets and Variables") moved into the Pipeline / CI part.
- New: the tests in detail (five slides after the tests overview): environment checks, UI login and menu, UI items and gateways, CLI, gate / E2E / identity. Each row has the ID, the user (reader / builder / none), what is tested and the result. The numbers come from the log of CI run 51025372226 (push to main, merge of PR 21): 21 pytest checks passed and 45 Playwright results passed (43 tests + 2 login setups), 0 skipped; by user without checks and setups: reader 21, builder 18, no login 4. The earlier run (pull request 18: 64 tests, 4 skipped) is named as history; the 4 skips are gone because a test that does not apply to a user is no longer created for it.
- API tests: `playwright-ts/tests/api/` is untracked on this branch, so API-1 is not in the committed catalog (32 tests), not in run 51025372226 and not counted on the slides; one slide sentence says so. `docs/test-catalog.md` was regenerated with `npm run catalog` (33 rows because it sees the untracked API-1, and the E2E-1 text mentions the API check from the working tree); it is the branch owner's file to commit.
- "Commands used while building the lab" got a column "Covered by a CI test", checked in `data/cli-commands.json`, `tests/cli`, `tests/e2e.spec.ts`, `tests/cli-canary.spec.ts` and `checks/`: auth, get-secret-value, create-secret / delete-item are covered; target create, dynamic-secret create, the three allowed-access commands and `fetch_secret.py` are not. The Dynamic Secret fetch is covered in CI by the CLI check `checks/test_ds_fetch.py`, not by the script.
- Lessons: every pipeline diagram is checked against the `needs:` graph of ci.yml; the deck must detail the tests (ID, user, what, result), not only an overview, because that is what the reviewers care about.
- DECK-V04b (2026-12-22): in `docs/presentations/Akeyless-Assignment-v04.pptx` (edited in place, deck not in git) the two CLI image slides were joined: slide 12 "2d. CLI 1/2: install and the help" shows the install image and the `akeyless get-secret-value -h` image side by side with a one-line caption (body text removed); the separate "CLI 2/3" slide was deleted; "CLI 3/3" became "CLI 2/2: fetch the secret" (slide 13). Deck is now 42 slides (slides 14 to 43 moved up by one), slide-number fields renumbered, notes say "PDF section satisfied". No newer combined image existed in docs/evidence, so the two files were composed on the slide. The help image is small on the slide because it is very wide (about 5:1); the full text is in docs/evidence/cli-help.md. Secret value stays masked.

## 2026-12-22 DECK-V04c: removal of unverified extras (branch akeyless/B28-api-tests)

- Rule from the user: an open "TODO: verify" that is a manual extra the assignment PDF did not ask for is deleted, not carried. PDF checked: it asks for "what kind of Secrets can be created" (1c) and "Create a Target and Dynamic Secret" (4a), nothing about the meaning of a status badge, a Gateway-console item-type list, or the reader's view of the gateway.
- Removed from deck v04 (slides 6, 17, 27, speaker notes included): (a) the open question what the "Connected" badge checks; the slide keeps only what the screenshot shows (status Connected, green); (b) the claim of 12 item types seen in the Gateway console 5.9.0 (slide 6 text and notes, "(12)" in the slide-27 row); (c) the TODO about why the reader sees the lab gateway as Inactive.
- Documented observation only (unverified, TODO: verify): the reader key sees the lab gateway row as Inactive and the builder sees Healthy; the reason is not known. Test B21-4.1 and its title are unchanged (code owner); `docs/test-catalog.md` and the test comment still state the observation, the generated catalog is not edited here. `tests/items.spec.ts` still has the "12 item types" wording in a description (code owner).
- README: the "Presentations" section was deleted and no repo document points to deck files, versions or slide counts any more (decks are local only, git-ignored). Earlier journal lines that name decks stay as history.

## 2026-12-22 - DOC-1: documentation rescued from old local branches (branch `akeyless/DOC-1-docs-sync`, local commit, not pushed)
- Source: uncommitted edits in the shared checkout (on branch `akeyless/B28-api-tests`) compared by content with `origin/main` (B27 and B28 were merged, so hashes differ).
- Carried over: the lab-journal entries DECK-V02 to DECK-V04c (history of the local-only deck work), the README removal of the "Presentations" section and of the open `TODO: verify` in the Allure gateways row, the evidence file `docs/evidence/ci-pipeline-graph-real-run.png` with its README row, and `checks/test_lab.py` plus `checks/README.md` (plain-language Allure titles, evidence attachments, docker ps check). `python -m pytest checks`: 22 passed (run in the shared checkout, which holds the same two files; the new worktree has no CLI tools folder).
- `.gitignore`: added the assignment PDF pattern (`Akeyless_Technical_Assignment*.pdf`) and the deck pattern `docs/presentations/*.pptx` (main did not have it); verified with `git check-ignore -v`.
- Not carried over (belong to the REST API task, branch `akeyless/B29-api-tests`): `docs/test-catalog.md` API-1 and E2E-1 wording, `connections.json`, `playwright.config.ts` (api project), `e2e.spec.ts`, `allure-meta.ts`; also `tests/api/` and `utils/akeyless-api.ts`.
- Not done on purpose: the "Evidence index" section stays in README, because `docs/evidence/` is tracked in git (28 files) and so is on GitHub. Waiting for the user's decision.

## 2026-12-22 - DECK-V05 and TESTS-LIST (branch `akeyless/DOC-1-docs-sync`, local commit, not pushed; deck local only and git-ignored)
- Test numbers, checked from real files and runs (origin/main = `e58c88e`; open PR #22 = B29, branch `akeyless/B29-api-tests`). `npm run catalog` on origin/main: 32 test cases (rows; a test that runs for two users is one row). `npx playwright test --list`: main 45 (restricted-setup 1, builder-setup 1, pages 20, restricted 1, builder 1, identity 4, e2e 1, cli-canary 1, negative 4, cli 11); B29 46 (the same plus project `api` 1). CI log of main run 51025372226 (`gh run view --log`): pytest `21 passed`, Playwright `45 passed (2.1m)`, 0 skipped. CI log of PR run 51035284125: pytest `21 passed`, Playwright `46 passed (2.1m)`.
- What each number counts: 32 = test cases on main (catalog rows, deck v04); 43 = their results without the 2 login setups (32 rows, some for reader and builder); 45 = what Playwright runs on main = 43 + 2 setups; 21 = pytest environment checks; 64 = 43 + 21 (and, by coincidence, also the old run of PR #18 with 60 passed and 4 skipped); 66 = 21 + 45, the green total of main run 51025372226; 33 = test cases on B29 (32 + API-1); 46 = Playwright on B29 = 44 + 2 setups; 67 = 21 + 46, PR run 51035284125. The third check in E2E-1 (REST API) adds a step, not a test.
- Correction: an earlier hand-over said run 51025372226 had "43 Playwright"; the log says 45 (43 tests + 2 setups). The deck already said 45 = 43 + 2.
- Hebrew page `/home/ubuntu/main/docs-he/tests-list-he.html` (outside the repo): the list of all tests (area, ID, user, what, in CI), a separate section for PR #22, and the numbers explained. The generated `docs/test-catalog.md` is not copied to this branch: it arrives with the merge of B29.
- Deck `docs/presentations/Akeyless-Assignment-v05.pptx` (42 slides, a copy of v04 edited by a script, rendered with LibreOffice, changed slides viewed): slide 38 pipeline redrawn like the real GitHub graph (lint and scope parallel, both lines into "env and tests", then build report, then publish report); slide 24 overview with a row and totals for PR #22; slide 29 "gate, E2E, identity, API" with API-1 and the API check in E2E-1; slide 19 corrected; slides 32 and 33 say the `api` project and the API check belong to PR #22. Slide 19 said the Dynamic Secret fetch check is skipped in CI: wrong. `checks/test_ds_fetch.py::test_dynamic_secret_fetch_through_local_gateway` ran and `PASSED` in run 51025372226 (no skip logic in the file); the slide now says it is checked by the CLI check, not by `fetch_secret.py`.
- Verified reason for the lint line in the pipeline graph: `ci.yml` has `env-and-tests: needs: scope` only (line 65, comment says lint runs in parallel), and `allure` has `needs: [lint, env-and-tests]` (line 135). So the line from lint goes to the allure job; GitHub draws it passing behind the "env and tests" box. Job times of run 51025372226: env and tests started 09:44:06, lint ended 09:44:35, so env and tests did not wait for lint. How GitHub chooses the drawing is not documented: TODO: verify (journal only; the deck says only "GitHub draws").
- Earlier decisions checked in v04 (already done, nothing changed in v05): duplicate pipeline slides merged, the appendix slides (status, CLI text, `akeyless -h`) removed, GitHub Secrets and Variables are in the CI part (slide 41), tests detailed in slides 24-29.
- Catalog quirk, for the code owner: in B29's generated catalog the user of API-1 shows as `api` (the project name); the test uses the reader key.

## 2026-12-22 - B29-docs: documentation follow-up after all merges (branch `akeyless/B29-api-docs-followup`, from `origin/main` 129f555, worktree `/home/ubuntu/wt-B29-docs`, no commit, not pushed)
- State checked first (git fetch, `gh pr list --state all`): PRs #19 (B9), #20 (B27), #21 and #23 (B28), #22 (B29 REST API) and #24 (DOC-1) are merged, #18 was closed, no open PR.
- `README.md`: added the API tests (project `api`, `tests/api/api-secret.spec.ts`, `utils/akeyless-api.ts`, run line `npx playwright test --project=api`) to the contents table and to a new status row; the Task 5 bonus row now says done and merged (B9, PR #19) instead of "PR pending"; the CI job list now has `scope` and the real `needs:` graph (lint and scope in parallel, `env and tests` waits for scope only, `allure` waits for lint and env and tests); the CI status paragraph points to run 51038358222 (green, pytest 22 passed, Playwright 46 passed, no skipped line); removed the stale "docker ps not in the repo" remark (the file is in the evidence index).
- Environment checks run on the host or the CI runner, NOT in a container; this is intentional. Stated in `README.md`, `checks/README.md`, `playwright-ts/README.md` and `playwright-ts/ci/README.md`.
- Rules written down: no test needs an admin key or user, nothing is skipped to look green (a missing prerequisite fails with a message).
- `playwright-ts/README.md`: row for `tests/api`, an API line in the "Where the tests connect" table. `checks/README.md`: the stage list no longer names the deleted checks (CLI list, SDK static fetch) and names `test_ds_fetch`. `playwright-ts/ci/README.md`: status sentence and job graph updated; the "B11 not done" note now says only the script `fetch_secret.py` is not run in CI.
- `docs/ci-walkthrough.html`: the caveat now says the run is an old reference run and B27 is merged (numbers stay as history).
- Catalog: the User column of API-1 showed `api` (the project name). Fixed in the generator `playwright-ts/scripts/gen-test-catalog.mjs` (project `api` = user `restricted`), then `npm run catalog` regenerated `docs/test-catalog.md` (33 rows, one cell changed); `npm run typecheck` is clean. Both ran on the host (the generator calls `playwright test --list`, which starts no browser; nothing ran in a container).
- Not changed: the Open TODO in `playwright-ts/ci/README.md` (first red run) and the README row "Regression-suite extension ... NOT done (B13)": not re-verified here.
- Outside the repo (Hebrew pages in `/home/ubuntu/main/docs-he/`): status page, `ci-walkthrough-he.html`, `tests-list-he.html` and `docs-review-he.html` updated; 15 small fixes of the 24-conflict review applied or re-checked, 9 left for the user's decision. Deck: local only and git-ignored; `Akeyless-Assignment-v06.pptx` is a copy of v05 with slides 32 (trace: the B9 demo `npm run test:fail-demo`, the old "no failing run captured" text removed, notes TODO removed) and 33 (API-1 in "covered today") changed; no visual render check was done.
- Review items also fixed in the repo: the screenshot wording in `playwright-ts/README.md` (on by default, off where a key is typed or shown) and the optional Variable `CLUSTER_NAME` in `playwright-ts/ci/README.md`. Not touched: `CLAUDE.md` (untracked tooling, not a document of this branch; it still needs the "fail, never skip" wording, the screenshot wording and `CLUSTER_NAME` optional).

## 2026-12-22 - DOC-2: "what is not in CI" rule, reality fixes (branch `akeyless/DOC-2-ci-only-docs`, from `origin/main`, worktree `/home/ubuntu/wt-DOC-2`, not pushed)
- Rule from the user: whatever CI does not run is either a bonus (removed from the docs and the deck) or asked for by the assignment PDF (kept, and labelled "local only"). CI was read from `.github/workflows/*.yml`, `.github/actions/*` and the scripts they call (`scripts/ci-checks.sh` = pytest `checks/`; `scripts/ci-tests.sh` = Playwright in the compose container, scope `all` = no filter).
- Kept as local only (PDF section in brackets): `dynamic-secret/fetch_secret.py` (task 4b; CI runs the equivalent check `checks/test_ds_fetch.py`), `npm run test:headed` (task 5 Bonus, headed and headless), `npm run test:fail-demo` (task 5 Bonus, trace on failure, and "how failures would be diagnosed"; the project `diagnose-demo` exists only with `DIAGNOSE_DEMO=1`). The console tour and the creation of `MySecret`, the API Key and the Access Role (tasks 1 and 2a-2c) are manual by nature. New README section "Local only (not run by CI)" with this table. Nothing was removed: no bonus feature was found that is described in the docs but runs nowhere (checked: scripts, npm scripts, test files, docs).
- CI job graph, written the same everywhere (README, `playwright-ts/ci/README.md`, `docs/ci-walkthrough.html`, Hebrew walkthrough, deck slide 38): `env-and-tests` has `needs: scope` only; `lint` runs in parallel and gates only `allure`; `allure` needs `lint` and `env-and-tests`. GitHub's graph draws the lint line close to `env and tests`, but it goes to `allure`. The deck diagram (slide 38) now draws the lint arrow to `allure: build report` instead of to `env and tests`. No YAML change. The CI summary text of PR #25 is not described here.
- Wording "the checks create nothing in Akeyless" replaced: they create no permanent items; every Dynamic Secret fetch (`test_ds_fetch`) creates one temporary DB user that expires after the TTL. Fixed in `checks/README.md`, README, `ci-walkthrough` pages, deck slide 25 notes.
- `fetch_secret.py` wording fixed in `README.md` (run section, status rows, CI status paragraph), `dynamic-secret/README.md`, `playwright-ts/ci/README.md` (the old "B11 is not done" is gone) and deck slide 19; the B11 wording in the README status table now says the script is local only.
- `CLAUDE.md` (untracked tooling, not in this branch): the sentence "must still skip automatically when the credentials are missing" now says tests fail clearly when credentials are missing and never skip green. Nothing else in that file was changed (its other stale lines, for example the screenshot wording and the optional Variable `CLUSTER_NAME`, are still open).
- Deck (local only, git-ignored): `Akeyless-Assignment-v07.pptx` = copy of v06. Slide 19 (local only, CI runs `test_ds_fetch`), slide 25 notes (no permanent items), slide 32 (headed and fail-demo are local only), slide 38 (diagram and notes). The project `api` slide text already said "merged (PR #22, B29)"; no pending wording was left. Rendered with LibreOffice and looked at before saving.
- Hebrew pages (outside the repo): `ci-walkthrough-he.html`, `agents-system-he.html` (13 agents and models re-checked against the agent files; rules updated: fail-not-skip, CLAUDE.md path, tooling without branch, docs merged straight to main with `[skip ci]`, evidence and CI rows; changelog line), `handoff-2026-12-21.html` and `all.html` (one line at the top: snapshot as of 2026-12-22, not updated), status page (row DOC-2), `docs-review-he.html` (rows 2, 5, 10, 17, 20, 21, 23 marked fixed).
- B30 owns `docs/test-catalog.md` and `playwright-ts/scripts/*` (catalog counts); not touched here.
- Not verified: the Hebrew pages were edited but not opened in a browser.

## 2026-12-22 - DOC-3: final pipeline behaviour and demo evidence (branch `akeyless/DOC-3-pipeline-scenarios`, from `origin/main` 6933a69, worktree `/home/ubuntu/wt-DOC-3`, docs only, not pushed)
Facts below come from the ci-cd agent and the run pages; nothing was run by this agent.
- **B30** (PR #26): note about the catalog counts in the docs.
- **CI-SUMMARY-2** (PR #27, run 51045029249 data): the Job Summary now has ONE ROW PER AREA from `scripts/ci-summary.sh`: Environment 22, UI 26, CLI 12, E2E 5, API 1, Login setup 2, Total 68. The old script grouped by folder, so CLI, E2E and API were hidden inside UI (the user noticed this in the old table).
- **CI-SMOKE-1** (PR #28, run 51049533736): scope words are `all|smoke|none`. Smoke = `--grep @smoke --no-deps`: 3 tests at that time (historical; now 4 tests plus 2 gate tests, see E2E-SMOKE-TAG) (login for restricted and builder, CLI B19.1-1, tagged by `"smoke": true` in `data/cli-commands.json`) plus the Environment checks.
- **CORRECTION:** the old rule "only `docker/` changed = login test" is wrong now. Any non-docs file outside `tests/`, `data/` and `package*.json` (including `docker/` and workflows) is general code = smoke. Docs updated: README, `playwright-ts/ci/README.md`, `docs/ci-walkthrough.html` (section 3 table), Hebrew `ci-walkthrough-he.html`.
- **CI paths-ignore** (PR #29): `on.push.paths-ignore` for `docs/**` and `**.md`, so a docs-only push to main runs no CI. `pull_request` stays unfiltered, so docs-only PRs still report (scope none) and required checks never hang.
- **docs-automerge** (PR #30, `.github/workflows/docs-automerge.yml`): a docs-only PR from this repository, not a draft, branch not `demo*` / `akeyless/DEMO*`, no label `no-automerge`, is merged after lint is green. Note: the title of PR #30 says "docs-only" because it names the feature; the PR changed a workflow file (code), so its CI was smoke scope (run #71: 25 tests, 6 m 32 s, UI 2 = the real login tests of restricted and builder), and the auto-merge workflow did not merge it (by design).
- **DEMO run** (PR #31 `akeyless/DEMO-pipeline-scopes`, draft, closed not merged, branch deleted, run pages open): (1) docs-only commit: [https://github.com/noga4miz/Akeyless/actions/runs/51053906049](https://github.com/noga4miz/Akeyless/actions/runs/51053906049), scope none, scope 4 s, lint 33 s, env and tests and allure skipped, 42 s total, 0 tests; the auto-merge was stopped by the guard (draft, branch name, label), its jobs show as skipped with no log line. (2) A comment in `pages/LoginPage.ts`: [https://github.com/noga4miz/Akeyless/actions/runs/51054127853](https://github.com/noga4miz/Akeyless/actions/runs/51054127853), scope smoke, 3 tests passed, Environment 22, UI 2, CLI 1, total 25, 5 m 52 s. (3) Revert plus a comment in `tests/login.spec.ts`: [https://github.com/noga4miz/Akeyless/actions/runs/51055532627](https://github.com/noga4miz/Akeyless/actions/runs/51055532627), scope all, 46 Playwright + 22 pytest = 68 passed, 0 failed (ci-cd measured about 7 m 40 s; the run page screenshot says 7 m 50 s).
- **Proven later (DOC-6, entry below):** the positive auto-merge path (PR #33, CI run 51061671220). When this entry was written only the "do not merge" decisions were verified. No repository setting was changed; if the organization blocks the merge, the one click is Settings > Actions > General > Workflow permissions > Read and write.
- Evidence added in `docs/evidence/`: `ci-demo-1-docs-only.png`, `ci-demo-2-code-smoke.png`, `ci-demo-3-tests-all.png` (GitHub run pages, signed out, no secrets seen), `ci-pr30-code-smoke.png`, `ci-docs-automerge-run.png` (caption: the run of the auto-merge workflow itself on a workflow-file PR). Indexed in the README.
- Pages updated: README (CI section: scenarios table, summary description), `playwright-ts/ci/README.md`, `docs/ci-walkthrough.html`; outside the repo `ci-walkthrough-he.html` and the status page. Deck: local only (see the README rule, not named here).

## 2026-12-22 - DOC-4: unused variables removed from the docs (branch `akeyless/DOC-4-remove-unused-vars`, worktree `/home/ubuntu/wt-DOC-4`, docs only)
- The two old variables (item name, DS name) are not read by anything under `.github/`, `scripts/`, `playwright-ts/`, `docker/`, `checks/` or `.env.example` (grep), and `gh variable list` shows only `AKEYLESS_TEST_FOLDER`, `GATEWAY_TAG`, `POSTGRES_DB`, `POSTGRES_USER`.
- Removed from the live descriptions in `README.md` and `docs/ci-walkthrough.html`; older journal entries keep one short "removed, unused" note instead of the name.
- Outside the repo: the Hebrew pages (walkthrough, B10 pages, review, handoff) were edited the same way. `CLAUDE.md` (untracked tooling) was refreshed: screenshot rule, Variables list (`CLUSTER_NAME` is an optional repo Variable, not listed by `gh variable list`: `ci.yml` uses `vars.CLUSTER_NAME || 'ci-lab'`), and the real CI triggers.

## 2026-12-22 - DOC-2 (tests page): tests page, 33-test evidence images and deck v10 (branch `akeyless/DOC-2-tests-page-v09`, merged to main via docs-only PR)
- New Hebrew page `tests-explained-he.html` (outside the repo, in the Hebrew docs folder): one card for each of the 33 test cases of `docs/test-catalog.md`, with the ID, the user, what is checked, the steps and a real screenshot. The images are in `docs/evidence/tests/` (53 `t-*.png`, from real runs: Allure step pictures and Playwright screenshots; key-typing login steps only as masked pictures). Area anchors on the page: `env`, `area-login`, `area-items`, `area-cli`, `area-more`.
- Deck: `docs/presentations/Akeyless-Assignment-v10.pptx` (44 slides, local only, git-ignored). The brief asked for "v09", but `Akeyless-Assignment-v09.pptx` already existed (43 slides, made earlier the same day), so v10 is a copy of the highest numbered file and no numbered file was changed. Changes: hyperlinks from slide 24 (tests overview) and slides 25-29 to the tests page, one anchor per area (absolute `file://wsl.localhost/Ubuntu/...` form, chosen because the page is outside the repo and the deck is opened from Windows through WSL; a relative path would break when the deck is copied); new slide 34 "Required versus bonus"; slide 6 says the New screen is not captured and the types are in `data/item-types.json`; "Next" slide (now 44) updated: an update-secret test (not written), more negative cases, the New-screen screenshots.
- Checked: slide 24 numbers equal the log of CI run 51038358222 (22 pytest passed + 46 Playwright passed = 68, no skipped line) and the 33 rows of the catalog; no `test.skip` in the tests. Secret-name parameter: `tests/fixtures.ts` builds `AKEYLESS_TEST_PREFIX` + `Date.now()`, so the name is unique per run. Link targets: file exists and each anchor id exists in the page; opening the links from Windows PowerPoint was not tested.
- Slide 30 still shows the Allure overview of pull request 18 and is labelled "an earlier run": the new images are not an overview of run 51038358222 (they show run 51045029249 and run #71), so none replaces it.
- README: "Status against the assignment" updated (B9 merged, `test_ds_fetch` covers the CI fetch, B13 split into done and missing), three new evidence files and the `tests/` folder added to the evidence index.
- Not written on purpose (the user decides): the gap in item 5, the assignment text names the SaaS console and the tests run on the Gateway console.

## 2026-12-22 - DOC-3: close open documentation items (branch `akeyless/DOC-3-close-open-items`, docs only)
- Hebrew tests page (outside the repo): card B21-4.1 now says only what was observed: the reader sees the lab Gateway row as Inactive, the builder as Healthy. It is a known issue (KI-8), the reason is not verified, no cause is claimed. Known from this journal: before the Gateway identity was switched, the reader saw the row as Healthy; the test only records the observed behaviour. README evidence line for the Allure screenshot of B21-4.1 got the same wording; `docs/test-catalog.md` claims no cause and needed no change.
- Deck v11 (local only, git-ignored): copy of v10 (v10 checksum unchanged), v10 not touched. Slide 34: "except the gaps in sections 10-11" replaced by the real gaps (no update-secret test yet; SaaS console not tested), TODO removed from its notes, and the line "Gap in item 5: the assignment text names the SaaS console; the tests run on the Gateway console. This is a defined decision, not forgotten." added; a short note with the same meaning on slide 22; slide 44 ("what I learned, and what is next") lists update-secret test, more negative cases, Task 1c screenshots and the SaaS console decision. No MFA or OIDC reason is given. Latest file: `Akeyless-Assignment-v11.pptx`.
- Deck links (slides 24 and 25-29): the six file:// targets point to the Hebrew tests page and its anchors `#env`, `#area-login`, `#area-items`, `#area-cli`, `#area-more`; the file and the five ids exist (grep). Opening the links from inside PowerPoint on Windows was not tested.
- Slide 24 numbers: 22 pytest + 46 Playwright (44 tests + 2 login setups) = 68, 33 catalog rows, no skipped line; confirmed again in the log of the latest main run 51053766711 (22 passed, 46 passed). No skipped test in the tests (no-green-skips rule holds). Slide 24 still names run 51038358222 (same test code).
- Builder key: README now states it was created in the console UI by the user (no CLI create command exists in the repo; the 401 on create-role for builder and reader keys is in the earlier entries).
- README: new status row for the SaaS-vs-Gateway decision and the missing update-secret test.

## 2026-12-22 DOC-4: command and real result as text on the non-UI test cards
- Branch `akeyless/DOC-4-cli-api-output`. The user reviewed the Hebrew page `tests-explained-he.html` (outside the repo): the CLI and API cards showed only an Allure report picture, not the real command and output.
- Fix: every non-UI card (12 CLI cards, GATE-CLI, API-1, the CLI/API parts of E2E-1, E2E-3.1, E2E-3.2, and the one environment card with its 22 checks) now has dark text blocks: the exact command (or HTTP method, endpoint and JSON body shape), the exit code or HTTP status, and the real output, then a short Hebrew explanation. UI cards keep their screenshots.
- Sources: command, exit code and masked output come from the Allure attachments of CI run 51038358222 (artifact `allure-results`; `runCliStep` in `utils/cli.ts` already saves them masked, and `run_logged` does the same for the pytest checks). The CI run does not store API responses (on purpose), so API-1 uses one local read-only run of the same four calls on 2026-12-22 with the reader key from `.env` (auth, describe-item of the lab Secret, fake token, missing item); the token was never printed. The two API steps and the CLI value step of E2E-1 have no saved output: they say so on the card, with `TODO: verify` for the API response of the live item.
- Masking added for the page: test folder -> `<TEST_FOLDER>`, `item_id`/`display_id` -> `<ID>`, session id -> `<SESSION_ID>`, account id -> `<ACCOUNT_ID>`, runner IP -> `<CLIENT_IP>`, keys and tokens -> `<ACCESS_ID>`, `<ACCESS_KEY>`, `<TOKEN>`. Secret scan of the page (every `.env` value of 5+ characters, id/token/IP patterns): only non-secret lab names (database name and user) and the private Docker address 172.18.0.2 appear.
- Removed: the 13 `t-*-allure.png` pictures of the CLI/API/gate cards and `t-ENV-allure-overview.png` (the environment card now shows the commands; the 22 count is in its table). `docs/evidence/tests/` now holds 39 pictures; README evidence index updated. Hebrew copies in `docs-he/img/tests/` removed too.
- Page generator: scratchpad `add_blocks.py` (data as dicts, one shared block function; run output read from the Allure results, not retyped). Lesson: the CI Allure results of a CLI step hold `command (masked)`, `exit code` and `output (masked)` per step; use them instead of screenshots.

## 2026-12-22 - DOC-5: deck v11 edits (local only, git-ignored; edited in place on request, no new version)
- Branch `akeyless/DOC-4-cli-api-output`. English and Hebrew v11 decks, slide 40 ("What runs, depending on what changed"): three real clickable links (label plus URL) to GitHub run pages: DOC run `https://github.com/noga4miz/Akeyless/actions/runs/51061671220` (docs-only PR: lint and merge jobs), SMOKE run `.../51054127853` (demo PR, code change, 3 smoke tests), ALL run `.../51053766711` (push to main, all tests). The captions under the screenshots still name two older demo runs (51053906049, 51055532627); text on the cards was set to 8.5 pt to make room.
- Slide 32 ("Diagnosing a failure with a trace"): the right card now explains in four short points what a trace is, how to open it (`npx playwright show-trace <path>/trace.zip` or the HTML report of the failed test), what you see and the result; the config facts card is unchanged (default `retain-on-failure`, `off` in setup, login, identity, e2e, cli, api; on for `negative`).
- Slide 44: "What I learned, and what is next" replaced by "Thank you" (open items moved to the speaker notes). Slide numbers edited in both decks: 32, 40, 44. Rendered with LibreOffice and checked by eye.

## 2026-12-22 - DOC-6: auto-merge proven; tests page in English
- Branch `akeyless/DOC-4-cli-api-output`. Auto-merge positive path: PR #33 (`DOC-4: remove unused item-name and DS-name variables from the docs`, three docs files: `README.md`, `docs/ci-walkthrough.html`, `docs/lab-journal.md`) ran CI run 51061671220 (event `pull_request`): the `lint / lint` job succeeded, the merge job succeeded, and the PR shows state MERGED, merged at 2026-12-22 12:50:19 UTC by `github-actions` (checked with `gh pr view 33` and `gh run view 51061671220`). So the line "Auto-merge itself: unproven" no longer holds. Decks v11 and v11-he (local, git-ignored) were updated in place: slide 40 now says "Auto-merge itself: proven".
- Tests page in English: the tests page with one card per test was Hebrew only (outside the repo) and the English deck labelled its links "(Hebrew page)". Now `docs/tests-explained.html` is the English version (same 33 cards, the 22 environment checks, the ideas table; the Hebrew-only title spans and the Hebrew table column were dropped because the English titles already exist; links to Hebrew pages removed; pictures from `docs/evidence/tests/`). The Hebrew original stays outside the repo. The README evidence index points to the English page. Deck v11 (English), slides 24-29: the label no longer says "Hebrew page" and the links open `docs/tests-explained.html` (same anchors: `env`, `area-login`, `area-items`, `area-cli`, `area-more`). The Hebrew deck v11-he keeps linking to the Hebrew page.
- Not verified: the English page was checked for leftover Hebrew letters (none), balanced tags and existing pictures (39), not read word by word.

## 2026-12-22 - E2E-SMOKE-TAG: E2E-1 joins the smoke scope
- Branch `akeyless/E2E-smoke-tag`. E2E-1 (the end-to-end test the PDF requires) is now tagged `@smoke`, so every smoke run covers it.
- Smoke is now 4 `@smoke` tests (login for restricted, login for builder, CLI B19.1-1, E2E-1) plus 2 gate tests (`builder-setup`, `cli-canary`) that E2E-1 depends on. Selection: `SMOKE=1` and `--grep @smoke --project=restricted --project=builder --project=cli --project=e2e`, without `--no-deps`, so the gate tests run first. `SMOKE` is passed through `docker/docker-compose.yml`. Files changed: `.github/actions/tests/action.yml`, `scripts/ci-scope.sh`, `scripts/ci-tests.sh`, `playwright-ts/playwright.config.ts`, `playwright-ts/tests/auth.setup.ts`, `cli-canary.spec.ts`, `e2e.spec.ts`.
- Result: a real run in a clean-state container: 6 passed, about 33 s of test time (reported by the test writer; no new CI run yet, so CI timings for the new scope are not verified).
- Old numbers stay as history: the demo run 51054127853 (5 m 52 s, 3 smoke tests, 25 results) was measured with the old 3-test smoke. README, `docs/ci-walkthrough.html` and the deck (v12: slides 33, 39, 40, 41 and the notes of slide 40) say 4 tests plus 2 gate tests.
- Deck: `docs/presentations/Akeyless-Assignment-v12.pptx` (copy of v11, git-ignored; v11 untouched). The Hebrew v11-he deck was not changed.

## 2026-12-22 - PDF-MARKING: tests marked "Required by the PDF" or "Added by us"
- Branch `akeyless/PDF-required-marking` (not committed). Reason: the assignment PDF required some tests; they must be visible as a requirement, not as tests we invented.
- Mechanism (one place): `playwright-ts/data/pdf-requirements.json` maps a test ID to the PDF line; `describeTest` in `playwright-ts/utils/allure-meta.ts` reads it and sets the Allure label `requirement`, a tag and the first line of the description. A test with no entry is "Added by us".
- Required by the PDF: E2E-1 (Task 5b-5d, the mandatory test, also `@smoke`), B8-1.1 and B8-1.5 (Task 5a), B19.4-1 (Task 2, fetch MySecret by CLI with the API key), B19.3-3 (Task 2, role Read + List). Task 4 (Dynamic Secret in `checks/`, `dynamic-secret/`) is also a PDF requirement but is not a Playwright test.
- Docs: README section "Which tests the PDF required, and which we added"; `docs/tests-explained.html` has a heading box and a "Required by the PDF" badge on the 5 cards; the deck v13 (copy of v12, local, git-ignored) has the marking on the test detail slides.
- Not done: `docs/test-catalog.md` is generated and has no marking column (the generator is code; a column needs a change in `scripts/gen-test-catalog.mjs`). Not verified: a real Allure report with the new label was not opened by docs.

## 2026-12-23 - DECK-V14: the user's edited deck merged into a new version
- Deck: `docs/presentations/Akeyless-Assignment-v14.pptx` (local, git-ignored; v01..v13 untouched). Base is the user's edited copy of v11 (a Google Slides export: redesigned icon cards, 42 slides); the v12/v13 changes (4 smoke + 2 gate tests on slides 32, 37, 39, 40 and the notes of the CI slide; yellow PDF-required IDs and legend on the test detail slides 25, 27, 28) were re-applied on top. Her wording wins.
- Her edits found against v11: slides "5a. UI login test" and "Additions for the automation" deleted; "CI credentials" moved before "What runs, depending on what changed"; the 5 "Tests in detail" slides and "Required versus bonus" are hidden; several source/footnote lines and two rows of the commands table removed; slide 3 wording shortened; icon-card layout on slides 8-10, 22, 30, 31, 32, 34, 35, 38, 39, 40, 41.
- Not transferred: nothing of hers was dropped. Note: the icon names (for example `vpn_key`) are a Material Symbols font; where the font is missing they show as plain words.
