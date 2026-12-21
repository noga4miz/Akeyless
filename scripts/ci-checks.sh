#!/usr/bin/env bash
# Environment checks (pytest) against the running local lab. Same command on a laptop and on CI.
# Creates dynamic-secret/.venv when missing (CI runner), then runs checks/ without the 3 checks that
# call akeyless.io directly. Rule: nothing is tested against akeyless.io; only the gateway container talks to it.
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
exec "$PY" -m pytest checks -v --alluredir allure-results/env --clean-alluredir \
  --deselect checks/test_lab.py::test_cli_can_list_my_items \
  --deselect checks/test_lab.py::test_sdk_script_fetches_static_secret_without_printing_it \
  --deselect checks/test_lab.py::test_dynamic_secret_fetch_returns_a_temporary_user
