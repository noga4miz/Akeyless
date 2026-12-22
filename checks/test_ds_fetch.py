"""PIPE-DESIGN-5: the Dynamic Secret can be fetched through the local gateway with the CLI (profile 'reader').

Run:  dynamic-secret/.venv/bin/python -m pytest checks/test_ds_fetch.py -v
Needs: the local gateway running and registered, env AKEYLESS_TEST_FOLDER (process env or .env); the Dynamic Secret name comes from data/lab-objects.json.
A missing variable FAILS the check (no skip). No gateway URL is set: the CLI finds the local gateway by itself.
Only the key NAMES of the answer are checked (--jq-expression keys); the values (user, password) are never read or shown.
Side effect: every fetch makes the gateway create a temporary DB user that expires after its TTL.
"""
import time
from pathlib import Path

import allure
import pytest
from cli_helper import CLI, PROFILES, lab_path, run_logged

EXPECTED_KEYS = ["id", "password", "ttl_in_minutes", "user"]
TRIES, PAUSE = 5, 10   # the gateway may not be registered yet right after start-up


@pytest.fixture
def reader_profile():
    """The CLI reads profiles only from ~/.akeyless/profiles: link ours there for this check and remove the link after."""
    link = Path.home() / ".akeyless/profiles/reader.toml"
    made = not link.exists()
    if made:
        link.parent.mkdir(parents=True, exist_ok=True)
        link.symlink_to(PROFILES / "reader.toml")
    yield
    if made:
        link.unlink()


@allure.title("Dynamic Secret fetch through the local gateway returns the expected keys")
@allure.feature("Akeyless CLI")
@allure.tag("PIPE-DESIGN-5")
def test_dynamic_secret_fetch_through_local_gateway(reader_profile):
    name = lab_path("dynamicSecret")   # folder from AKEYLESS_TEST_FOLDER + name from data/lab-objects.json
    cmd = [CLI, "dynamic-secret", "get-value", "-n", name, "--profile", "reader", "--json", "--jq-expression", "keys"]
    for attempt in range(1, TRIES + 1):
        code, out = run_logged(cmd)
        if code == 0:
            break
        if attempt < TRIES:
            time.sleep(PAUSE)
    assert code == 0, f"fetch failed after {TRIES} tries (exit {code}): {out[:200]}"
    # the CLI prints the key names as a Go list: [id password ttl_in_minutes user]
    assert sorted(out.strip().strip("[]").split()) == EXPECTED_KEYS   # key names only
