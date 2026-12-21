"""Checks for the Akeyless lab (Gateway + Postgres + CLI + SDK script).

Run:  dynamic-secret/.venv/bin/python -m pytest checks -v
Safe by design: nothing is created in Akeyless, nothing secret is printed.
A check that cannot run yet (for example the Dynamic Secret) is SKIPPED, never "passed".
"""
import json
import os
import re
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
NET = "akeyless-lab-net"


def load_env():
    """Read the repo-root .env into a dict (values stay in memory, never printed)."""
    env = {}
    for line in (ROOT / ".env").read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"\'')   # values may be quoted
    return env


ENV = load_env()
# Our workspace folder in Akeyless: taken from AKEYLESS_ITEM_NAME in .env (no personal name hard-coded).
PATH = os.path.dirname(ENV["AKEYLESS_ITEM_NAME"])
DYNAMIC_ITEM = f"{PATH}/lab-postgres-dynamic"  # real name created in the account
PY = ROOT / "dynamic-secret/.venv/bin/python"  # the venv that has the SDK
# Values that must never appear in files or output: every .env value whose NAME ends with KEY, PASSWORD or SECRET
# (not names that merely contain "KEY", like AKEYLESS_ITEM_NAME, which is just a path).
SECRET_VALUES = [v for k, v in ENV.items() if v and len(v) >= 8 and re.search("(KEY|PASSWORD|SECRET)$", k)]


def run(cmd, extra_env=None, timeout=120):
    """Run a command, return (exit code, stdout+stderr). One helper for every check."""
    # AKEYLESS_CLI_NON_INTERACTIVE: on a machine with no ~/.akeyless (CI runner) any CLI call starts a first-use wizard
    env = {**os.environ, "AKEYLESS_CLI_NON_INTERACTIVE": "true", **(extra_env or {})}
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, cwd=ROOT, env=env)
    return p.returncode, p.stdout + p.stderr


def psql(user, password, sql):
    """Run SQL from ANOTHER container on the lab network (inside the DB container, local logins ignore passwords)."""
    return run(["docker", "run", "--rm", "--network", NET, "-e", "PGPASSWORD",
                "postgres:16", "psql", "-h", "postgres", "-U", user, "-d", ENV["POSTGRES_DB"], "-tAc", sql],
               extra_env={"PGPASSWORD": password})


# ---------- Repo hygiene ----------
def test_env_file_is_git_ignored():
    code, _ = run(["git", "check-ignore", ".env"])
    assert code == 0


def test_no_secret_values_in_files_of_this_branch():
    """None of the secret values from .env may appear in any file that git would commit."""
    _, changed = run(["git", "diff", "--name-only", "main"])
    _, new = run(["git", "ls-files", "--others", "--exclude-standard"])
    skip = (".claude/", ".vscode/", ".pdf", ".pptx", ".venv/")
    files = [f for f in (changed + new).splitlines() if f and not any(s in f for s in skip)]
    leaks = [f for f in files if (ROOT / f).is_file()
             and any(s in (ROOT / f).read_text(errors="ignore") for s in SECRET_VALUES)]
    assert not leaks, f"secret value found in: {leaks}"   # only file names are printed


def test_compose_file_is_valid():
    code, out = run(["docker", "compose", "-f", "docker/docker-compose.yml", "--env-file", ".env", "config", "-q"])
    assert code == 0, out[:300]


def test_playwright_container_matches_package_version():
    """B7: the image tag must equal the @playwright/test version, and the service must sit in profile 'tests'."""
    compose = (ROOT / "docker/docker-compose.yml").read_text()
    version = json.loads((ROOT / "playwright-ts/package.json").read_text())["devDependencies"]["@playwright/test"]
    assert f"mcr.microsoft.com/playwright:v{version}-" in compose
    # "config --services" only lists service names (no values, no containers started)
    code, out = run(["docker", "compose", "-f", "docker/docker-compose.yml", "--env-file", ".env",
                     "--profile", "tests", "config", "--services"])
    assert code == 0 and "playwright" in out.split()
    for f in ["auth/login.setup.ts", "auth/paths.ts", "pages/LoginPage.ts", "playwright.config.ts"]:
        assert (ROOT / "playwright-ts" / f).is_file(), f


