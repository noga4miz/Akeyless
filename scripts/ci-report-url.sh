#!/usr/bin/env bash
# Print the URL where THIS run's Allure report lives after publish (own folder per run).
# Pages hosts are lower-case, so the owner is lower-cased. Needs GITHUB_REPOSITORY(_OWNER) and GITHUB_RUN_ID (set by Actions;
# locally: export them first).
set -euo pipefail
echo "https://${GITHUB_REPOSITORY_OWNER,,}.github.io/${GITHUB_REPOSITORY#*/}/runs/${GITHUB_RUN_ID}/"
