"""Checks for the Akeyless lab (Gateway + Postgres + CLI + SDK script).

Run:  dynamic-secret/.venv/bin/python -m pytest checks -v
Safe by design: nothing is created in Akeyless, nothing secret is printed.
A missing prerequisite (CLI, profile, container) makes a check FAIL; nothing is skipped.
"""
import json
import os
import re

import allure
import pytest

from cli_helper import CLI, PROFILES, ROOT, load_env, pinned_version, run_logged, secret_values

NET = "akeyless-lab-net"
COMPOSE = ["docker", "compose", "-f", "docker/docker-compose.yml", "--env-file", ".env"]
# Lab containers by name -> their role. One mapping drives the docker ps check (no copy-pasted assertions).
# The Playwright container is not long-running: the check starts a short-lived one under this name (see the test).
PW_CHECK_NAME = "akeyless-lab-playwright-check"
LAB_CONTAINERS = {
    "akeyless-lab-gateway": "Akeyless Gateway",
    "akeyless-lab-postgres": "Postgres database",
    PW_CHECK_NAME: "Playwright test container",
}


ENV = load_env()   # one reader for .env (cli_helper); {} when the file is missing
# Values that must never appear in files or output: the ONE rule set lives in cli_helper.secret_values().
SECRET_VALUES = secret_values()


def run(cmd, extra_env=None, timeout=120):
    """Run a command, return (exit code, stdout+stderr). Every check uses it, so every command shows up masked in Allure."""
    return run_logged(cmd, extra_env, timeout)


def meta(title, story, description):
    """Allure metadata shared by every check here: a plain-language title (what the test must do), story and description."""
    def apply(fn):
        for deco in (allure.title(title), allure.feature("Environment"), allure.story(story), allure.description(description)):
            fn = deco(fn)
        return fn
    return apply


def evidence(name, text):
    """Attach what a file-based check looked at (names/paths and the verdict only, never values)."""
    allure.attach(text, name, allure.attachment_type.TEXT)


def psql(user, password, sql):
    """Run SQL from ANOTHER container on the lab network (inside the DB container, local logins ignore passwords)."""
    return run(["docker", "run", "--rm", "--network", NET, "-e", "PGPASSWORD",
                "postgres:16", "psql", "-h", "postgres", "-U", user, "-d", ENV["POSTGRES_DB"], "-tAc", sql],
               extra_env={"PGPASSWORD": password})


# ---------- Repo hygiene ----------
@meta("The .env file with the secrets is ignored by git (it can never be committed)", "Repo hygiene",
      "Runs `git check-ignore .env`: exit code 0 means git ignores the file, so the secrets cannot be committed.")
def test_env_file_is_git_ignored():
    code, out = run(["git", "check-ignore", ".env"])
    evidence("result", f"exit code {code} (0 = ignored); git prints: {out.strip() or '(nothing)'}")
    assert code == 0


@meta("No secret value from .env appears in any file that git would commit", "Repo hygiene",
      "Lists the files changed against main plus new untracked files, searches each for the secret values from .env. Only file names are reported.")
def test_no_secret_values_in_files_of_this_branch():
    """None of the secret values from .env may appear in any file that git would commit."""
    _, changed = run(["git", "diff", "--name-only", "main"])
    _, new = run(["git", "ls-files", "--others", "--exclude-standard"])
    skip = (".claude/", ".vscode/", ".pdf", ".pptx", ".venv/")
    files = [f for f in (changed + new).splitlines() if f and not any(s in f for s in skip)]
    leaks = [f for f in files if (ROOT / f).is_file()
             and any(s in (ROOT / f).read_text(errors="ignore") for s in SECRET_VALUES)]
    evidence("files searched", f"{len(files)} files searched, {len(SECRET_VALUES)} secret values looked for (values not shown)\n"
             f"files with a leak: {leaks or 'none'}")
    assert not leaks, f"secret value found in: {leaks}"   # only file names are printed


@meta("The Docker Compose file is valid", "Docker",
      "Runs `docker compose config -q`: exit code 0 means the file parses and every variable resolves.")
def test_compose_file_is_valid():
    code, out = run([*COMPOSE, "config", "-q"])
    assert code == 0, out[:300]


@meta("The Playwright image version equals the @playwright/test version in package.json", "Docker",
      "Reads package.json, Dockerfile.tests and the compose file, then asks compose for the services of profile 'tests'.")
