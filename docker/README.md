# Akeyless Gateway in Docker (lab)

Facts come from docs.akeyless.io (standalone Docker deploy + advanced config).
Still unverified: pinned image version tag, standalone health endpoint, DB reachability details.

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
- Auth: API Key (`GATEWAY_ACCESS_ID`, `GATEWAY_ACCESS_KEY`, `GATEWAY_ACCESS_TYPE=access_key`).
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
- Enter Access ID = `GATEWAY_ACCESS_ID` and Access Key = `GATEWAY_ACCESS_KEY`, both read from the git-ignored repo-root `.env` (values are never written in this repo).
- Tell the browser "Never" when it offers to save the password.
- Verified 2026-12-20: login through the Access Key tab works (the Email form with the Access ID fails).
