"""B14: the Akeyless CLI is installed by our setup and works.

Self-contained (no .env read) and read-only: no login, nothing created in Akeyless.
Only names, paths and the version are logged or attached, never profile contents.
"""
import os
import re
import subprocess

import allure
from cli_helper import CLI, INSTALLER, PROFILES, ROOT, pinned_version

PINNED = pinned_version()   # single source of the pin: the install script (clear message if missing)


def cli(*args):
    """Run the repo-local CLI offline-safe commands; return (exit code, stdout+stderr)."""
    p = subprocess.run([str(CLI), *args], capture_output=True, text=True, timeout=60, cwd=ROOT,
                       env={"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "AKEYLESS_CLI_NON_INTERACTIVE": "true"})
    return p.returncode, p.stdout + p.stderr


@allure.title("Akeyless CLI is installed (pinned version) and works")
@allure.description(
    f"CLI installed by scripts/install-akeyless-cli.sh, version pinned {PINNED}. "
    "Checks: binary exists and is executable, --version equals the pin, --help works offline, "
    "reader/builder profile files exist (names only; contents are never read or attached).")
@allure.feature("Akeyless CLI")
@allure.tag("B14")
@allure.label("owner", "B14-cli-installed-check")
@allure.story("B14 installed and working")
def test_akeyless_cli_installed_and_works():
    with allure.step("Install script exists and holds the pin"):
        assert INSTALLER.is_file()
        allure.attach(f"installer: scripts/install-akeyless-cli.sh\npinned version: {PINNED}",
                      "installed by", allure.attachment_type.TEXT)

    with allure.step("Binary (tools dir)/bin/akeyless exists and is executable"):
        assert CLI.is_file(), "run: bash scripts/install-akeyless-cli.sh"
        assert CLI.stat().st_mode & 0o111, "binary is not executable"

    with allure.step(f"--version equals the pin {PINNED}"):
        code, out = cli("--version")
        allure.attach(out.strip(), "akeyless --version", allure.attachment_type.TEXT)
        assert code == 0 and re.match(rf"Version: {re.escape(PINNED)}(\.|$)", out.strip()), out.strip()[:100]

    with allure.step("--help works offline (exit 0, lists commands)"):
        code, out = cli("--help")
        assert code == 0 and "get-secret-value" in out
        allure.attach(f"exit code: {code}\noutput length: {len(out)}", "akeyless --help", allure.attachment_type.TEXT)

    with allure.step("Profile files exist (names only, no content)"):
        for name in ("reader", "builder"):
            f = PROFILES / f"{name}.toml"
            assert f.is_file(), f"profile {name} missing: run scripts/install-akeyless-cli.sh with credentials in .env"
