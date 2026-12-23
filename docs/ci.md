# CI (GitHub Actions)

The CI builds the whole lab on one GitHub-hosted Ubuntu runner (Gateway and Postgres in Docker, the Akeyless CLI), runs the checks and the Playwright tests, and publishes an Allure report. Nothing is tested against console.akeyless.io: the UI tests use the local Gateway console with an API key (no MFA). Structure: one YAML per topic.

| File | Role |
|---|---|
| `.github/workflows/ci.yml` | Orchestrator: triggers, permissions, concurrency, calls. |
| `.github/workflows/lint.yml` | Job `lint`: gitleaks (`.gitleaks.toml`) and `scripts/ci-lint.sh` (YAML, Compose, TypeScript types, Python syntax). |
| `.github/workflows/allure.yml` | Reusable: job `report` (build, PR comment, no secrets) and job `publish` (push to `gh-pages` as `runs/<run_id>/`, last 20 kept, scanned first). |
| `.github/workflows/docs-automerge.yml` | Merges a docs-only PR from this repository (not a draft, branch not `demo*`, no label `no-automerge`) once lint is green. |
| `.github/actions/env`, `tests`, `evidence`, `gitleaks` | Composite actions: environment up/down, the tests (pytest `checks/`, then Playwright in the container), secret scan and uploads, gitleaks. |
| `scripts/ci-*.sh` | The logic the actions call. |

**Triggers:** `pull_request` to `main` (the merge gate), `push` to `main` (`paths-ignore`: `**.md`, `docs/**`), and `workflow_dispatch` (input `scope`: all/smart). No schedule.

**Job graph** (read from `ci.yml`): `lint` and `scope` start together; `env and tests` needs `scope` only; `allure` needs `lint` and `env and tests`. GitHub draws the `lint` line close to `env and tests`, but it goes to `allure`.

**Which tests run** (`scripts/ci-scope.sh`; any doubt means all):

| What changed | Scope | What runs |
|---|---|---|
| Only documentation (`*.md`, files under `docs/`) | `none` | `scope` and `lint` only. A docs-only PR is then merged automatically |
| Other code (`pages/`, `utils/`, config, scripts, workflows, `docker/`) | `smoke` | 4 `@smoke` tests (login for restricted and builder, CLI B19.1-1, E2E-1) plus 2 gate tests (`builder-setup`, `cli-canary`) and the Environment checks |
| `playwright-ts/tests/`, `data/`, `package*.json`, push to `main`, manual `all` | `all` | everything |

Demo runs of PR #31 (closed, not merged): docs only (run 51053906049), a code comment (51054127853, smoke), a touched test file (51055532627, all, 68 passed). The positive auto-merge path was proven by PR #33 (run 51061671220).

**Secrets** (names only, set in GitHub > Settings): `AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY` (tests), `AKEYLESS_BUILDER_ACCESS_ID`, `AKEYLESS_BUILDER_ACCESS_KEY` (Gateway), `POSTGRES_PASSWORD`. **Variables:** `AKEYLESS_TEST_FOLDER` (required, no default), `GATEWAY_TAG` (pinned, `latest` is refused), `POSTGRES_DB`, `POSTGRES_USER`; optional `CLUSTER_NAME` (default `ci-lab`). There is no `GITHUB_USERNAME` (reserved prefix); use `github.repository_owner`. On a pull request missing Secrets make the run red; on a manual run or a push they give a "SKIPPED (not passed)" notice.

**Results:** the run page shows a Job Summary table (one row per area: Environment, UI, CLI, E2E, API, Login setup, Total). The Allure report is linked from the `allure-report` environment of the `publish` job: `https://<owner>.github.io/<repo>/runs/<run_id>/` (one-time setting: Settings > Pages > Source = branch `gh-pages`, `/ (root)`). On a PR the `allure-action` also comments with the link. Artifacts (7 days): `ui-screenshots`, `allure-report`; on failure also `playwright-report`, `playwright-traces`, `lab-logs`.

**Secret protection:** before every upload, `scripts/ci-secret-scan.sh` looks for the secret values (plain, base64, JSON, URL-encoded); a hit makes the run red and nothing is published. Before a commit, `.pre-commit-config.yaml` runs gitleaks (run once `pip install pre-commit && pre-commit install`; needs Docker). The `lint` job scans the whole history with the same config.

**Environment checks** (pytest `checks/`) run on the runner, not in a container, on purpose. `dynamic-secret/fetch_secret.py` is local only; CI runs the equivalent check `checks/test_ds_fetch.py`.

A step-by-step tour with pictures of an older reference run: `docs/ci-walkthrough.html`. Evidence index: `docs/evidence/README.md`.
