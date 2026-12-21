#!/usr/bin/env bash
# Secret scan: before anything is uploaded or published, look in the given folders for the LITERAL value of
# each secret, plus its base64, JSON-escaped and URL-encoded forms. Files inside any *.zip (e.g. Playwright
# trace.zip, which is deflate-compressed) are opened and scanned member by member. Values come from environment
# variables; they are never printed.
# LIMIT: PNG screenshots cannot be text-scanned (pixels, not text). They rely on the B7 field masking.
# Usage:  scripts/ci-secret-scan.sh DIR [DIR...]      (missing dirs are skipped)
# Env:    SCAN_NAMES = space-separated variable names to check (default: the 5 CI secrets).
#         A value missing from the environment is read from the repo-root .env (written by ci-lab-up.sh), so the
#         CI actions do not need the secrets passed again. The environment wins. SCAN_ENV_FILE overrides the path.
# Output: "clean=true|false" to $GITHUB_OUTPUT (or stdout locally). Exit 1 when a value is found.
# Fails closed: if NO secret has a usable value (all empty or shorter than 6 chars) it exits 1, clean=false.
# Prints only the file path (and zip member) and the variable NAME that matched. Values shorter than 6 chars are
# skipped (they would match everything) with a warning. Uses python3 so values never appear in a command line.
set -uo pipefail
export SCAN_NAMES="${SCAN_NAMES:-AKEYLESS_ACCESS_ID AKEYLESS_ACCESS_KEY AKEYLESS_BUILDER_ACCESS_ID AKEYLESS_BUILDER_ACCESS_KEY POSTGRES_PASSWORD}"
python3 -I - "$@" <<'PY'
import base64, io, json, os, sys, urllib.parse, zipfile
dirs = [d for d in sys.argv[1:] if os.path.isdir(d)]
needles = {}  # name -> list of byte patterns
file_vals = {}  # fallback values from the .env file (plain KEY=VALUE lines, never executed)
env_path = os.environ.get("SCAN_ENV_FILE") or os.path.join(os.getcwd(), ".env")
if os.path.isfile(env_path):
    for line in open(env_path, encoding="utf-8", errors="replace"):
        k, sep, val = line.rstrip("\r\n").partition("=")
        if sep:
            file_vals[k] = val.strip("\"'")
for name in os.environ["SCAN_NAMES"].split():
    v = os.environ.get(name) or file_vals.get(name, "")
    if len(v) < 6:
        print(f"::warning::scan: {name} is empty or shorter than 6 chars, not scanned")
        continue
    raw = v.encode()
    b64 = base64.b64encode(raw)
    needles[name] = [raw, b64, b64.rstrip(b"="),
                     json.dumps(v)[1:-1].encode(), urllib.parse.quote(v, safe="").encode()]
hits = set()
def check(data, label, depth=0):
    for name, pats in needles.items():
        if any(x in data for x in pats):
            hits.add((label, name))
    if depth < 3 and data[:2] == b"PK":  # a zip inside a zip: look one more level
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                for m in z.infolist():
                    if not m.is_dir():
                        check(z.read(m), f"{label}!{m.filename}", depth + 1)
        except Exception:  # fail closed: an unreadable/corrupt/encrypted zip cannot be scanned
            hits.add((label, "unreadable zip"))
for d in dirs:
    for root, _, files in os.walk(d):
        for f in files:
            p = os.path.join(root, f)
            try:
                data = open(p, "rb").read()
            except OSError:
                continue
            check(data, p)
if not needles:
    print("::error::secret scan: no usable secret values were provided, cannot check anything (fail closed)")
    out = os.environ.get("GITHUB_OUTPUT")
    line = "clean=false\n"
    (open(out, "a").write(line) if out else sys.stdout.write(line))
    sys.exit(1)
for p, name in sorted(hits):
    print(f"::error::secret scan: value of {name} found in {p}")
clean = "false" if hits else "true"
out = os.environ.get("GITHUB_OUTPUT")
line = f"clean={clean}\n"
(open(out, "a").write(line) if out else sys.stdout.write(line))
print(f"scan: {len(needles)} secrets, {len(dirs)} folders, {'FOUND' if hits else 'clean'}")
sys.exit(1 if hits else 0)
PY
