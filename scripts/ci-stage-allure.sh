#!/usr/bin/env bash
# Stage the raw Allure results in ONE folder with a fixed layout (allure-raw/env, allure-raw/ui).
# Uploading the two source paths directly would drop the common parent folder when only one of them exists.
#   Locally:   bash scripts/ci-stage-allure.sh
#   On runner: the "evidence" action calls it.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

mkdir -p allure-raw
if [ -d allure-results/env ]; then cp -r allure-results/env allure-raw/env; fi
if [ -d playwright-ts/allure-results/ui ]; then cp -r playwright-ts/allure-results/ui allure-raw/ui; fi
