#!/usr/bin/env bash
# Guard for the main CI job: are all required secrets/variables present?
# Usage:  scripts/ci-guard.sh NAME1 NAME2 ...      (names of environment variables; values are never printed)
# Writes "ready=true|false" to $GITHUB_OUTPUT (or stdout when run locally). Always exits 0:
# a missing value must make the job SKIP (green, with a clear notice), not fail.
# No -e on purpose: the script must always exit 0, so the job stays green with a clear notice.
set -uo pipefail
missing=()
for n in "$@"; do [[ -n "${!n:-}" ]] || missing+=("$n"); done
if ((${#missing[@]})); then
  echo "::notice::B10 main job SKIPPED (not passed): missing secrets/variables: ${missing[*]}"
  echo "ready=false" >>"${GITHUB_OUTPUT:-/dev/stdout}"
else
  echo "OK: all $# required secrets/variables are set"
  echo "ready=true" >>"${GITHUB_OUTPUT:-/dev/stdout}"
fi
