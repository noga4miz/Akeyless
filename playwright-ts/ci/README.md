# CI

Status: PR runs green (latest verified 50756134220); the per-run gh-pages report (`8e6acbc`) has no run result yet. It needs the Secrets/Variables below. PRs to `main` run CI automatically from the PR branch; the manual "Run workflow" button works once `ci.yml` is on `main`. The overview is in the repo-root `README.md`, section "CI".

- The workflow lives in `.github/workflows/ci.yml` (GitHub runs only files in that folder). This folder only points to it.
- Run it by hand: GitHub > Actions tab > select the workflow > Run workflow (`workflow_dispatch`). It also runs automatically on every pull request to `main` and on every push to `main`: pull request runs are the merge gate, a push to main runs CI again and publishes; with missing secrets, or on a fork PR, the `env and tests` job fails red on purpose. No schedule.
- Where to see the report: (1) every run page shows a short pass/fail table (Job Summary); (2) the Allure report, one per run (like a Jenkins build): the "button" is the `allure-report` environment link on the run page in the `publish report` job box (job of `allure-report.yml`), and the first line of that job's Job Summary. It opens `https://<owner>.github.io/<repo>/runs/<run_id>/`. The site root lists the last 20 runs (newest first, with a "latest" link); older run folders are deleted by `scripts/ci-pages-publish.sh`, but they stay in the `gh-pages` git history, so that branch only grows (squash or recreate it if it gets big). The reports are on the `gh-pages` branch (public site); (3) on a PR the official `allure-framework/allure-action` also posts a PR comment (summary table + link to this run's report); the artifact `allure-report` (7 days) is the backup. Publishing is skipped for fork PRs (read-only token). The built report is secret-scanned right before it is pushed. The default Workflow permissions in Settings can stay read-only: only the publish job asks for `contents: write`. One-time Settings: the branch `gh-pages` appears only after the FIRST publish run; then Settings > Pages > Source = "Deploy from a branch", branch `gh-pages`, folder `/ (root)`, Save (until then the old "GitHub Actions" source stays; the links work after the switch).
- Before anything is uploaded or published, `scripts/ci-secret-scan.sh` checks the files for the secret values (job output `clean`); found = red run, no report, nothing published. The saved lab logs get a second scan, and are masked with the same values and encoded forms (plain, base64, JSON-escaped, URL-encoded). Artifacts: besides `allure-report` there is `allure-results` (1 day, internal hand-off to the report job).
- Nothing is tested against console.akeyless.io. UI tests run only against the local Gateway console, with an API key (no MFA). The Gateway itself connects out to Akeyless.

## Names to create in GitHub (names only, never values)

Secrets: `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (tests and script), `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (Gateway), `POSTGRES_PASSWORD`.

Variables: `POSTGRES_DB`, `POSTGRES_USER`, `GATEWAY_TAG` (pinned), `AKEYLESS_ITEM_NAME`.

There is no `GITHUB_USERNAME` variable (the `GITHUB_` prefix is reserved); use the built-in `github.repository_owner`.

## Design decisions in short

Lint job without secrets, then the `env and tests` job: compose up (Gateway + Postgres), pytest `checks/`, Playwright in a container, compose down (the Dynamic Secret fetch step B11 is not done). Missing secrets give a clear "skipped, not passed" notice. Artifacts are kept 7 days: screenshots always, report and traces only on failure. One combined Allure report (UI + `checks/`) is built by `scripts/ci-allure.sh`; typed keys, the DB password and traces are kept out of it. Structure: the Allure part (build, PR comment, scan + publish to gh-pages) is its own reusable workflow `.github/workflows/allure-report.yml`, called by the `allure report` job of `ci.yml` (it passes only the five secrets, used by the report scan step). `ci.yml` stays short and calls two local composite actions: `.github/actions/env` (step: up / checks / down) and `.github/actions/tests` (UI tests); the lab starts once on one runner.

Secret protection before commit: `.pre-commit-config.yaml` runs gitleaks (pinned v8.30.1, Docker) on the staged changes at `git commit`; the `lint` job runs the same config over the whole history with `scripts/ci-gitleaks.sh`. Rules are in `.gitleaks.toml`. The runtime artifact scan (`ci-secret-scan.sh`) is a separate layer.
