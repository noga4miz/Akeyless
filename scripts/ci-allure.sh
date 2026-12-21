#!/usr/bin/env bash
# Builds the ONE Allure report (single index.html) from both stages:
#   allure-results/env          -> "1. Environment" (pytest, written by ci-checks.sh)
#   playwright-ts/allure-results/ui -> "2. UI" (Playwright, written inside the container)
# A stage that did not run has no results dir: it is skipped (only existing dirs are passed).
# Output: playwright-ts/allure-report/index.html. Override dirs for tests: ALLURE_ENV_DIR, ALLURE_UI_DIR.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_DIR="${ALLURE_ENV_DIR:-$ROOT/allure-results/env}"
UI_DIR="${ALLURE_UI_DIR:-$ROOT/playwright-ts/allure-results/ui}"

dirs=()
for d in "$ENV_DIR" "$UI_DIR"; do
  if [[ -d "$d" ]]; then dirs+=("$d"); else echo "allure: no results at $d (stage skipped), leaving it out"; fi
done
if [[ ${#dirs[@]} -eq 0 ]]; then echo "allure: no results at all, nothing to build"; exit 0; fi

cd "$ROOT/playwright-ts"
# node_modules is missing when the UI stage did not run (it is created by npm ci in the container).
if [[ ! -d node_modules ]]; then npm ci --no-audit --no-fund; fi
npx allure generate "${dirs[@]}" --config allurerc.mjs --clean
ls -l allure-report/index.html
