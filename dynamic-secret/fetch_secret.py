"""Fetch a static or dynamic secret from Akeyless and print ONLY safe info.

Never prints the secret value, the token or the password.
Usage:  python fetch_secret.py [ITEM] [--type auto|static|dynamic]
Without ITEM the static secret in AKEYLESS_TEST_FOLDER (name from data/lab-objects.json) is used.
"""
import argparse
import json
import os
import sys
from pathlib import Path

import akeyless
from akeyless.rest import ApiException
from dotenv import load_dotenv

# Explicit path: the .env lives in the repo root, one folder above this script.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

DEFAULT_URL = "https://api.akeyless.io"  # public SaaS API (docs default)


def get_api():
    """Build the API client. AKEYLESS_API_URL lets you point to a local gateway."""
    url = os.environ.get("AKEYLESS_API_URL") or DEFAULT_URL
    return akeyless.V2Api(akeyless.ApiClient(akeyless.Configuration(host=url)))


def authenticate(api):
    """Log in with the API key (access id + access key) and return a token."""
    body = akeyless.Auth(
        access_id=os.environ["AKEYLESS_ACCESS_ID"],
        access_key=os.environ["AKEYLESS_ACCESS_KEY"],
        access_type="access_key",
    )
    return api.auth(body).token


def detect_type(api, token, name):
    """Ask Akeyless what the item is. Falls back to 'static' if we may not describe it."""
    try:
        item = api.describe_item(akeyless.DescribeItem(name=name, token=token))
    except ApiException:
        return "static"
    # TODO: verify the exact item_type strings; we only look for the word "dynamic".
    return "dynamic" if "dynamic" in (item.item_type or "").lower() else "static"


def fetch_static(api, token, name):
    """Static secret: the response is a dict {secret name: value}."""
    value = api.get_secret_value(akeyless.GetSecretValue(names=[name], token=token))[name]
    try:
        parsed = json.loads(value)
    except (TypeError, ValueError):
        return f"value is plain text, length={len(str(value))}"
    if isinstance(parsed, dict):
        return f"json keys={sorted(parsed)}"
    return "value is json, not an object"


def fetch_dynamic(api, token, name):
    """Dynamic secret: a fresh temporary user. Show the username and password length only."""
    res = api.get_dynamic_secret_value(akeyless.GetDynamicSecretValue(name=name, token=token))
    # TODO: verify the field names for PostgreSQL ("user"/"username", "password").
    user = res.get("user") or res.get("username")
    return f"keys={sorted(res)} username={user} password_length={len(str(res.get('password', '')))}"


def default_item():
    """AKEYLESS_TEST_FOLDER (required) + the static secret name from data/lab-objects.json."""
    folder = os.environ.get("AKEYLESS_TEST_FOLDER")
    if not folder:
        sys.exit("error: give an item name or set AKEYLESS_TEST_FOLDER (see .env.example)")
    names = json.loads((Path(__file__).resolve().parent.parent / "data/lab-objects.json").read_text())
    return folder.rstrip("/") + "/" + names["staticSecret"]


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("item", nargs="?", default=None,
                        help="item name (default: AKEYLESS_TEST_FOLDER + staticSecret from data/lab-objects.json)")
    parser.add_argument("--type", choices=["auto", "static", "dynamic"], default="auto")
    args = parser.parse_args()
    args.item = args.item or default_item()

    api = get_api()
    try:
        token = authenticate(api)
        kind = args.type if args.type != "auto" else detect_type(api, token, args.item)
        fetch = fetch_dynamic if kind == "dynamic" else fetch_static
        print(f"ok type={kind} item={args.item} {fetch(api, token, args.item)}")
    except ApiException as e:
        # Print status and the server's error text only (it holds no secrets).
        print(f"FAILED status={e.status} body={e.body}")
        sys.exit(1)


if __name__ == "__main__":
    main()