def test_playwright_container_matches_package_version():
    """B7: the image tag must equal the @playwright/test version, and the service must sit in profile 'tests'."""
    compose = (ROOT / "docker/docker-compose.yml").read_text()
    version = json.loads((ROOT / "playwright-ts/package.json").read_text())["devDependencies"]["@playwright/test"]
    # B15: the image is built from docker/Dockerfile.tests, so the official tag is in its FROM line
    dockerfile = (ROOT / "docker/Dockerfile.tests").read_text()
    evidence("versions", f"@playwright/test in package.json: {version}\nexpected FROM line in docker/Dockerfile.tests: "
             f"mcr.microsoft.com/playwright:v{version}-...\nexpected image tag in the compose file: akeyless-lab-playwright:v{version}-...")
    assert f"FROM mcr.microsoft.com/playwright:v{version}-" in dockerfile
    assert f"akeyless-lab-playwright:v{version}-" in compose
    # "config --services" only lists service names (no values, no containers started)
    code, out = run([*COMPOSE, "--profile", "tests", "config", "--services"])
    assert code == 0 and "playwright" in out.split()
    files = ["utils/users.ts", "tests/fixtures.ts", "pages/LoginPage.ts", "playwright.config.ts"]
    evidence("project files", "\n".join(f"{'exists ' if (ROOT / 'playwright-ts' / f).is_file() else 'MISSING'} playwright-ts/{f}" for f in files))
    for f in files:
        assert (ROOT / "playwright-ts" / f).is_file(), f


# ---------- Akeyless CLI (B10.15: installed by scripts/install-akeyless-cli.sh into .tools/) ----------
@meta("The Akeyless CLI version equals the version pinned in the install script", "Akeyless CLI",
      "Runs `akeyless --version` and compares it with CLI_VERSION in scripts/install-akeyless-cli.sh.")
def test_cli_is_installed_with_the_pinned_version():
    """The repo-local CLI exists and its version equals CLI_VERSION in the install script (single source of the pin)."""
    pinned = pinned_version()
    assert CLI.is_file(), "run: bash scripts/install-akeyless-cli.sh"
    code, out = run([str(CLI), "--version"])
    print("CLI version output:", out.strip())   # logged on purpose: the version is not a secret
    assert code == 0 and re.match(rf"Version: {re.escape(pinned)}(\.|$)", out.strip()), out


@pytest.mark.parametrize("profile", ["reader", "builder"])
@meta("The CLI profile file exists for the user {profile}", "Akeyless CLI",
      "The install script makes one profile file per user; only the file name is checked, never its content.")
def test_cli_profile_files_exist(profile):
    """The install script made one profile per user; only the file names are checked, never the content."""
    f = PROFILES / f"{profile}.toml"
    evidence("profile file", f"tools profiles/{f.name}: {'exists' if f.is_file() else 'MISSING'} (content never read)")
    assert f.is_file(), f"profile {profile} missing: check the credentials in .env and run scripts/install-akeyless-cli.sh"


# ---------- Gateway ----------
@pytest.mark.parametrize("name", ["akeyless-lab-gateway", "akeyless-lab-postgres"])
@meta("The container {name} is running", "Docker",
      "Runs `docker inspect -f {{.State.Status}}` on the container; the answer must be 'running'.")
def test_container_is_running(name):
    _, out = run(["docker", "inspect", "-f", "{{.State.Status}}", name])
    assert out.strip() == "running"


@meta("docker ps shows the Gateway, Postgres and a Playwright container up", "Docker",
      "Starts a short-lived Playwright container from the lab image (`compose --profile tests run -d`, command sleep), "
      "runs `docker ps`, asserts every container of the lab mapping is Up (Postgres also healthy), runs `node --version` inside "
      "the Playwright container, then removes it. The Playwright service is not long-running, so it is started for this check only. "
      "A missing container fails the check.")
