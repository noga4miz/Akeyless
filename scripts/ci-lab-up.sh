#!/usr/bin/env bash
# Brings the lab (Gateway + Postgres) up and waits until it is ready. Called by the GitHub Actions workflow.
# Run from anywhere:  bash scripts/ci-lab-up.sh
#
# Steps: 1) make sure the repo-root .env exists (on CI it is written from environment variables)
#        2) docker compose up -d gateway postgres   3) apply the sample table   4) wait for both to be ready
# Parameters (environment variables):
#   LAB_WAIT_SECONDS    max wait per service, default 600 (the Gateway image is ~5 GB, first start is slow)
#   GATEWAY_CONSOLE_PORT  default 8000
# Required only when .env does not exist (names only are ever printed, never values):
#   AKEYLESS_ACCESS_ID AKEYLESS_ACCESS_KEY AKEYLESS_BUILDER_ACCESS_ID AKEYLESS_BUILDER_ACCESS_KEY
#   POSTGRES_PASSWORD POSTGRES_DB POSTGRES_USER AKEYLESS_TEST_FOLDER
# Optional when writing .env: GATEWAY_TAG CLUSTER_NAME
set -euo pipefail
# shellcheck source=scripts/ci-lab-lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/ci-lab-lib.sh"

WAIT="${LAB_WAIT_SECONDS:-600}"
PORT="${GATEWAY_CONSOLE_PORT:-8000}"

# Step 1: write .env from environment variables (only if it does not exist yet).
write_env() {
  local required=(AKEYLESS_ACCESS_ID AKEYLESS_ACCESS_KEY AKEYLESS_BUILDER_ACCESS_ID AKEYLESS_BUILDER_ACCESS_KEY
                  POSTGRES_PASSWORD POSTGRES_DB POSTGRES_USER AKEYLESS_TEST_FOLDER)
  local optional=(GATEWAY_TAG CLUSTER_NAME)
  local missing=() n
  for n in "${required[@]}"; do [[ -n "${!n:-}" ]] || missing+=("$n"); done
  if ((${#missing[@]})); then
    echo "FAIL: .env is missing and these variables are not set: ${missing[*]}"; return 1
  fi
  local old_umask; old_umask="$(umask)"; umask 077          # file is created readable by the owner only (mode 600)
  : >"$ENV_FILE"
  for n in "${required[@]}" "${optional[@]}"; do
    [[ -n "${!n:-}" ]] || continue
    [[ "${!n}" != *$'\n'* ]] || { umask "$old_umask"; echo "FAIL: $n contains a newline"; return 1; }
    printf '%s=%s\n' "$n" "${!n}" >>"$ENV_FILE"
  done
  umask "$old_umask"; chmod 600 "$ENV_FILE"
  echo "OK: .env written from environment variables (mode 600, values not shown)"
}

# Poll a command until it succeeds or the timeout passes.  Usage: wait_for "<label>" <command...>
wait_for() {
  local label="$1"; shift
  local start=$SECONDS
  until "$@" >/dev/null 2>&1; do
    if ((SECONDS - start >= WAIT)); then echo "FAIL: $label not ready after ${WAIT}s"; return 1; fi
    sleep 5
  done
  echo "OK: $label ready after $((SECONDS - start))s"
}

postgres_healthy() { [[ "$(docker inspect -f '{{.State.Health.Status}}' akeyless-lab-postgres 2>/dev/null)" == "healthy" ]]; }
# TODO: verify against docs - the official gateway health endpoint. /console answering is only what we observed.
console_answers() {
  local code; code="$(curl -s --max-time 5 -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/console")"
  [[ "$code" =~ ^(200|301|302|307)$ ]]
}

if [[ -f "$ENV_FILE" ]]; then echo "OK: .env already exists, keeping it"; else write_env; fi

echo "INFO: starting gateway and postgres (first run pulls ~5 GB, please wait)"
lab_compose up -d gateway postgres || { echo "FAIL: compose up"; save_logs lab-up-failed; exit 1; }
echo "OK: containers started"
# Speed: build the test-runner image (docker/Dockerfile.tests, B15) in the background while the gateway starts.
# Best effort: a failed build only means ci-tests.sh builds it itself (and shows the error).
build_log="$(mktemp)"   # build output goes here (not hidden); printed below if the build fails
lab_compose --profile tests build --quiet playwright >"$build_log" 2>&1 &
pull_pid=$!

failed=0
wait_for "postgres healthy" postgres_healthy || failed=1
# Sample table lab_items: checks/test_lab.py expects it, and a fresh CI volume is empty. The seed is safe to run twice.
if ((failed == 0)); then
  # seed.sh stdout (psql output) is hidden on purpose; the script is idempotent and errors still reach stderr.
  if bash "$COMPOSE_DIR/db/seed.sh" >/dev/null; then echo "OK: sample table seeded"; else echo "FAIL: seed"; failed=1; fi
fi
# If postgres already failed, skip the gateway wait (avoids a 2 x WAIT worst case).
if ((failed == 0)); then wait_for "gateway console on port $PORT" console_answers || failed=1; fi

wait "$pull_pid" || { echo "WARN: background image build failed (ci-tests.sh will retry); output:"; cat "$build_log"; }
rm -f "$build_log"
if ((failed)); then save_logs lab-up-failed; exit 1; fi
echo "OK: lab is up"
