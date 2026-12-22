#!/usr/bin/env bash
# Decides WHICH tests CI runs. Prints one word on stdout: all | smoke | none (the reason goes to stderr).
#   all   = every test        smoke = only tests tagged @smoke (login for restricted and builder, CLI B19.1-1, E2E-1, plus the 2 gate tests)       none = skip the tests
# Rules, checked in this order (any doubt = all):
#   - run is push to main, or a manual run with scope=all (the default)   -> all
#   - empty or unknown file list, or any error getting it                 -> all
#   - 300 or more listed paths (the GitHub files API stops at 300: may be cut) -> all
#   - any path under playwright-ts/tests/ or playwright-ts/data/, or package.json / package-lock.json -> all (tests changed)
#   - any other file that is not documentation                             -> smoke (general code: pages, config, scripts, docker, workflows)
#   - only documentation                                                    -> none
#   - documentation = *.md, LICENSE, and under docs/ only these extensions: md html png jpg jpeg svg pdf pptx docx
#     (docs/x.mjs or docs/x.json is code -> smoke; a png outside docs/ is a test asset -> smoke)
#   - mixed list: the strongest word wins (all > smoke > none)
#   - smoke runs the tests tagged @smoke (scripts/ci-tests.sh): the login test for the user projects (not the negative wrong-key project), CLI test B19.1-1 and E2E-1 (with its gate tests)
# Usage:
#   CI:     env EVENT_NAME REF_NAME SCOPE_INPUT PR_NUMBER GITHUB_REPOSITORY GH_TOKEN (the "scope" action sets them)
#   Local:  git diff --name-only origin/main...HEAD | scripts/ci-scope.sh --stdin
# On CI it also writes scope= and reason= to $GITHUB_OUTPUT (no job summary text).
set -uo pipefail

# classify: reads changed paths on stdin, prints "<scope>|<reason>".
classify() {
  local f any=0 n=0 tests="" code=""
  while IFS= read -r f; do
    [[ -n "$f" ]] || continue
    any=1; n=$((n+1))
    case "$f" in
      playwright-ts/tests/*|playwright-ts/data/*|package.json|package-lock.json|*/package.json|*/package-lock.json) tests="$f" ;;
      *.md|LICENSE) ;;                                                    # documentation
      docs/*.html|docs/*.png|docs/*.jpg|docs/*.jpeg|docs/*.svg|docs/*.pdf|docs/*.pptx|docs/*.docx) ;;   # documentation (bash * also matches subfolders)
      *) code="$f" ;;                                                     # keep counting (the 300 limit)
    esac
  done
  if ((n >= 300)); then echo "all|300 or more files listed, the list may be cut (doubt)"; return; fi
  if ((!any)); then echo "all|no changed files found (doubt)"; return; fi
  if [[ -n "$tests" ]]; then echo "all|tests, test data or dependencies changed (for example $tests)"; return; fi
  if [[ -n "$code" ]]; then echo "smoke|general code changed (for example $code): login, CLI and E2E-1 smoke tests"; return; fi
  echo "none|only documentation changed: tests skipped"
}

# changed_files: prints the changed paths for this run (GitHub API; no deep checkout needed). Fails = caller says all.
changed_files() {
  local jq='.[]|.filename,(.previous_filename//empty)'
  if [[ -n "${PR_NUMBER:-}" ]]; then
    gh api "repos/$GITHUB_REPOSITORY/pulls/$PR_NUMBER/files" --paginate --jq "$jq"
  else   # manual "smart" run on a branch: compare with main (the API lists at most 300 files)
    gh api "repos/$GITHUB_REPOSITORY/compare/main...${REF_NAME}" --jq '.files|'"$jq"
  fi
}

decide() {
  if [[ "${EVENT_NAME:-}" == "push" || "${REF_NAME:-}" == "main" ]]; then echo "all|push or run on main always runs all"; return; fi
  if [[ "${EVENT_NAME:-}" == "workflow_dispatch" && "${SCOPE_INPUT:-all}" != "smart" ]]; then echo "all|manual run asked for all"; return; fi
  local files
  files="$(changed_files)" || { echo "all|could not list the changed files (doubt)"; return; }
  classify <<<"$files"
}

if [[ "${1:-}" == "--stdin" ]]; then result="$(classify)"; else result="$(decide)"; fi
scope="${result%%|*}"; reason="${result#*|}"
echo "scope=$scope reason=$reason" >&2
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then printf 'scope=%s\nreason=%s\n' "$scope" "$reason" >>"$GITHUB_OUTPUT"; fi
# No job-summary text on purpose: the Summary page shows test results first; scope and reason are in the job log (stderr line above) and in the outputs.
echo "$scope"
