"""Shared by test_lab.py and test_cli_installed.py: where the repo-local Akeyless CLI lives, which version is pinned,
and run_logged(): the ONE place that runs a command and attaches it (masked) to Allure (B18).

AKEYLESS_TOOLS_DIR overrides the tools folder (default: <repo>/.tools). Checks run on the host in CI,
so no wiring is needed there; the variable is for a container that mounts .tools elsewhere (e.g. /opt/tools).
"""
import base64
import json
import os
import re
import subprocess
import urllib.parse
from pathlib import Path

import allure

ROOT = Path(__file__).resolve().parent.parent
TOOLS = Path(os.environ.get("AKEYLESS_TOOLS_DIR") or ROOT / ".tools")
CLI = TOOLS / "bin/akeyless"
PROFILES = TOOLS / "profiles"
INSTALLER = ROOT / "scripts/install-akeyless-cli.sh"


def pinned_version():
    """The pin lives only in the install script (CLI_VERSION="..."). Clear failure if the script or the line is missing."""
    if not INSTALLER.is_file():
        raise AssertionError("scripts/install-akeyless-cli.sh is missing")
    m = re.search(r'^CLI_VERSION="([^"]+)"', INSTALLER.read_text(), re.M)
    if not m:
        raise AssertionError('CLI_VERSION="..." not found in scripts/install-akeyless-cli.sh')
    return m.group(1)


# ---------- B18: run a command and show it in Allure (masked) ----------
# Variable names whose values are secret (same idea as scripts/ci-secret-scan.sh and the lab log masking).
SECRET_NAME = re.compile(r"(KEY|PASSWORD|SECRET|TOKEN|ACCESS_ID)$")
# CLI flags whose next word is a secret: the command line is shown as "--access-key ***".
# Case-insensitive; any flag whose name contains key/password/token/secret (access-key, auth-key, api-key, ...) plus access-id/cert-data.
SECRET_FLAG = re.compile(r"(--(?:[\w-]*(?:key|password|token|secret)[\w-]*|access-id|cert-data)[ =])\S+", re.I)
# Commands that print a secret value: only the output LENGTH is attached, never the text.
VALUE_COMMANDS = ("get-secret-value", "get-dynamic-secret-value", "get-value", "fetch_secret.py")


def load_env():
    """Repo-root .env as a dict (values stay in memory). A missing file gives {} so importing never crashes on CI."""
    env, env_file = {}, ROOT / ".env"
    if env_file.is_file():
        for line in env_file.read_text().splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip("\"'")   # values may be quoted
    return env


def lab_path(kind):
    """Full path of a lab object: AKEYLESS_TEST_FOLDER + the name from data/lab-objects.json.

    kind is a key of that file: "staticSecret" or "dynamicSecret". The folder is required (no default in git):
    process env first, then the repo-root .env. Fails with a clear message when it is not set.
    """
    folder = os.environ.get("AKEYLESS_TEST_FOLDER") or load_env().get("AKEYLESS_TEST_FOLDER")
    assert folder, "AKEYLESS_TEST_FOLDER is not set (process env or repo-root .env): set it to your Akeyless folder, see .env.example"
    names = json.loads((ROOT / "data/lab-objects.json").read_text())
    return folder.rstrip("/") + "/" + names[kind]   # one slash between folder and name, with or without a trailing one


def secret_values():
    """Secret values from the process environment and the repo-root .env (kept in memory only), longest first."""
    pairs = {**load_env(), **os.environ}   # the real environment wins over the file
    found = {v for k, v in pairs.items() if SECRET_NAME.search(k) and len(v) >= 6}
    return sorted(found, key=len, reverse=True)   # longer first: a value that contains a shorter one is not left half visible


def mask(text, extra_secrets=()):
    """Replace every secret value (and its base64, JSON-escaped and URL-encoded form) and every secret flag value by ***."""
    for v in [*extra_secrets, *secret_values()]:
        b64 = base64.b64encode(v.encode()).decode()
        for form in (v, b64, b64.rstrip("="), json.dumps(v)[1:-1], urllib.parse.quote(v, safe="")):
            text = text.replace(form, "***")
    return SECRET_FLAG.sub(r"\1***", text)


def run_logged(cmd, extra_env=None, timeout=120):
    """Run a command; attach command, exit code, stdout and stderr (masked) to Allure as one step.
    Return (exit code, MASKED stdout+stderr), so a failed-assert message can never carry a secret.

    extra_env values are never attached; they are masked too if they look secret.
    """
    # AKEYLESS_CLI_NON_INTERACTIVE: on a machine with no ~/.akeyless (CI runner) any CLI call starts a first-use wizard
    env = {**os.environ, "AKEYLESS_CLI_NON_INTERACTIVE": "true", **(extra_env or {})}
    extra = [v for v in (extra_env or {}).values() if len(v) >= 6]   # e.g. PGPASSWORD: masked even if the name is not on the list
    shown = mask(" ".join(str(c) for c in cmd), extra)
    with allure.step(f"$ {shown}"):
        p = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, timeout=timeout, cwd=ROOT, env=env)
        text = allure.attachment_type.TEXT
        allure.attach(shown, "command", text)
        allure.attach(str(p.returncode), "exit code", text)
        if any(c in shown for c in VALUE_COMMANDS):   # these print secret values: lengths only
            allure.attach(f"(value not shown) {len(p.stdout)} chars", "stdout", text)
            allure.attach(f"(not shown) {len(p.stderr)} chars", "stderr", text)
        else:
            allure.attach(mask(p.stdout, extra) or "(empty)", "stdout", text)
            allure.attach(mask(p.stderr, extra) or "(empty)", "stderr", text)
    return p.returncode, mask(p.stdout + p.stderr, extra)
