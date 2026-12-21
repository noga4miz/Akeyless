# CI

Status: PR runs green (latest 50753424300); Pages publish not run yet (runs only after merge to main). It needs the Secrets/Variables below. PRs to `main` run CI automatically from the PR branch; the manual "Run workflow" button works once `ci.yml` is on `main`. The overview is in the repo-root `README.md`, section "CI".

- The workflow lives in `.github/workflows/ci.yml` (GitHub runs only files in that folder). This folder only points to it.
- Run it by hand: GitHub > Actions tab > select the workflow > Run workflow (`workflow_dispatch`). It also runs automatically on every pull request to `main` and on every push to `main`: pull request runs are the merge gate, a push to main runs CI again and publishes; with missing secrets, or on a fork PR, the main job fails red on purpose. No schedule.
- Where to see the report: (1) every run page shows a short pass/fail table (Job Summary); (2) the Allure report: the "button" is the `github-pages` link shown on the run page in the `publish report` job box (and in the Job Summary); it opens the full HTML report on GitHub Pages (public site, one site, the newest run overwrites it); (3) on a PR the official `allure-framework/allure-action` also posts a PR comment (summary table + link to the report); the artifact `allure-report` (7 days) is the backup. Today the `github-pages` environment allows deploys only from `main`, so on a PR the publish job is refused (it is `continue-on-error` there, so the PR stays green) until Settings > Environments > github-pages > Deployment branches and tags is changed to also allow the PR branch (or `All branches`). Needs Settings > Pages > Source = GitHub Actions (already set).
- Before anything is uploaded or published, `scripts/ci-secret-scan.sh` checks the files for the secret values (job output `clean`); found = red run, no report, no Pages. The saved lab logs get a second scan, and are masked with the same values and encoded forms (plain, base64, JSON-escaped, URL-encoded). Artifacts: besides `allure-report` there is `allure-results` (1 day, internal hand-off to the `report` job).
- Nothing is tested against console.akeyless.io. UI tests run only against the local Gateway console, with an API key (no MFA). The Gateway itself connects out to Akeyless.

## Names to create in GitHub (names only, never values)

Secrets: `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (tests and script), `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (Gateway), `POSTGRES_PASSWORD`.

Variables: `POSTGRES_DB`, `POSTGRES_USER`, `GATEWAY_TAG` (pinned), `AKEYLESS_ITEM_NAME`.

There is no `GITHUB_USERNAME` variable (the `GITHUB_` prefix is reserved); use the built-in `github.repository_owner`.

## Design decisions in short

Lint job without secrets, then a main job: compose up (Gateway + Postgres), pytest `checks/`, Playwright in a container, compose down (the Dynamic Secret fetch step B11 is not done). Missing secrets give a clear "skipped, not passed" notice. Artifacts are kept 7 days: screenshots always, report and traces only on failure. One combined Allure report (UI + `checks/`) is built by `scripts/ci-allure.sh`; typed keys, the DB password and traces are kept out of it. Structure: the Allure part (build, PR comment, publish) is its own reusable workflow `.github/workflows/allure-report.yml`, called by the `report` job of `ci.yml` (no secrets passed). `ci.yml` stays short and calls two local composite actions: `.github/actions/env` (step: up / checks / down) and `.github/actions/tests` (UI tests); the lab starts once on one runner.

Secret protection before commit: `.pre-commit-config.yaml` runs gitleaks (pinned v8.30.1, Docker) on the staged changes at `git commit`; the `lint` job runs the same config over the whole history with `scripts/ci-gitleaks.sh`. Rules are in `.gitleaks.toml`. The runtime artifact scan (`ci-secret-scan.sh`) is a separate layer.
