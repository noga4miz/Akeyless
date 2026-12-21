"""Helper of ci-pages-publish.sh (run from the gh-pages checkout): write runs/<id>/meta.json for the current run,
delete runs beyond the newest KEEP, rewrite index.html (newest first, plus a "latest" link).
Usage: ci-pages-index.py SITE_DIR KEEP.  Run metadata comes from environment variables."""
import html, json, os, shutil, sys, time

site, keep = sys.argv[1], int(sys.argv[2])
runs_dir = os.path.join(site, "runs")
run_id = os.environ["GITHUB_RUN_ID"]

# Result of the current run from the report's own summary.json (missing -> unknown).
status = "unknown"
try:
    status = json.load(open(os.path.join(runs_dir, run_id, "summary.json"))).get("status", "unknown")
except Exception:
    pass
meta = {
    "id": run_id,
    "number": os.environ.get("GITHUB_RUN_NUMBER", "?"),
    "date": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()),
    "event": os.environ.get("GITHUB_EVENT_NAME", "?"),
    "branch": os.environ.get("BRANCH_NAME", "?"),
    "status": status,
}
json.dump(meta, open(os.path.join(runs_dir, run_id, "meta.json"), "w"))

# Newest first = highest run id first (ids only grow). Older folders are deleted.
ids = sorted((d for d in os.listdir(runs_dir) if d.isdigit()), key=int, reverse=True)
for old in ids[keep:]:
    shutil.rmtree(os.path.join(runs_dir, old))
ids = ids[:keep]

rows = []
for i in ids:
    try:
        m = json.load(open(os.path.join(runs_dir, i, "meta.json")))
    except Exception:
        m = {"id": i, "number": "?", "date": "?", "event": "?", "branch": "?", "status": "unknown"}
    e = {k: html.escape(str(v)) for k, v in m.items()}   # branch names are text from outside: always escape
    rows.append(f'<tr><td>#{e["number"]}</td><td>{e["date"]}</td><td>{e["event"]}</td><td>{e["branch"]}</td>'
                f'<td>{e["status"]}</td><td><a href="runs/{html.escape(i)}/">report</a></td></tr>')
latest = f'<p><a href="runs/{ids[0]}/">Latest report</a></p>' if ids else ""
page = f"""<!doctype html><meta charset="utf-8"><title>Allure reports</title>
<style>body{{font-family:sans-serif;margin:2em}}td,th{{padding:4px 12px;text-align:left}}</style>
<h1>Allure reports (last {keep} runs)</h1>{latest}
<table><tr><th>Run</th><th>Date</th><th>Event</th><th>Branch</th><th>Result</th><th>Link</th></tr>
{chr(10).join(rows)}</table>
"""
open(os.path.join(site, "index.html"), "w").write(page)
