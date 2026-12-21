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
# A secret = a value in .env whose NAME ends in KEY, PASSWORD, SECRET or ACCESS_ID (the Access IDs are scanned by ci-secret-scan.sh too).
# Fails closed: if masking fails for any reason, the raw (unmasked) log is deleted and NOT saved.
# Longer values are masked first, so a value that contains a shorter one is not left half visible.
save_logs() {
  local name="$1" line k v raw masked ok=1
  mkdir -p "$LOG_DIR"
  raw="$(mktemp)"; masked="$raw.m"
  lab_compose logs --no-color --timestamps >"$raw" 2>&1 || true
  # Collect the secret values (surrounding double or single quotes removed), longest first.
  local values=()
  while IFS= read -r v; do values+=("${v#*$'\t'}"); done < <(
    while IFS= read -r line; do
      k="${line%%=*}"; v="${line#*=}"
      v="${v%\"}"; v="${v#\"}"; v="${v%\'}"; v="${v#\'}"
      [[ "$line" == *=* && "$k" =~ (KEY|PASSWORD|SECRET|ACCESS_ID)$ && -n "$v" ]] && printf '%d\t%s\n' "${#v}" "$v"
    done <"$ENV_FILE" | sort -t$'\t' -k1,1nr)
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
