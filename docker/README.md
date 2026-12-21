# Akeyless Gateway in Docker (lab)

Facts come from docs.akeyless.io (standalone Docker deploy + advanced config).
Still unverified: pinned image version tag, standalone health endpoint, DB reachability from the Gateway app (Target connection).

## Setup
1. Copy `.env.example` into the repo-root `.env` (git-ignored) and put the real API Key values there.
2. Run commands from this `docker/` folder. `--env-file ../.env` tells Compose where `.env` is.

## Commands
    docker compose --env-file ../.env config          # check the file, starts nothing
    docker compose --env-file ../.env up -d          # start
    docker compose --env-file ../.env ps
    docker compose --env-file ../.env logs -f gateway
    docker compose --env-file ../.env down           # stop and remove our container and network

Admin console: http://localhost:8000/console (not shown in console.akeyless.io, this is a lab gateway).
Ports: 8000 console, 5696 KMIP; optional 8080/8081 REST, 8200 vault proxy, 18888 web UI (commented in the compose file).

## Needs
- Outbound TCP 443 to `*.akeyless.io` and TCP 5671 to `mq.akeyless.io`.
- Auth: API Key of the builder identity (compose maps `AKEYLESS_BUILDER_ACCESS_ID/KEY` from `.env` to `GATEWAY_ACCESS_ID/KEY`, with `GATEWAY_ACCESS_TYPE=access_key`). Why: a Dynamic Secret is created by the Gateway reading the Target with its own identity, so that identity needs Targets permission; the reader key stays read-only.
  Email/password (`ADMIN_ACCESS_ID`/`ADMIN_PASSWORD`) exists but is not for production and not with MFA.
- No data volume is documented, so none is used.

## Networking in simple words
- Containers on `akeyless-lab-net` find each other by service name (e.g. `db`).
- Inside a container `localhost` is that container. For a database use the service name or the host IP.

## Status (2026-12-20)
- Docker Compose v5.8.1 is installed user-level in `~/.docker/cli-plugins` (no sudo).
- `docker compose --env-file ../.env up -d` works: image `akeyless/gateway:latest`, container `akeyless-lab-gateway` is Up.
- Logs show gateway 5.9.0, configuration applied, config handler on 8000, API proxy on 18888 (inside the container only).
- `http://localhost:8000/console` answers HTTP 307 (redirect).
- Still unverified: pinned version tag, per-container health endpoint, DB reachability (task 4).

## Logging in to the Gateway console
- Open `http://localhost:8000/console`.
- On the sign-in page do NOT use the default "Email" form (it is for email + password and fails with "Authentication failed" for an API Key). Under "Or continue with" click the **Access Key** tab.
- Enter Access ID = `AKEYLESS_ACCESS_ID` and Access Key = `AKEYLESS_ACCESS_KEY` (the reader key), both read from the git-ignored repo-root `.env` (values are never written in this repo).
- Tell the browser "Never" when it offers to save the password.
- Verified 2026-12-20: login through the Access Key tab works (the Email form with the Access ID fails).

## PostgreSQL (task 4)
A database is a program that stores data; here it runs as the container `akeyless-lab-postgres` (service `postgres`) on the same network as the Gateway.
- Image `postgres:16`. The tag 16 is our choice (variable `POSTGRES_TAG`), not from the Akeyless docs. TODO: verify supported versions.
- Variables in the repo-root `.env` (names and fake values in `.env.example`): `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`. On the first start the image creates this user (a superuser) and database.
- The Gateway connects to host `postgres`, port `5432` (service name, not `localhost`). The superuser can create roles (CREATEROLE), which the Dynamic Secret will need. TODO: verify the minimal privileges against Akeyless docs.
- Healthcheck: `pg_isready` (answers "is the DB accepting connections?"). Wait for `healthy` in `docker compose ps`.
- Port 5432 is published only on `127.0.0.1` and only for `psql` from your machine. The Gateway does not need it. Change it with `POSTGRES_HOST_PORT` if 5432 is busy.
- Named volume `akeyless-lab-postgres-data` keeps the data after `down`. `down -v` deletes it.

Commands:
    docker compose --env-file ../.env up -d postgres     # start only the DB
    docker compose --env-file ../.env exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "select version();"'
    docker exec akeyless-lab-gateway getent hosts postgres   # does the Gateway resolve the name?

Verified 2026-12-20: healthy, `select version()` returns PostgreSQL 16.16, the user is a superuser with CREATEROLE, the Gateway container resolves `postgres` (172.18.0.3). Not verified: an actual TCP connection from the Gateway (no nc/curl/bash in its image) and the Akeyless Target itself.

## Lab database users
Only the admin user from `.env` exists. Optional user testing is described in `docker/db/users-map.md`. `docker/db/seed.sh` (optional) creates a small sample table.

## Test runner image (B15)
`docker/Dockerfile.tests` = the official Playwright image (`v1.66.1-noble`, must equal `@playwright/test`) + the Akeyless CLI pinned at `/opt/tools/bin/akeyless`, so tests do not install the CLI at run time.
- The CLI version, URL and sha256 are read from `scripts/install-akeyless-cli.sh` (one place for the pin); the download is checked against the sha256 and the build fails on a mismatch. Currently 1.158.0. The versioned URL is not documented by Akeyless (inferred, same as the script).
- No keys in the image. Only `.tools/profiles` (CLI profiles, made by the script) is mounted read-only at run time. Build context is the repo root, trimmed by `.dockerignore`.
- Build and check (from `docker/`):

      docker compose --env-file ../.env --profile tests build playwright
      docker compose --env-file ../.env --profile tests run --rm --no-deps --entrypoint /opt/tools/bin/akeyless playwright --version
      docker compose --env-file ../.env --profile tests run --rm -e PW_ARGS="--project=cli" playwright

- Verified 2026-12-21: first build 1m17s, image about 3.95 GB (mostly the browsers), CLI tests 11 passed in the container.
- Changing the CLI pin: edit the script, then change the image tag in the compose file (`cli1.158.0` part) and rebuild.
