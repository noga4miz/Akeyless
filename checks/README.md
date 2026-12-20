# Lab checks

Automated checks for the Gateway, Postgres, the CLI and the SDK script. They create nothing in Akeyless and print no secrets.

```
dynamic-secret/.venv/bin/python -m pip install -r checks/requirements.txt   # once
dynamic-secret/.venv/bin/python -m pytest checks -v
```

- Needs: the lab containers running (`cd docker && docker compose --env-file ../.env up -d`) and the repo-root `.env`.
- A check that cannot run yet shows as SKIPPED. SKIPPED is not a pass. Last run: 16 passed.
- Stages covered: repo hygiene (secrets), compose file, Gateway up and console answers, Gateway resolves `postgres`, DB healthy, only the admin DB user exists (temporary `tmp_*` Dynamic Secret users are ignored), DB password is enforced, CLI list, SDK fetch of the static secret, Dynamic Secret fetch.
