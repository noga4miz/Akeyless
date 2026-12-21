#!/usr/bin/env bash
# Publish one Allure report to the gh-pages branch as runs/<run_id>/, keep the newest KEEP runs, rebuild index.html.
# Plain git, no third-party action: pruning and the index need git anyway (same commands work locally).
# Usage:  scripts/ci-pages-publish.sh REPORT_DIR
# Env (set by the workflow):  GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_RUN_NUMBER, GITHUB_EVENT_NAME, BRANCH_NAME,
#         GITHUB_TOKEN (push credential, sent as a header, never in the URL or printed).
# Optional: KEEP (default 20), PAGES_BRANCH (default gh-pages), PAGES_REMOTE (override the remote URL: used by tests).
# Output: report URL line "report_url=..." to $GITHUB_OUTPUT (or stdout locally).
set -euo pipefail

REPORT_DIR="${1:?usage: ci-pages-publish.sh REPORT_DIR}"
KEEP="${KEEP:-20}"
BRANCH="${PAGES_BRANCH:-gh-pages}"
RUN_ID="${GITHUB_RUN_ID:?GITHUB_RUN_ID missing}"
REPO="${GITHUB_REPOSITORY:?GITHUB_REPOSITORY missing}"
[[ -f "$REPORT_DIR/index.html" ]] || { echo "::error::no index.html in $REPORT_DIR"; exit 1; }
REPORT_DIR="$(cd "$REPORT_DIR" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# Push credential: sent as an HTTP header for each git call, so it is NOT stored in the remote URL or .git/config.
# With PAGES_REMOTE (tests) no credential is used.
GIT_AUTH=()
if [[ -z "${PAGES_REMOTE:-}" ]]; then
  : "${GITHUB_TOKEN:?GITHUB_TOKEN missing}"
  BASIC="$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 -w0)"
  echo "::add-mask::$BASIC"   # derived value: mask it too
  GIT_AUTH=(-c "http.extraheader=AUTHORIZATION: basic $BASIC")
fi
REMOTE="${PAGES_REMOTE:-https://github.com/${REPO}.git}"
SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# One try: fresh checkout of the branch (or a new orphan branch), change, commit, push.
# A SUBSHELL ( ... ) with its own set -e: called as "if attempt", a plain function would run with set -e disabled,
# and a failed clone/cd would carry on in the wrong folder. Any failing command here ends the attempt at once.
attempt() (
  set -euo pipefail
  cd "$WORK"
  rm -rf site
  rc=0
  git "${GIT_AUTH[@]}" ls-remote --exit-code --heads "$REMOTE" "$BRANCH" >/dev/null 2>&1 || rc=$?
  if [[ $rc -eq 0 ]]; then
    git "${GIT_AUTH[@]}" clone --quiet --depth 1 --branch "$BRANCH" "$REMOTE" site
  elif [[ $rc -eq 2 ]]; then          # exit 2 = reachable, but no such branch
    echo "branch $BRANCH does not exist yet: creating it (orphan)"
    git init --quiet site
    git -C site checkout --quiet --orphan "$BRANCH"
    git -C site remote add origin "$REMOTE"
  else
    echo "::error::cannot reach the remote (ls-remote exit $rc): auth or network problem"
    exit 1
  fi
  cd site
  [[ "$PWD" == "$WORK/site" ]]        # never write or push from anywhere else
  git config user.name "github-actions[bot]"
  git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  touch .nojekyll                     # Pages must serve the files as they are (no Jekyll)
  rm -rf "runs/$RUN_ID"; mkdir -p "runs/$RUN_ID"
  cp -r "$REPORT_DIR"/. "runs/$RUN_ID/"
  python3 -I "$SELF_DIR/ci-pages-index.py" . "$KEEP"   # meta.json, prune, index.html
  git add -A
  git commit --quiet -m "Allure report for run $RUN_ID"
  git "${GIT_AUTH[@]}" push --quiet origin "HEAD:refs/heads/$BRANCH"
)

# No workflow-level queue (it would silently drop waiting runs): a rejected push simply retries from a fresh clone.
for n in 1 2 3; do
  if attempt; then break; fi
  [[ $n -lt 3 ]] || { echo "::error::publish failed after 3 attempts"; exit 1; }
  echo "attempt $n failed: retrying from a fresh checkout"
  sleep $((n * 3))
done
OWNER="${REPO%%/*}"
URL="https://${OWNER,,}.github.io/${REPO#*/}/runs/${RUN_ID}/"
echo "published: $URL"
echo "report_url=$URL" >> "${GITHUB_OUTPUT:-/dev/stdout}"
