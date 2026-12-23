# Akeyless

Akeyless technical assignment (Automation & QA). A local lab: an Akeyless Gateway and a Postgres database in Docker, a Python script that fetches secrets, a Playwright (TypeScript) test project, and pytest lab checks. Everything is in English. Real credentials are never in this repo.

## Structure

| Path | What it is | Details |
|---|---|---|
| `docker/` | `docker-compose.yml`: Gateway (task 3), Postgres (task 4), Playwright test container (profile `tests`) | `docker/README.md` |
| `dynamic-secret/` | `fetch_secret.py`: fetches a static or dynamic secret with an API Key (task 4). Local only | `dynamic-secret/README.md` |
| `playwright-ts/` | Playwright tests (task 5): UI, CLI, E2E and REST API | `playwright-ts/README.md`, `docs/test-catalog.md` |
| `checks/` | pytest lab checks (Gateway, DB, CLI, repo hygiene) | `checks/README.md` |
| `data/akeyless-users.json` | The two test users (API Key + Access Role), env variable names only | |
| `scripts/`, `.github/` | CI scripts, workflows and actions | `docs/ci.md` |
| `docs/` | Lab journal, test catalog, CI docs, evidence, two HTML walkthroughs | `docs/lab-journal.md`, `docs/evidence/README.md` |

## Setup and run

Credentials: copy `.env.example` (repo root) and `docker/.env.example` to `.env` files and put the real values there; `.env` is git-ignored. Never print or commit keys.

Requirements files: `checks/requirements.txt` and `dynamic-secret/requirements.txt` are the Python side (pytest, the Akeyless SDK); `playwright-ts/package.json` is the Playwright side (`npm ci`). The Akeyless CLI is not a Python or npm package: `scripts/install-akeyless-cli.sh` installs a pinned CLI into `.tools/` and creates the `reader` and `builder` profiles from `.env`; CI and `docker/Dockerfile.tests` use the same pin.

    cd docker && docker compose --env-file ../.env up -d        # Gateway + Postgres; console http://localhost:8000/console (Access Key tab)
    bash scripts/install-akeyless-cli.sh                        # CLI + profiles (once)
    python3 -m venv dynamic-secret/.venv && dynamic-secret/.venv/bin/pip install -r dynamic-secret/requirements.txt -r checks/requirements.txt
    dynamic-secret/.venv/bin/python -m pytest checks -v         # lab checks (host or CI runner, not in a container)
    dynamic-secret/.venv/bin/python dynamic-secret/fetch_secret.py "/path/to/item"
    cd playwright-ts && npm ci && npx playwright install chromium && npx playwright test

Playwright in a container (as CI does), from `docker/`: `docker compose --env-file ../.env --profile tests run --rm playwright`. More commands, auth and limits: `playwright-ts/README.md`.

## Notes

- The tests run against the local Gateway console (API-key login, no 2FA), not console.akeyless.io. The assignment text says "SaaS console"; `BASE_URL` is a parameter. Whether console.akeyless.io accepts API-key login: TODO: verify.
- A skipped test is never a pass: missing keys or prerequisites fail with a clear message. No test needs an admin key.
- Local only (not run by CI): `fetch_secret.py` (CI runs the equivalent `checks/test_ds_fetch.py`), `npm run test:headed`, `npm run test:fail-demo`, and the manual console work of tasks 1 and 2.
- Which tests the PDF required: see `playwright-ts/README.md`.
- Presentation decks are local only (`docs/presentations/*.pptx` is git-ignored).
