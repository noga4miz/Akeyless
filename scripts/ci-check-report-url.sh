#!/usr/bin/env bash
# Check that the published Allure report URL really answers HTTP 200.
# Why: the PR comment link is posted before GitHub Pages finishes deploying (30-90 s after the push), so it can 404.
# Usage: REPORT_URL=https://<owner>.github.io/<repo>/runs/<id>/ bash scripts/ci-check-report-url.sh
# Optional: CHECK_INTERVAL (seconds between tries, default 10), CHECK_TIMEOUT (give up after N seconds, default 300).
# Exit 0 = URL answered 200; exit 1 = still not 200 after the timeout (or REPORT_URL missing).
set -euo pipefail

# The URL is required; fail early with a clear message.
if [ -z "${REPORT_URL:-}" ]; then
  echo "::error::REPORT_URL is empty; set it to the published report URL" >&2
  exit 1
fi
INTERVAL="${CHECK_INTERVAL:-10}"
TIMEOUT="${CHECK_TIMEOUT:-300}"

# Append one line to the job summary (only exists on GitHub Actions).
summary() {
  if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then echo "$1" >> "$GITHUB_STEP_SUMMARY"; fi
}

elapsed=0
status="000"
while true; do
  # '|| true' keeps set -e from aborting when curl fails; then the status stays 000 (no answer).
  status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$REPORT_URL")" || true
  [ -n "$status" ] || status="000"
  echo "Attempt at ${elapsed}s: HTTP ${status} for ${REPORT_URL}"
  if [ "$status" = "200" ]; then
    echo "Report URL is live (200 OK after ${elapsed}s)"
    summary "Report URL check: 200 OK after ${elapsed} s - ${REPORT_URL}"
    exit 0
  fi
  # Stop when the next wait would pass the timeout.
  if [ $((elapsed + INTERVAL)) -gt "$TIMEOUT" ]; then break; fi
  sleep "$INTERVAL"
  elapsed=$((elapsed + INTERVAL))
done

echo "::error::Report URL ${REPORT_URL} did not return 200 within ${TIMEOUT}s (last status: ${status})"
summary "Report URL check: FAILED, last status ${status} after ${elapsed} s - ${REPORT_URL}"
exit 1
