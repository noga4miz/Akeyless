#!/usr/bin/env bash
# Stops the lab. Called by the GitHub Actions workflow at the end (also when tests failed).
# Run from anywhere:  bash scripts/ci-lab-down.sh            (stop)
#                     bash scripts/ci-lab-down.sh remove-env  (CI only: delete the written .env, the LAST teardown step)
#
# Stop: save masked logs to lab-logs/, then "docker compose down" (containers and network).
#   Only when CI=true (GitHub sets it): also delete the Postgres volume (-v).
#   Writes "lab=true|false" to $GITHUB_OUTPUT: false = there was no .env (guard skipped or "up" never started), so the
#   caller must not scan/upload lab logs. The .env is kept here on purpose: the secret scan reads the values from it.
# remove-env: deletes the .env only when CI=true. Locally your real .env is never touched.
# Locally the volume (the Target's data) and your real .env are never touched.
set -euo pipefail
# shellcheck source=scripts/ci-lab-lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/ci-lab-lib.sh"
OUT="${GITHUB_OUTPUT:-/dev/stdout}"

if [[ "${1:-}" == "remove-env" ]]; then
  if [[ "${CI:-}" == "true" ]]; then rm -f "$ENV_FILE"; echo "OK: CI mode - .env deleted"; fi
  exit 0
fi

if [[ -f "$ENV_FILE" ]]; then
  echo "lab=true" >>"$OUT"
  save_logs lab-down
else
  # No .env means "up" failed before writing it (or the guard skipped): compose cannot run without it.
  echo "lab=false" >>"$OUT"
  echo "INFO: no .env at $ENV_FILE - nothing to save or stop with compose, skipping"
  exit 0
fi

if [[ "${CI:-}" == "true" ]]; then
  lab_compose --profile tests down -v
  echo "OK: CI mode - containers, network and volume removed"
else
  lab_compose --profile tests down
  echo "OK: containers and network removed; volume and .env kept (not CI)"
fi
