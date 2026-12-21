#!/usr/bin/env bash
# Shared helpers for ci-lab-up.sh and ci-lab-down.sh (sourced, not run directly).
# Why a shared file: both scripts need the same paths and the same "save masked logs" step.

# ROOT can be overridden (used to test the .env writer in a scratch folder).
ROOT="${ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
ENV_FILE="$ROOT/.env"
COMPOSE_DIR="$ROOT/docker"
LOG_DIR="$ROOT/lab-logs"

# Run docker compose for the lab (from docker/, with the repo-root .env).
lab_compose() { (cd "$COMPOSE_DIR" && docker compose --env-file "$ENV_FILE" "$@"); }

# Save "docker compose logs" to lab-logs/<name>.log with secret values replaced by ***.
# A secret = a value in .env whose NAME ends in KEY, PASSWORD, SECRET or ACCESS_ID, or the env value of any name the
# scan checks (SCAN_NAMES), each also as base64 / JSON-escaped / URL-encoded text (the same forms ci-secret-scan.sh looks for).
# Fails closed: if masking fails for any reason, the raw (unmasked) log is deleted and NOT saved.
# Longer values are masked first, so a value that contains a shorter one is not left half visible.
save_logs() {
  local name="$1" line k v raw masked ok=1
  mkdir -p "$LOG_DIR"
  raw="$(mktemp)"; masked="$raw.m"
  lab_compose logs --no-color --timestamps >"$raw" 2>&1 || true
  # Collect the secret values, longest first. The list is the SAME one the scan checks (names in SCAN_NAMES, read from
  # the environment) plus every secret-named value in .env; each value also in base64, JSON-escaped and URL-encoded form.
  local values=()
  while IFS= read -r -d '' v; do values+=("$v"); done < <(python3 -I - "$ENV_FILE" <<'PY'
import base64, json, os, re, sys, urllib.parse
names = os.environ.get("SCAN_NAMES", "AKEYLESS_ACCESS_ID AKEYLESS_ACCESS_KEY AKEYLESS_BUILDER_ACCESS_ID AKEYLESS_BUILDER_ACCESS_KEY POSTGRES_PASSWORD").split()
vals = {os.environ.get(n, "") for n in names}
for line in open(sys.argv[1], encoding="utf-8", errors="replace"):
    line = line.rstrip("\r\n")
    k, sep, v = line.partition("=")
    if sep and re.search(r"(KEY|PASSWORD|SECRET|ACCESS_ID)$", k):
        vals.add(v.strip("\"'"))
out = set()
for v in vals:
    if not v:
        continue
    out.add(v)
    if len(v) >= 6:
        b = base64.b64encode(v.encode()).decode()
        out.update({b, b.rstrip("="), json.dumps(v)[1:-1], urllib.parse.quote(v, safe="")})
for v in sorted(out, key=lambda x: (-len(x), x)):
    sys.stdout.write(v + "\0")
PY
  )
  ((${#values[@]})) || ok=0   # no value at all = the collector failed: fail closed
  for v in "${values[@]}"; do
    # awk replaces the value as plain text (no regex), reading it from the environment, not the command line.
    if MASK="$v" awk 'BEGIN{m=ENVIRON["MASK"]} {while((i=index($0,m))>0) $0=substr($0,1,i-1) "***" substr($0,i+length(m)); print}' \
         "$raw" >"$masked"; then
      mv "$masked" "$raw"
    else
      ok=0; break
    fi
  done
  if ((ok)); then
    mv "$raw" "$LOG_DIR/$name.log"
    echo "INFO: logs saved to lab-logs/$name.log (secret values masked)"
  else
    rm -f "$raw" "$masked"
    echo "WARN: masking failed, log '$name' was NOT saved (raw log deleted)"
  fi
  rm -f "$raw" "$masked"
}
