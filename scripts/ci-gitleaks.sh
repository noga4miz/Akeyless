#!/usr/bin/env bash
# Secret scan of the git history (all commits reachable from HEAD) with gitleaks, pinned image.
# Same config as the pre-commit hook (.gitleaks.toml). Findings are printed REDACTED (values hidden).
#   Locally:   bash scripts/ci-gitleaks.sh
#   On runner: the "lint" job calls it (checkout with fetch-depth: 0 so the history is there).
# Only committed content is scanned, so the git-ignored .env is never read.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

IMAGE="zricethezav/gitleaks:v8.30.1"

# Mount the repo read-only. safe.directory is set through git's env config because the repo owner
# differs from the container user (git would refuse otherwise).
docker run --rm -v "$PWD:/repo:ro" \
  -e GIT_CONFIG_COUNT=1 -e GIT_CONFIG_KEY_0=safe.directory -e GIT_CONFIG_VALUE_0=/repo \
  "$IMAGE" git /repo --config /repo/.gitleaks.toml --redact --no-banner
