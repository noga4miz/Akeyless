# Lab checks

Automated checks for the Gateway, Postgres, the CLI and the SDK script. They create nothing in Akeyless and print no secrets.

```
dynamic-secret/.venv/bin/python -m pip install -r checks/requirements.txt   # once
dynamic-secret/.venv/bin/python -m pytest checks -v
```

- Needs: the lab containers running (`cd docker && docker compose --env-file ../.env up -d`) and the repo-root `.env`.
- A check that cannot run yet shows as SKIPPED. SKIPPED is not a pass. Last run: 16 passed.
- B18: every command a check runs (via `run_logged` in `cli_helper.py`) is an Allure step with attachments `command`, `exit code`, `stdout`, `stderr`, all masked (secret values from `.env`/env and their encoded forms, secret flag values as `***`; value commands such as `get-secret-value` show only lengths). `test_masking.py` proves it with fake values.
- Stages covered: repo hygiene (secrets), compose file, Gateway up and console answers, Gateway resolves `postgres`, DB healthy, only the admin DB user exists (temporary `tmp_*` Dynamic Secret users are ignored), DB password is enforced, CLI list, SDK fetch of the static secret, Dynamic Secret fetch.
