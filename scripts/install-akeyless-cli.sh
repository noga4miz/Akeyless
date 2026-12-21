#!/usr/bin/env bash
# Environment setup: installs the Akeyless CLI into the repo-local folder .tools/ and creates two CLI profiles.
# The same script runs on a laptop and on the CI runner. It never touches a system-wide CLI.
#   bash scripts/install-akeyless-cli.sh
#
# Result:  .tools/bin/akeyless              the pinned CLI binary
#          .tools/profiles/reader.toml      profile "reader"  (from AKEYLESS_ACCESS_ID / AKEYLESS_ACCESS_KEY)
#          .tools/profiles/builder.toml     profile "builder" (from AKEYLESS_BUILDER_ACCESS_ID / _KEY)
# docker-compose mounts .tools/profiles read-only into the Playwright container (see docker/docker-compose.yml).
# The profile values are read from the environment, or else from the repo-root .env. They are never printed.
# Needs a running shell with curl and sha256sum. No "set -x" here, on purpose (the key is on one command line).
set -euo pipefail
# On a fresh machine (no ~/.akeyless, like a CI runner) ANY CLI call starts an interactive first-use wizard that hangs or
# aborts (seen on CI run 50763503231). This variable turns the wizard off for every call in this script.
export AKEYLESS_CLI_NON_INTERACTIVE=true
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TOOLS="$ROOT/.tools"
BIN="$TOOLS/bin/akeyless"

# The pin. The documented install URL is .../cli/latest/cli-linux-amd64; the versioned path below answers
# HTTP 200 but is NOT documented (inferred). Akeyless publishes no checksum (TODO: verify), so the sha256 is OUR OWN pin:
# computed once from the 1.158.0 download (2026-12-21) and checked on every install. A new version = new pin.
CLI_VERSION="1.158.0"
CLI_SHA256="db323bd44b5bf14b404a779af1b31ebd8f89dcad32b3c385c2e1cbac38a9b64e"
CLI_URL="https://akeyless-cli.s3.us-east-2.amazonaws.com/cli/${CLI_VERSION}/cli-linux-amd64"

# Step 1: the binary. Skipped when the file is already there and its checksum matches.
install_binary() {
  if [[ -x "$BIN" ]] && echo "$CLI_SHA256  $BIN" | sha256sum --check --status; then
    echo "OK: CLI $CLI_VERSION already installed ($BIN)"; return
  fi
  mkdir -p "$TOOLS/bin"
  local tmp; tmp="$(mktemp "$TOOLS/bin/.download.XXXXXX")"
  trap 'rm -f "$tmp"' EXIT
  curl --silent --show-error --fail --location --retry 3 --output "$tmp" "$CLI_URL"
  # Verify BEFORE the file gets its final name and the execute bit.
  echo "$CLI_SHA256  $tmp" | sha256sum --check --status \
    || { echo "FAIL: sha256 of the download does not match the pin for $CLI_VERSION"; return 1; }
  chmod 755 "$tmp"; mv "$tmp" "$BIN"; trap - EXIT
  echo "OK: CLI $CLI_VERSION installed, sha256 verified ($BIN)"
}

# value NAME: from the environment, else from .env (value only, nothing printed).
value() {
  local n="$1"
  if [[ -n "${!n:-}" ]]; then printf '%s' "${!n}"; return; fi
  [[ -f "$ROOT/.env" ]] || return 0
  grep -E "^${n}=" "$ROOT/.env" | tail -n1 | cut -d= -f2- | sed -e 's/^["'\'']//' -e 's/["'\'']$//' || true
}

# Step 2: one profile. The CLI writes profiles to the home of the current user (~/.akeyless/profiles),
# not to a folder we choose, so: configure there, copy the file to .tools/profiles, remove the copy in the home.
# Usage: make_profile <name> <ID variable> <KEY variable>
make_profile() {
  local name="$1" id key home_file="$HOME/.akeyless/profiles/$1.toml"
  id="$(value "$2")"; key="$(value "$3")"
  if [[ -z "$id" || -z "$key" ]]; then echo "SKIP: profile $name ($2 / $3 not set)"; return; fi
  if [[ -e "$home_file" ]]; then echo "FAIL: $home_file already exists; remove it or rename it first"; return 1; fi
  # Whatever happens below (also a failure), the profile copy in the home folder must not stay behind.
  # The file did not exist before (checked above), so removing it is safe. The trap is cleared on return.
  trap 'rm -f "$home_file"; trap - RETURN' RETURN
  mkdir -p "$TOOLS/profiles"; chmod 700 "$TOOLS/profiles"
  # The key is on this one command line (the CLI has no env var for it); output is dropped, it prints only a warning.
  if ! "$BIN" configure --access-id "$id" --access-key "$key" --profile "$name" \
        </dev/null >/dev/null 2>&1; then
    echo "FAIL: akeyless configure for profile $name"; return 1
  fi
  mv "$home_file" "$TOOLS/profiles/$name.toml"; chmod 600 "$TOOLS/profiles/$name.toml"
  echo "OK: profile $name -> .tools/profiles/$name.toml (values not shown)"
}

install_binary
"$BIN" --version
make_profile reader  AKEYLESS_ACCESS_ID         AKEYLESS_ACCESS_KEY
make_profile builder AKEYLESS_BUILDER_ACCESS_ID AKEYLESS_BUILDER_ACCESS_KEY
