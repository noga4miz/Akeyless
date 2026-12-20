# CI

Status: the workflow exists on branch `akeyless/B10-ci-cd`, lint job only so far; the main job is coming in B10.4-B10.6.

- The workflow lives in `.github/workflows/ci.yml` (GitHub runs only files in that folder). This folder only points to it.
- Run it by hand: GitHub > Actions tab > select the workflow > Run workflow (`workflow_dispatch` only, no schedule).
- Nothing is tested against console.akeyless.io. UI tests run only against the local Gateway console, with an API key (no MFA). The Gateway itself connects out to Akeyless.

## Names to create in GitHub (names only, never values)

Secrets: `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (tests and script), `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (Gateway), `POSTGRES_PASSWORD`.

Variables: `POSTGRES_DB`, `POSTGRES_USER`, `GATEWAY_TAG` (pinned), `AKEYLESS_ITEM_NAME`.

There is no `GITHUB_USERNAME` variable (the `GITHUB_` prefix is reserved); use the built-in `github.repository_owner`.

## Design decisions in short

Lint job without secrets, then a main job: compose up (Gateway + Postgres), Playwright in the compose container, pytest `checks/`, the Dynamic Secret fetch step, compose down. Missing secrets give a clear "skipped, not passed" notice. Artifacts are kept 7 days: screenshots always, report and traces only on failure. One combined Allure report (UI + `checks/`) is planned; plugin names TODO: verify, fallback JUnit XML + job summary.
