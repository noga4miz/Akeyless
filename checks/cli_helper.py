"""Shared by test_lab.py and test_cli_installed.py: where the repo-local Akeyless CLI lives and which version is pinned.

AKEYLESS_TOOLS_DIR overrides the tools folder (default: <repo>/.tools). Checks run on the host in CI,
so no wiring is needed there; the variable is for a container that mounts .tools elsewhere (e.g. /opt/tools).
"""
import os
import re
from pathlib import Path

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
