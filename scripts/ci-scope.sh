#!/usr/bin/env bash
# Decides WHICH UI tests CI runs. Prints one word on stdout: all | login | none (the reason goes to stderr).
#   all   = every UI test        login = only the login smoke test (tests/login.spec.ts)       none = skip the tests
# Rules (any doubt = all):
#   - run is push to main, or a manual run with scope=all (the default)   -> all
#   - changed files: any file that is not docs and not under docker/      -> all  (tests, pages, config, scripts, workflows...)
#   - changed files: only docker/** (plus docs)                           -> login (smoke: does the lab still work?)
#   - changed files: only docs (*.md, docs/**, pictures, office files)    -> none
#   - empty or unknown file list, or any error getting it                 -> all
#   - 300 or more listed paths (the GitHub files API stops at 300: may be cut) -> all
#   - pictures/PDF/office files count as docs ONLY under docs/ (a png under playwright-ts/ is a test asset -> all)
#   - the login smoke runs tests/login.spec.ts for the user projects (restricted, builder), NOT the negative wrong-key project
# Usage:
#   CI:     env EVENT_NAME REF_NAME SCOPE_INPUT PR_NUMBER GITHUB_REPOSITORY GH_TOKEN (the "scope" action sets them)
#   Local:  git diff --name-only origin/main...HEAD | scripts/ci-scope.sh --stdin
# On CI it also writes scope= and reason= to $GITHUB_OUTPUT (no job summary text).
set -uo pipefail

# classify: reads changed paths on stdin, prints "<scope>|<reason>".
classify() {
  local f any=0 n=0 docker=0 docs=0 other=""
  while IFS= read -r f; do
    [[ -n "$f" ]] || continue
    any=1; n=$((n+1))
    case "$f" in
      *.md|docs/*|LICENSE) docs=1 ;;
      docker/*) docker=1 ;;
      *) other="$f" ;;            # keep counting (the 300 limit), but any non-docs, non-docker file means all
    esac
  done
  if ((n >= 300)); then echo "all|300 or more files listed, the list may be cut (doubt)"; return; fi
  if ((!any)); then echo "all|no changed files found (doubt)"; return; fi
  if [[ -n "$other" ]]; then echo "all|code or test files changed (for example $other)"; return; fi
  if ((docker)); then echo "login|only docker/ files changed: login smoke test"; return; fi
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
