# Lab journal

(No `playwright-ts/` folder exists yet, so the journal lives in `docs/`. Move it to `playwright-ts/docs/` if that layout is created.)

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
- A Hebrew research page exists outside the repo: `/home/ubuntu/main/docs-he/gateway-docker-2026-12-20.html`.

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
- Doc page: https://docs.akeyless.io/docs/create-dynamic-secret-to-sql-db. A Hebrew research page exists outside the repo: `/home/ubuntu/main/docs-he/postgres-dynamic-secret-2026-12-20.html`.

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
- `.env.example` (repo root, new) - fake placeholders for `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY`, `AKEYLESS_ITEM_NAME`. The real values stay in the git-ignored `.env`.
- `.gitignore` - added `.venv/` and `__pycache__/`.

**Flow in the script**
1. `Auth` with access id + access key returns a token.
2. `describe_item` finds the item type (`--type auto|static|dynamic`; `auto` is the default).
3. Static item: `get_secret_value`. Dynamic item: `get_dynamic_secret_value`.
- The item name is a CLI argument; default is env `AKEYLESS_ITEM_NAME`. Credentials come from the root `.env`.
- Safe output: values are never printed. A static secret prints `ok` and the key names; a dynamic secret prints the username and the password length only.

**Verified from the docs/SDK:** pip package `akeyless`; classes/methods `Auth`, `get_secret_value`, `get_dynamic_secret_value`, `describe_item`; default host `https://api.akeyless.io`. Hebrew research page (outside the repo): `/home/ubuntu/main/docs-he/akeyless-python-sdk-2026-12-20.html`.

**Real test today (redacted)**
- Static secret `/Candidate GitHub Access/login/noga4miz/MySecret`, read with the restricted API Key: OK. `item_type` = `STATIC_SECRET`, value length 6 (the value itself is not recorded).
- The role permissions were not changed.

**Still unverified (TODO: verify)**
- Field names in the dynamic-secret response (the code accepts `user`/`username` and `password`).
- The `item_type` string for dynamic secrets.
- The local Gateway URL: `http://localhost:8081` is only a guess.
- Whether the restricted key may read dynamic secrets. This is a user decision; the requirement was not to widen the permissions.

**Next step:** after the Target and the Dynamic Secret exist, run `fetch_secret.py <name> --type dynamic`.

## 2026-12-20 - Earlier tasks (written from the presentation `docs/Akeyless-Assignment.pptx`)

- **B0 - login and clock start:** done on 2026-12-20 (exact hour not recorded, not critical). Access ID/Key stored only in the git-ignored `.env`. TODO: verify `GITHUB_USERNAME` is saved and the Access Role was viewed.
- **B1 - console tour:** marked done by the user (screens captured). The deck has no tour slide yet. Needed screens: Auth Methods list, an Access Role with its Rules and associated auth methods, Items > New showing the secret types.
- **B2 - static secret:** `MySecret` under `/Candidate GitHub Access/login/noga4miz`, API Key auth method `Cli`, Access Role with an Items rule (Read + List). Hurdle: 401 on the first fetch, caused by a role rule of type Auth Methods instead of Items; fixed with an Items rule and the full secret path.
- **B3 - CLI:** installed from the Akeyless site, profile configured with the API Key, `akeyless get-secret-value --name "<full path>/MySecret"` works. `akeyless -h` and `get-secret-value -h` outputs were captured as evidence.

**Hurdle (2026-12-20): 401 when creating the Target from the CLI**
- Command: `akeyless target create db --db-type postgres --host postgres ...` with the `default` CLI profile.
- Result: `401 UnauthorizedAccess` for the profile's access id (the same API Key the Gateway uses). Nothing was created.
- Cause (from B2): the Access Role of this API Key only has an Items rule with Read + List. It has no rule for Targets and no Create on Items.
- Fix options: add rules to the role in the console (Targets: Read/Create/Update/Delete/List; Items: Create/Update/Delete on the candidate path), or create the Target and Dynamic Secret in the console logged in as the user. Decision pending.

CLI help screens (full text) are saved in `docs/evidence/cli-help.md` for the presentation.

**Decision (2026-12-20): the API Key role stays least-privilege**
- Task 2 requires the API Key's Access Role to be Read + List only, so it must NOT be widened. Therefore the CLI profile `default` (this API Key) cannot create the Target or the Dynamic Secret.
- The Target and the Dynamic Secret are created by the user in a console (logged in as herself, not with the API Key). The API Key is only used to FETCH the dynamic secret by script, so the Dynamic Secret must live under the same folder the role covers: `/Candidate GitHub Access/login/noga4miz/`.
- TODO: verify that the existing Items rule (Read + List) is enough for `akeyless dynamic-secret get-value` with this API Key.

**Change (2026-12-20):** the fixed DB users `lab_reader` and `lab_writer` were removed (dropped from the DB; seed.sql keeps only the sample table). User testing is now an optional section in `docker/db/users-map.md`.

## 2026-12-20 - Automated checks for this branch (`checks/`)
- `pytest` checks: 14 passed, 1 skipped (Dynamic Secret fetch, not created yet). Run: `dynamic-secret/.venv/bin/python -m pytest checks -v`.
- Covers: `.env` ignored by git, no secret value in files to commit, compose config valid, both containers running, Gateway console answers, Gateway resolves `postgres`, DB healthy, only the admin DB user exists, right DB password accepted and wrong one refused, CLI lists items, SDK script fetches the static secret without printing it.
- Lesson: pytest prints parameter values in test names; use `ids=` so a password never shows in the output.
- The `pr-reviewer` agent now runs these checks and reports PASSED / FAILED / SKIPPED separately.

**Board (2026-12-20):** B5 and B6 closed (DB in compose, SDK script, `checks/`, PR #2). New open mandatory task **B5a**: create the Target and the Dynamic Secret in the console as the GitHub user, then one successful `fetch_secret.py <name> --type dynamic` and `checks/`.

## 2026-12-20 - B7: UI login test in a container (branch `akeyless/B7-ui-login-container`)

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

- `playwright-ts/playwright.config.ts`: global `use` now has `screenshot: 'on'` and `video: 'off'` (implements the "Test evidence" rule in `CLAUDE.md`).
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
- New pytest check `test_playwright_container_matches_package_version` in `checks/test_lab.py`: the image tag equals the `@playwright/test` version, the `playwright` service is in profile `tests`, and the login files exist. Lab checks now: 15 passed, 1 skipped (the Dynamic Secret check, not ready yet).
- Open decision (user): a missing Access ID/Key now fails the setup instead of skipping it.
