#!/usr/bin/env bash
# CI lint: static checks that need no secrets and no running containers.
# Run from anywhere: the script moves to the repo root itself.
#   Locally:   bash scripts/ci-lint.sh
#   On runner: the "lint" job in .github/workflows/ci.yml calls it.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

FAILED=0

# step "<name>" <command...>: run a command, print OK or FAIL, remember failures.
step() {
  local name="$1"; shift
  echo "--- ${name}"
  if "$@"; then
    echo "OK:   ${name}"
  else
    echo "FAIL: ${name}"
    FAILED=1
  fi
}

# 1. Every workflow file must be valid YAML (PyYAML is installed by the workflow: pip install pyyaml;
#    locally, python3 with PyYAML is needed).
check_yaml() {
  python3 -c '
import sys, yaml
for path in sys.argv[1:]:
    yaml.safe_load(open(path))
    print("parsed", path)
' .github/workflows/*.yml .github/actions/*/action.yml
}

# 2. The compose file must be valid. The postgres service requires three variables,
#    so obviously fake values are passed (nothing real, nothing is started).
check_compose() {
  POSTGRES_DB=dummy POSTGRES_USER=dummy POSTGRES_PASSWORD=dummy \
    docker compose -f docker/docker-compose.yml --profile tests config --quiet
}

# 3. TypeScript type check. Needs node_modules: installed with "npm ci" only if missing
#    (on the runner it is always missing; locally it is usually already there).
check_typescript() {
  (
    cd playwright-ts
    if [ ! -d node_modules ]; then npm ci; fi
    npm run typecheck
  )
}

# 4. Python syntax check (compile only, nothing is executed).
#    Bytecode goes to a temp dir so no __pycache__ is left in the repo.
#    Note: a glob with no .py files in a folder would make this step fail (all three have files today).
check_python() {
  PYTHONPYCACHEPREFIX="$(mktemp -d)" python3 -m py_compile checks/*.py dynamic-secret/*.py scripts/*.py
}

step "ci-scope self-test"        bash scripts/ci-scope-selftest.sh
step "workflow YAML parses"      check_yaml
step "docker compose config"     check_compose
step "TypeScript typecheck"      check_typescript
step "Python syntax (py_compile)" check_python

if [ "$FAILED" -ne 0 ]; then
  echo "LINT FAILED"
  exit 1
fi
echo "LINT OK"
