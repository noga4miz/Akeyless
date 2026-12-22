#!/usr/bin/env bash
# Run the Playwright UI tests in the compose container on the lab network (the lab must be up already).
# AKEYLESS_ACCESS_ID / AKEYLESS_ACCESS_KEY come from the environment; compose reads the rest from ../.env.
#   On runner: the "tests" action calls it.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# HOST_UID/GID keep the mounted folder writable (the runner user is probably not uid 1000).
HOST_UID="$(id -u)"; HOST_GID="$(id -g)"
export HOST_UID HOST_GID
# SCOPE (from scripts/ci-scope.sh): all = every test, smoke = only tests tagged @smoke (4 tests: login for restricted and builder, CLI B19.1-1, E2E-1) plus the 2 gate tests E2E-1 needs (builder-setup, cli-canary).
# PW_ARGS reaches the container command through docker-compose.yml (environment + "npx playwright test $PW_ARGS").
case "${SCOPE:-all}" in
  # SMOKE=1 (read by playwright.config.ts) = the login projects do not depend on the pages projects. --project names the 4 smoke
  # projects; their dependencies (builder-setup, cli-canary for e2e) run too, filtered by --grep @smoke. No pages tests, no restricted-setup.
  smoke) PW_ARGS="--grep @smoke --project=restricted --project=builder --project=cli --project=e2e"; export SMOKE=1 ;;
  *)     PW_ARGS="" ;;
esac
export PW_ARGS
echo "INFO: UI test scope=${SCOPE:-all} (${PW_ARGS:-all tests})"
cd docker
# B15: build the test-runner image (Playwright + pinned Akeyless CLI). Layers are cached, so after the lab-up build this is a no-op.
# The CLI profiles (.tools/profiles) must exist before the run: scripts/install-akeyless-cli.sh (called by ci-env-up.sh) creates them.
docker compose --env-file ../.env --profile tests build --quiet playwright
docker compose --env-file ../.env --profile tests run --rm playwright
