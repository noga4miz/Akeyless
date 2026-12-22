#!/usr/bin/env bash
# Self-test of ci-scope.sh: a table of changed-file lists -> expected scope. Run: bash scripts/ci-scope-selftest.sh
# (ci-lint.sh runs it too). Each row: expected scope | files separated by spaces ("" = empty list).
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
# The self-test runs inside the lint job: never let ci-scope.sh write its test rows to the real job output/summary.
unset GITHUB_STEP_SUMMARY GITHUB_OUTPUT
fail=0
check() {
  local want="$1" files="$2" got
  got="$(printf '%s\n' $files | scripts/ci-scope.sh --stdin 2>/dev/null)"
  if [[ "$got" == "$want" ]]; then echo "OK:   $want <- ${files:-<empty>}"; else echo "FAIL: wanted $want, got $got <- ${files:-<empty>}"; fail=1; fi
}
check all   "playwright-ts/tests/login.spec.ts"
check smoke "playwright-ts/pages/login-page.ts"
check all   "playwright-ts/pages/login-page.ts playwright-ts/tests/items.spec.ts"
check all   "playwright-ts/data/cli-commands.json"
check all   "playwright-ts/package-lock.json"
check smoke "playwright-ts/playwright.config.ts README.md"
check smoke ".github/workflows/ci.yml"
check smoke "scripts/ci-tests.sh"
check smoke "checks/test_lab.py"
check smoke "something/unknown.xyz"
check all   ""
check smoke "playwright-ts/assets/logo.png"
check all   "$(seq -f 'docs/n%g.md' 1 300 | tr '\n' ' ')"   # 300 files = list may be cut
check none  "$(seq -f 'docs/n%g.md' 1 299 | tr '\n' ' ')"
check smoke "docker/docker-compose.yml"
check smoke "docker/db/seed.sql docker/README.md"
check smoke "docker/docker-compose.yml docs/notes.md"
check smoke "docs/build.mjs"
check smoke "docs/data.json README.md"
check none  "docs/page.html"
check none  "docs/evidence/shot.png docs/deck.pptx README.md"
check none  "README.md"
check none  "docs/journal.md docs/Assignment.pptx"
# Event rules (no file list needed): main push and manual "all" never look at the files.
ev() { local want="$1"; shift; local got; got="$(env "$@" scripts/ci-scope.sh 2>/dev/null)"
  if [[ "$got" == "$want" ]]; then echo "OK:   $want <- $*"; else echo "FAIL: wanted $want, got $got <- $*"; fail=1; fi; }
ev all EVENT_NAME=push REF_NAME=main
ev all EVENT_NAME=workflow_dispatch SCOPE_INPUT=all REF_NAME=feature
ev all EVENT_NAME=workflow_dispatch REF_NAME=main SCOPE_INPUT=smart
ev all EVENT_NAME=pull_request REF_NAME=x/merge GITHUB_REPOSITORY=none/none PR_NUMBER=0 PATH=/usr/bin:/bin GH_TOKEN=
exit $fail
