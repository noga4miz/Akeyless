#!/usr/bin/env bash
# "Environment up" in one script (called by the env action, step: up): guard -> lab up -> Akeyless CLI.
# Run from anywhere. The secrets/variables come from the environment (names below); values are never printed.
# 1) ci-guard.sh checks that every required value is set and writes ready=true|false to $GITHUB_OUTPUT
#    (missing: manual/push run = SKIPPED, exit 0; pull_request = ::error::, exit 1 - ready=false is written first).
# 2) ready=true only: ci-lab-up.sh writes .env, starts Gateway + Postgres and waits; install-akeyless-cli.sh sets up the CLI + profiles.
# No -e on purpose: the guard's exit code is captured and handled below (a skipped run must still pass its output on).
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Run the guard with its own output file, so this script can read "ready" (and still pass it on to the caller).
guard_out="$(mktemp)"
GITHUB_OUTPUT="$guard_out" ./scripts/ci-guard.sh AKEYLESS_ACCESS_ID AKEYLESS_ACCESS_KEY AKEYLESS_BUILDER_ACCESS_ID \
  AKEYLESS_BUILDER_ACCESS_KEY POSTGRES_PASSWORD POSTGRES_DB POSTGRES_USER GATEWAY_TAG AKEYLESS_TEST_FOLDER
guard_rc=$?
cat "$guard_out" >>"${GITHUB_OUTPUT:-/dev/stdout}"
ready=false; grep -qx 'ready=true' "$guard_out" && ready=true
rm -f "$guard_out"
((guard_rc == 0)) || exit "$guard_rc"
[[ "$ready" == "true" ]] || exit 0

set -e
./scripts/ci-lab-up.sh
./scripts/install-akeyless-cli.sh
