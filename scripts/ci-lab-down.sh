#!/usr/bin/env bash
# Stops the lab. Called by the GitHub Actions workflow at the end (also when tests failed).
# Run from anywhere:  bash scripts/ci-lab-down.sh
#
# Always: save masked logs to lab-logs/, then "docker compose down" (containers and network).
# Only when CI=true (GitHub sets it): also delete the Postgres volume (-v) and the written .env.
# Locally the volume (the Target's data) and your real .env are never touched.
set -euo pipefail
# shellcheck source=scripts/ci-lab-lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/ci-lab-lib.sh"

if [[ -f "$ENV_FILE" ]]; then
  save_logs lab-down
else
  # No .env means "up" failed before writing it (or it was already removed): compose cannot run without it.
  echo "INFO: no .env at $ENV_FILE - nothing to save or stop with compose, skipping"
  exit 0
fi

if [[ "${CI:-}" == "true" ]]; then
  lab_compose --profile tests down -v
  rm -f "$ENV_FILE"
  echo "OK: CI mode - containers, network and volume removed, .env deleted"
else
  lab_compose --profile tests down
  echo "OK: containers and network removed; volume and .env kept (not CI)"
fi
