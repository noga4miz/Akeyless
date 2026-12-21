# CI

Status: on branch `akeyless/B10-ci-cd` the workflow has the lint job, the main job, artifacts (7 days) and ONE unified Allure report (artifact `allure-report`). It was checked locally only and has NOT been run on GitHub yet. It needs the Secrets/Variables below. PRs to `main` run CI automatically from the PR branch; the manual "Run workflow" button works once `ci.yml` is on `main` (GitHub requires the file on the default branch).

- The workflow lives in `.github/workflows/ci.yml` (GitHub runs only files in that folder). This folder only points to it.
- Run it by hand: GitHub > Actions tab > select the workflow > Run workflow (`workflow_dispatch`). It also runs automatically on every pull request to `main` (the merge gate); with missing secrets, or on a fork PR, the main job fails red on purpose. No schedule.
- Nothing is tested against console.akeyless.io. UI tests run only against the local Gateway console, with an API key (no MFA). The Gateway itself connects out to Akeyless.

## Names to create in GitHub (names only, never values)

Secrets: `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (tests and script), `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (Gateway), `POSTGRES_PASSWORD`.

Variables: `POSTGRES_DB`, `POSTGRES_USER`, `GATEWAY_TAG` (pinned), `AKEYLESS_ITEM_NAME`.

There is no `GITHUB_USERNAME` variable (the `GITHUB_` prefix is reserved); use the built-in `github.repository_owner`.

## Design decisions in short

Lint job without secrets, then a main job: compose up (Gateway + Postgres), Playwright in the compose container, pytest `checks/`, the Dynamic Secret fetch step, compose down. Missing secrets give a clear "skipped, not passed" notice. Artifacts are kept 7 days: screenshots always, report and traces only on failure. One combined Allure report (UI + `checks/`) is built by `scripts/ci-allure.sh`; typed keys, the DB password and traces are kept out of it. Structure: `ci.yml` stays short and calls two local composite actions: `.github/actions/env` (step: up / checks / down) and `.github/actions/tests` (UI tests); the lab starts once on one runner.
