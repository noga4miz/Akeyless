# Lab checks

Automated checks for the Gateway, Postgres, the CLI and the SDK script. They create no permanent items in Akeyless (a Dynamic Secret fetch creates one temporary database user that expires after the TTL) and print no secrets. They run on the host or on the CI runner, NOT inside a container (intentional: they inspect the containers from outside, for example with `docker ps`).

```
dynamic-secret/.venv/bin/python -m pip install -r checks/requirements.txt   # once
dynamic-secret/.venv/bin/python -m pytest checks -v
```

- Needs: the lab containers running (`cd docker && docker compose --env-file ../.env up -d`) and the repo-root `.env`.
- A missing prerequisite makes a check FAIL (nothing is skipped). Last run: 22 passed.
- Every test has a plain-language Allure title (what it must do) and shows its evidence inside: the masked command and result, or an attachment naming what was inspected. `test_docker_ps_shows_all_lab_containers_up` starts a short-lived Playwright container (`--name akeyless-lab-playwright-check`), shows the `docker ps` output for Gateway, Postgres and Playwright, and removes it.
- B18: every command a check runs (via `run_logged` in `cli_helper.py`) is an Allure step with attachments `command`, `exit code`, `stdout`, `stderr`, all masked (secret values from `.env`/env and their encoded forms, secret flag values as `***`; value commands such as `get-secret-value` show only lengths). `test_masking.py` proves it with fake values.
- Stages covered: repo hygiene (secrets), compose file, Gateway up and console answers, Gateway resolves `postgres`, DB healthy, only the admin DB user exists (temporary `tmp_*` Dynamic Secret users are ignored), DB password is enforced, the CLI is installed (preflight), Dynamic Secret `get-value` through the local Gateway (`test_ds_fetch.py`; it makes one temporary DB user per fetch). The older checks `CLI list` and `SDK fetch of the static secret` were deleted (they called akeyless.io; see the journal, PIPE-DESIGN).