# ---------- Akeyless CLI (B10.15: installed by scripts/install-akeyless-cli.sh into .tools/) ----------
def test_cli_is_installed_with_the_pinned_version():
    """The repo-local CLI exists and its version equals CLI_VERSION in the install script (single source of the pin)."""
    pinned = re.search(r'^CLI_VERSION="([^"]+)"', (ROOT / "scripts/install-akeyless-cli.sh").read_text(), re.M).group(1)
    cli = ROOT / ".tools/bin/akeyless"
    assert cli.is_file(), "run: bash scripts/install-akeyless-cli.sh"
    code, out = run([str(cli), "--version"])
    print("CLI version output:", out.strip())   # logged on purpose: the version is not a secret
    assert code == 0 and re.match(rf"Version: {re.escape(pinned)}(\.|$)", out.strip()), out


@pytest.mark.parametrize("profile", ["reader", "builder"])
def test_cli_profile_files_exist(profile):
    """The install script made one profile per user; only the file names are checked, never the content."""
    f = ROOT / ".tools/profiles" / f"{profile}.toml"
    assert f.is_file(), f"profile {profile} missing: check the credentials in .env and run scripts/install-akeyless-cli.sh"


# ---------- Gateway ----------
@pytest.mark.parametrize("name", ["akeyless-lab-gateway", "akeyless-lab-postgres"])
def test_container_is_running(name):
    _, out = run(["docker", "inspect", "-f", "{{.State.Status}}", name])
    assert out.strip() == "running"


def test_gateway_console_answers():
    _, out = run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "http://localhost:8000/console"])
    assert out.strip() in {"200", "301", "302", "307"}


def test_gateway_resolves_postgres_by_name():
    code, out = run(["docker", "exec", "akeyless-lab-gateway", "getent", "hosts", "postgres"])
    assert code == 0 and "postgres" in out


# ---------- Postgres ----------
def test_postgres_is_healthy():
    _, out = run(["docker", "inspect", "-f", "{{.State.Health.Status}}", "akeyless-lab-postgres"])
    assert out.strip() == "healthy"


def test_only_the_admin_db_user_exists():
    # Dynamic Secret users are named tmp_* and live only for the TTL (2m), so they are not counted.
    _, out = run(["docker", "exec", "akeyless-lab-postgres", "sh", "-c",
                  "psql -U \"$POSTGRES_USER\" -d \"$POSTGRES_DB\" -tAc \"select rolname from pg_roles where rolname !~ '^pg_' and rolname !~ '^tmp_'\""])
    assert out.split() == [ENV["POSTGRES_USER"]]


@pytest.mark.parametrize("use_right_password", [True, False], ids=["right-password", "wrong-password"])
def test_db_password_is_checked(use_right_password):
    # The parameter is only a True/False flag: Allure stores parameter values in its result files,
    # so the real password must never be a parameter. It is picked here, inside the test.
    password = ENV["POSTGRES_PASSWORD"] if use_right_password else "wrong-password-on-purpose"
    code, _ = psql(ENV["POSTGRES_USER"], password, "select 1")
    assert (code == 0) is use_right_password   # no f-string: the message cannot carry the password


def test_sample_table_has_rows():
    code, out = psql(ENV["POSTGRES_USER"], ENV["POSTGRES_PASSWORD"], "select count(*) from lab_items")
    assert code == 0 and int(out.strip()) >= 1


# ---------- CLI and SDK (restricted API key from task 2) ----------
def test_cli_can_list_my_items():
    code, out = run(["akeyless", "list-items", "--path", PATH, "--profile", "default"])
    assert code == 0 and "MySecret" in out


def test_sdk_script_fetches_static_secret_without_printing_it():
    code, out = run([str(PY), "dynamic-secret/fetch_secret.py", f"{PATH}/MySecret", "--type", "static"])
    assert code == 0 and out.startswith("ok"), out[:200]
    assert not any(s in out for s in SECRET_VALUES)


# ---------- Dynamic Secret (needs the Target + Dynamic Secret created in the console) ----------
def test_dynamic_secret_fetch_returns_a_temporary_user():
    code, _ = run(["akeyless", "describe-item", "--name", DYNAMIC_ITEM, "--profile", "default"])
    if code != 0:
        pytest.skip("Dynamic Secret not created yet (or not visible to the restricted API key)")
    code, out = run([str(PY), "dynamic-secret/fetch_secret.py", DYNAMIC_ITEM, "--type", "dynamic"])
    assert code == 0 and out.startswith("ok"), out[:200]