def test_docker_ps_shows_all_lab_containers_up():
    # HOST_UID/HOST_GID like scripts/ci-tests.sh, so the container user matches the mounted folder
    ids = {"HOST_UID": str(os.getuid()), "HOST_GID": str(os.getgid())}
    run(["docker", "rm", "-f", PW_CHECK_NAME])   # clean a leftover of an earlier aborted run
    try:
        code, out = run([*COMPOSE, "--profile", "tests", "run", "-d", "--rm", "--no-deps", "--name", PW_CHECK_NAME,
                         "playwright", "sleep", "120"], extra_env=ids, timeout=600)
        assert code == 0, f"could not start the Playwright container: {out[-300:]}"
        _, ps = run(["docker", "ps", "--format", "{{.Names}}\t{{.Image}}\t{{.Status}}"])
        rows = {line.split("\t")[0]: line.split("\t") for line in ps.splitlines() if "\t" in line}
        problems = []
        for name, role in LAB_CONTAINERS.items():
            status = rows.get(name, ["", "", ""])[2]
            if not status.startswith("Up"):
                problems.append(f"{role} ({name}) is not up; status: {status or 'not listed in docker ps'}")
        if "(healthy)" not in rows.get("akeyless-lab-postgres", ["", "", ""])[2]:
            problems.append("Postgres is not healthy")
        evidence("verdict", "\n".join(f"{role} ({name}): {rows[name][2] if name in rows else 'MISSING'}"
                                       for name, role in LAB_CONTAINERS.items()))
        assert not problems, "; ".join(problems)
        code, out = run(["docker", "exec", PW_CHECK_NAME, "node", "--version"])   # proves the container really is the Playwright image
        assert code == 0 and out.strip().startswith("v"), out[:200]
    finally:
        run(["docker", "rm", "-f", PW_CHECK_NAME])   # always remove the throwaway container


@meta("The Gateway console on port 8000 answers over HTTP", "Gateway",
      "Runs curl against http://localhost:8000/console and prints only the HTTP status code (200/301/302/307 are accepted).")
def test_gateway_console_answers():
    _, out = run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "http://localhost:8000/console"])
    assert out.strip() in {"200", "301", "302", "307"}


@meta("The Gateway container can find the database by the name 'postgres'", "Gateway",
      "Runs `getent hosts postgres` inside the Gateway container: the lab network must resolve the name to an address.")
def test_gateway_resolves_postgres_by_name():
    code, out = run(["docker", "exec", "akeyless-lab-gateway", "getent", "hosts", "postgres"])
    assert code == 0 and "postgres" in out


# ---------- Postgres ----------
@meta("The Postgres container reports healthy", "Postgres",
      "Runs `docker inspect -f {{.State.Health.Status}}` on the Postgres container; the answer must be 'healthy'.")
def test_postgres_is_healthy():
    _, out = run(["docker", "inspect", "-f", "{{.State.Health.Status}}", "akeyless-lab-postgres"])
    assert out.strip() == "healthy"


@meta("The database has only the admin user (no leftover Dynamic Secret users)", "Postgres",
      "Lists the database roles inside the Postgres container (system roles and temporary tmp_* users ignored); only the admin must remain.")
def test_only_the_admin_db_user_exists():
    # Dynamic Secret users are named tmp_* and live only for the TTL (2m), so they are not counted.
    _, out = run(["docker", "exec", "akeyless-lab-postgres", "sh", "-c",
                  "psql -U \"$POSTGRES_USER\" -d \"$POSTGRES_DB\" -tAc \"select rolname from pg_roles where rolname !~ '^pg_' and rolname !~ '^tmp_'\""])
    assert out.split() == [ENV["POSTGRES_USER"]]


PASSWORD_CASES = {   # parameter id -> (title, right password?); the flag is the only parameter, never the password itself
    "right-password": ("The database accepts the correct admin password", True),
    "wrong-password": ("The database rejects a wrong password", False),
}


@pytest.mark.parametrize("case", PASSWORD_CASES)
@meta("The database checks the admin password (right accepted, wrong rejected)", "Postgres",
      "Runs `psql ... select 1` from a second container on the lab network, once with the real password and once with a wrong one.")
def test_db_password_is_checked(case):
    title, use_right_password = PASSWORD_CASES[case]
    allure.dynamic.title(title)
    # The parameter is only a True/False flag: Allure stores parameter values in its result files,
    # so the real password must never be a parameter. It is picked here, inside the test.
    password = ENV["POSTGRES_PASSWORD"] if use_right_password else "wrong-password-on-purpose"
    code, _ = psql(ENV["POSTGRES_USER"], password, "select 1")
    assert (code == 0) is use_right_password   # no f-string: the message cannot carry the password


@meta("The sample table lab_items in the database has at least one row", "Postgres",
      "Runs `select count(*) from lab_items` from a second container on the lab network; the count must be 1 or more.")
def test_sample_table_has_rows():
    code, out = psql(ENV["POSTGRES_USER"], ENV["POSTGRES_PASSWORD"], "select count(*) from lab_items")
    assert code == 0 and int(out.strip()) >= 1
