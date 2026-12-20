# Lab journal

(No `playwright-ts/` folder exists yet, so the journal lives in `docs/`. Move it to `playwright-ts/docs/` if that layout is created.)

## 2026-12-20 - Task 3: Akeyless Gateway in Docker (branch `akeyless/B3-gateway-docker`)

**Status:** files prepared only. The real gateway was NOT started and nothing was pulled (assignment clock not started, no real credentials).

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
- That the container really starts and the console login works.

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
