# CI

Status: PR runs green (latest 50753424300); Pages publish not run yet (runs only after merge to main). It needs the Secrets/Variables below. PRs to `main` run CI automatically from the PR branch; the manual "Run workflow" button works once `ci.yml` is on `main`. The overview is in the repo-root `README.md`, section "CI".

- The workflow lives in `.github/workflows/ci.yml` (GitHub runs only files in that folder). This folder only points to it.
- Run it by hand: GitHub > Actions tab > select the workflow > Run workflow (`workflow_dispatch`). It also runs automatically on every pull request to `main` and on every push to `main`: pull request runs are the merge gate, a push to main runs CI again and publishes; with missing secrets, or on a fork PR, the main job fails red on purpose. No schedule.
- Where to see the report: (1) every run page shows a short pass/fail table (Job Summary); (2) after a merge to `main` the job `publish report` puts the Allure report on GitHub Pages (link in the run's `github-pages` environment and in the publish job summary; the site is public); (3) on a PR only the artifact `allure-report` (7 days) exists. Needs Settings > Pages > Source = GitHub Actions (already set).
- Before anything is uploaded or published, `scripts/ci-secret-scan.sh` checks the files for the secret values (job output `clean`); found = red run, no report, no Pages. The saved lab logs get a second scan, and are masked with the same values and encoded forms (plain, base64, JSON-escaped, URL-encoded). Artifacts: besides `allure-report` there is `allure-results` (1 day, internal hand-off to the `report` job).
- Nothing is tested against console.akeyless.io. UI tests run only against the local Gateway console, with an API key (no MFA). The Gateway itself connects out to Akeyless.

## Names to create in GitHub (names only, never values)

Secrets: `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (tests and script), `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (Gateway), `POSTGRES_PASSWORD`.

Variables: `POSTGRES_DB`, `POSTGRES_USER`, `GATEWAY_TAG` (pinned), `AKEYLESS_ITEM_NAME`.

There is no `GITHUB_USERNAME` variable (the `GITHUB_` prefix is reserved); use the built-in `github.repository_owner`.

## Design decisions in short

Lint job without secrets, then a main job: compose up (Gateway + Postgres), pytest `checks/`, Playwright in a container, compose down (the Dynamic Secret fetch step B11 is not done). Missing secrets give a clear "skipped, not passed" notice. Artifacts are kept 7 days: screenshots always, report and traces only on failure. One combined Allure report (UI + `checks/`) is built by `scripts/ci-allure.sh`; typed keys, the DB password and traces are kept out of it. Structure: `ci.yml` stays short and calls two local composite actions: `.github/actions/env` (step: up / checks / down) and `.github/actions/tests` (UI tests); the lab starts once on one runner.
