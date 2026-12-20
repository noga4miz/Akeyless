#!/usr/bin/env bash
# Applies seed.sql inside the running lab DB container. Safe to run twice.
# The admin user/db names come from the container's own environment (no secrets are printed).
set -euo pipefail
docker exec -i akeyless-lab-postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$(dirname "$0")/seed.sql"
