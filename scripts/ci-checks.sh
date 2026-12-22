#!/usr/bin/env bash
# Environment checks (pytest) against the running local lab. Same command on a laptop and on CI.
# Creates dynamic-secret/.venv when missing (CI runner), then runs checks/ (preflight first).
# Rule: nothing is tested against akeyless.io; only the gateway container talks to it.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PY="$ROOT/dynamic-secret/.venv/bin/python"   # checks/test_lab.py expects exactly this path
if [[ ! -x "$PY" ]]; then
  python3 -m venv "$ROOT/dynamic-secret/.venv"
  "$PY" -m pip install --quiet -r "$ROOT/checks/requirements.txt" -r "$ROOT/dynamic-secret/requirements.txt"
fi
# Make sure allure-pytest is present even in an older venv (no-op when already installed).
"$PY" -m pip install --quiet -r "$ROOT/checks/requirements.txt"
cd "$ROOT"
# Results go to allure-results/env (collected into the single report by ci-allure.sh).
# Preflight first: pytest runs the files of checks/ in name order and test_cli_installed.py is the first one (keep it that way),
# and -x stops at the first failure, so a missing CLI/profile fails the stage loudly before later checks run.
exec "$PY" -m pytest checks -x -v --alluredir allure-results/env --clean-alluredir
