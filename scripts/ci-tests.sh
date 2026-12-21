#!/usr/bin/env bash
# Run the Playwright UI tests in the compose container on the lab network (the lab must be up already).
# AKEYLESS_ACCESS_ID / AKEYLESS_ACCESS_KEY come from the environment; compose reads the rest from ../.env.
#   On runner: the "tests" action calls it.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# HOST_UID/GID keep the mounted folder writable (the runner user is probably not uid 1000).
HOST_UID="$(id -u)"; HOST_GID="$(id -g)"
export HOST_UID HOST_GID
cd docker && docker compose --env-file ../.env --profile tests run --rm playwright
