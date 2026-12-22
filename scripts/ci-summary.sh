#!/usr/bin/env bash
# Job Summary: ONE table, one row per test area (Environment, UI, CLI, E2E, API, login setups) from the Allure *-result.json files.
# The area of a test = its Allure label parentSuite (set in the tests; the Allure report tree uses the same label).
# Writes to $GITHUB_STEP_SUMMARY (or stdout locally). Never fails: a missing folder is reported as "no results".
# Env: ALLURE_RAW (default allure-raw; sub-folders env/ and ui/ are both read), SUMMARY_NOTE (one extra line, e.g. the report link).
set -uo pipefail
export ALLURE_RAW="${ALLURE_RAW:-allure-raw}"
python3 -I - <<'PY' >>"${GITHUB_STEP_SUMMARY:-/dev/stdout}" || true
import glob, json, os
raw = os.environ["ALLURE_RAW"]
# The only mapping (data): parentSuite label -> row name. Unknown labels get their own row under their own name,
# so a new area (or a renamed label) never disappears from the totals.
AREA = {"builder-setup": "Login setup", "restricted-setup": "Login setup"}
STATES = ("passed", "failed", "broken", "skipped")
rows, bad = {}, []
for f in sorted(glob.glob(os.path.join(raw, "*", "*-result.json"))):
    try:
        r = json.load(open(f))
    except Exception:
        continue
    labels = {l.get("name"): l.get("value") for l in r.get("labels", [])}
    parent = labels.get("parentSuite") or os.path.basename(os.path.dirname(f))
    area = AREA.get(parent, parent)
    s = r.get("status", "unknown")
    row = rows.setdefault(area, dict.fromkeys(STATES, 0))
    row[s] = row.get(s, 0) + 1
    if s in ("failed", "broken"):
        bad.append((s, area, r.get("name", "?")))
print("## Test results\n")
if not rows:
    print("No results (stages did not run).\n")
else:
    print("| Area | passed | failed | broken | skipped | total |")
    print("|---|---|---|---|---|---|")
    tot = dict.fromkeys(STATES, 0)
    for area in sorted(rows):  # labels start with "1. ", "2. " ... so the order follows the report tree
        row = rows[area]
        for k in STATES:
            tot[k] += row[k]
        print(f"| {area} | " + " | ".join(str(row[k]) for k in STATES) + f" | {sum(row.values())} |")
    print("| **Total** | " + " | ".join(f"**{tot[k]}**" for k in STATES) + f" | **{sum(tot.values())}** |\n")
    for s, area, n in sorted(bad):
        print(f"- {s}: {area}: {n}")
    if bad:
        print()
note = os.environ.get("SUMMARY_NOTE")
if note:
    print(note)
PY
exit 0
