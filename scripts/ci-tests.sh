#!/usr/bin/env bash
# Run the Playwright UI tests in the compose container on the lab network (the lab must be up already).
# AKEYLESS_ACCESS_ID / AKEYLESS_ACCESS_KEY come from the environment; compose reads the rest from ../.env.
#   On runner: the "tests" action calls it.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# HOST_UID/GID keep the mounted folder writable (the runner user is probably not uid 1000).
HOST_UID="$(id -u)"; HOST_GID="$(id -g)"
export HOST_UID HOST_GID
# SCOPE (from scripts/ci-scope.sh): all = every test, smoke = only tests tagged @smoke (login test + CLI test B19.1-1).
# PW_ARGS reaches the container command through docker-compose.yml (environment + "npx playwright test $PW_ARGS").
case "${SCOPE:-all}" in
  # --no-deps: do not run the dependency projects (setup, pages) that the smoke tests do not need (the login test types the key itself)
  smoke) PW_ARGS="--grep @smoke --no-deps" ;;
  *)     PW_ARGS="" ;;
esac
export PW_ARGS
echo "INFO: UI test scope=${SCOPE:-all} (${PW_ARGS:-all tests})"
cd docker
# B15: build the test-runner image (Playwright + pinned Akeyless CLI). Layers are cached, so after the lab-up build this is a no-op.
# The CLI profiles (.tools/profiles) must exist before the run: scripts/install-akeyless-cli.sh (called by ci-env-up.sh) creates them.
docker compose --env-file ../.env --profile tests build --quiet playwright
docker compose --env-file ../.env --profile tests run --rm playwright
