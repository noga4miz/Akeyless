#!/usr/bin/env bash
# Job Summary: a small markdown table per stage (Environment, UI) from the Allure *-result.json files.
# Writes to $GITHUB_STEP_SUMMARY (or stdout locally). Never fails: a missing folder is reported as "no results".
# Env: ALLURE_RAW (default allure-raw), SUMMARY_NOTE (one extra line, e.g. where to find the report).
set -uo pipefail
export ALLURE_RAW="${ALLURE_RAW:-allure-raw}"
python3 -I - <<'PY' >>"${GITHUB_STEP_SUMMARY:-/dev/stdout}" || true
import glob, json, os
raw = os.environ["ALLURE_RAW"]
print("## Test results\n")
for title, sub in (("1. Environment", "env"), ("2. UI", "ui")):
    files = glob.glob(os.path.join(raw, sub, "*-result.json"))
    print(f"### {title}\n")
    if not files:
        print("No results (stage did not run).\n")
        continue
    counts = {k: 0 for k in ("passed", "failed", "broken", "skipped")}
    bad = []
    for f in files:
        try:
            r = json.load(open(f))
        except Exception:
            continue
        s = r.get("status", "unknown")
        counts[s] = counts.get(s, 0) + 1
        if s in ("failed", "broken"):
            bad.append((s, r.get("name", "?")))
    print("| " + " | ".join(counts) + " |")
    print("|" + "---|" * len(counts))
    print("| " + " | ".join(str(v) for v in counts.values()) + " |\n")
    for s, n in sorted(bad):
        print(f"- {s}: {n}")
    if bad:
        print()
note = os.environ.get("SUMMARY_NOTE")
if note:
    print(note)
PY
exit 0
