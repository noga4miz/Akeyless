# dynamic-secret (task 4b)

Small script that logs in to Akeyless with an API key and fetches a static or a dynamic secret.
Run it locally only: CI does not run this script; CI runs the equivalent pytest check `checks/test_ds_fetch.py` (PDF task 4b).
It prints only `ok` and safe info (key names, username, password length). Never the value.

Setup (from this folder):

    python3 -m venv .venv && .venv/bin/pip install -r requirements.txt

Credentials come from the repo-root `.env` (see `../.env.example`):
`AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY`, optional `AKEYLESS_API_URL`, `AKEYLESS_TEST_FOLDER` (only needed when no item name is given).

Run:

    .venv/bin/python fetch_secret.py "/path/to/item"            # type detected automatically
    .venv/bin/python fetch_secret.py "/path/to/item" --type dynamic

Without a parameter the item is `AKEYLESS_TEST_FOLDER` + the static secret name from `../data/lab-objects.json`.
`AKEYLESS_API_URL` empty = public `https://api.akeyless.io`; set it to use a local gateway.

## Current status (2026-12-20)

Done (2026-12-20): the builder created the Dynamic Secret `lab-postgres-dynamic` (user-ttl 2m). `fetch_secret.py --type dynamic` with the reader key printed the key names `id, password, ttl_in_minutes, user` and a password length of 16 (values never printed). The temporary user read `lab_items` (3 rows), could not INSERT, and was gone after the TTL. Earlier errors (401, then 403) came from the Gateway identity being the reader; see `docs/lab-journal.md` (B5a final) and `docs/evidence/dynamic-secret-run.md`.
