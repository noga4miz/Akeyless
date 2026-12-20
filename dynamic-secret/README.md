# dynamic-secret (task 4b)

Small script that logs in to Akeyless with an API key and fetches a static or a dynamic secret.
It prints only `ok` and safe info (key names, username, password length). Never the value.

Setup (from this folder):

    python3 -m venv .venv && .venv/bin/pip install -r requirements.txt

Credentials come from the repo-root `.env` (see `../.env.example`):
`AKEYLESS_ACCESS_ID`, `AKEYLESS_ACCESS_KEY`, optional `AKEYLESS_API_URL`, `AKEYLESS_ITEM_NAME`.

Run:

    .venv/bin/python fetch_secret.py "/path/to/item"            # type detected automatically
    .venv/bin/python fetch_secret.py "/path/to/item" --type dynamic

Without a parameter the item name is taken from `AKEYLESS_ITEM_NAME`.
`AKEYLESS_API_URL` empty = public `https://api.akeyless.io`; set it to use a local gateway.
