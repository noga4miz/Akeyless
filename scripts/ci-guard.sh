#!/usr/bin/env bash
# Guard for the main CI job: are all required secrets/variables present?
# Usage:  scripts/ci-guard.sh NAME1 NAME2 ...      (names of environment variables; values are never printed)
# Writes "ready=true|false" to $GITHUB_OUTPUT (or stdout when run locally).
# Missing value:
#   - manual run (workflow_dispatch): SKIP, exit 0 (green, with a clear notice).
#   - pull_request (the merge gate): FAIL, exit 1 with ::error::. A green check without tests would be a false green.
#     Fork PRs get no secrets from GitHub, so they land here too (red = "the tests did not run").
# GITHUB_EVENT_NAME is set by GitHub on every run; locally you can export it to simulate.
# No -e on purpose: the exit code is chosen explicitly below.
set -uo pipefail
missing=()
for n in "$@"; do [[ -n "${!n:-}" ]] || missing+=("$n"); done
if ((${#missing[@]})); then
  echo "ready=false" >>"${GITHUB_OUTPUT:-/dev/stdout}"
  if [[ "${GITHUB_EVENT_NAME:-}" == "pull_request" ]]; then
    echo "::error::B10 main job FAILED: the tests did NOT run. Missing secrets/variables: ${missing[*]}. (A pull request from a fork never receives secrets; a PR from this repo needs them set under Settings > Secrets and variables > Actions.)"
    exit 1
  fi
  echo "::notice::B10 main job SKIPPED (not passed): missing secrets/variables: ${missing[*]}"
else
  echo "OK: all $# required secrets/variables are set"
  echo "ready=true" >>"${GITHUB_OUTPUT:-/dev/stdout}"
fi
