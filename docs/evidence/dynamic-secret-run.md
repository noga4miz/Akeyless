# Dynamic secret run (2026-12-20, partial - stopped at step 2)

Run on the host with the akeyless CLI (builder token, values never printed). Postgres and the gateway are containers on lab net.

1. Target `/Candidate GitHub Access/login/noga4miz/lab-postgres-target` (db-type postgres, host postgres, port 5432): CREATED ("successfully created").
2. Dynamic secret `/Candidate GitHub Access/login/noga4miz/lab-postgres-dynamic` (gateway-url http://127.0.0.1:8000, user-ttl 2m): FAILED, exit code 1:

   `failed to create producer: Desc: Failed to create ds producer. Status 401 Unauthorized, Error: NotAllowedForThisGateway. Message: Invalid client credentials - AccessId **** isn't authorized to perform actions on this route`

Cause (guess, not verified): the gateway only accepts access ids listed in its allowed/admin access list; the builder access id is not in it.
Steps 3 (reader fetch) and 4 (DB proof) not run. Object left in the account: the Target only.

## Update 2026-12-20 (second run, after explicit user approval)

- Reader token: `gateway-get-allowed-access` for names defaults/admin/general/lab-reader returned 404 NotFound (not 401), so the reader IS allowed on the config route. There is no list command; entry names are unknown.
- Created allowed access `lab-builder-allowed` (permission `dynamic_secret` only, id 4258647, cluster 96637, is_valid true) with the builder access id. Undo: `akeyless gateway-delete-allowed-access --name lab-builder-allowed --gateway-url http://127.0.0.1:8000` (with the reader token).
- Dynamic Secret create retried twice (second after 20 s): still 401 NotAllowedForThisGateway. Gateway log confirms the denied id equals the builder id. Error does not name any permission, so no permission was added.
- Not run: reader fetch, DB proof. Object in account: Target only (+ the allowed access above).

## Update 2026-12-20 (third run, after explicit user approval)

- Updated allowed access `lab-builder-allowed` on the local gateway to permissions `defaults,general,dynamic_secret` (updated_at 17:36:04Z, is_valid true). `admin` NOT used; `targets` not tried (not needed, see below). Undo: `akeyless gateway-delete-allowed-access --name lab-builder-allowed --gateway-url http://127.0.0.1:8000` (reader token).
- Dynamic Secret create retried: the gateway error `401 NotAllowedForThisGateway` is GONE (the gateway now accepts the builder). New error, exit code 1:
  `failed to create producer: Failed to create ds producer. Status 403 Forbidden. ... Body: missing read permissions on target "/Candidate GitHub Access/login/noga4miz/lab-postgres-target" for access id "<builder id>"`
- Cause (fact from the message, origin = Akeyless role of the builder, not the gateway): the builder role has no `read` capability on the Target path. Not widened (outside approval).
- Not run: reader fetch, DB proof (no Dynamic Secret exists). In the account: Target + the allowed access only.
- `checks/test_lab.py`: item name changed from `pg-dynamic-ro` to `lab-postgres-dynamic`; the dynamic check stays conditional (skips while the item does not exist).

## Update 2026-12-20 (diagnosis, read-only)

Builder `describe-permissions` and `target get/get-details/list` show read, list, update, delete, create on the Target. See docs/lab-journal.md, B5a-gateway-2 diagnosis. Create not retried.

## Update 2026-12-20 ~19:43 IST (retry)

Create retried with the builder token, with and without the leading slash in the Target name: both 403 "missing read permissions on target" (no audit link or session id in the error). Gateway accepts the builder. Cause unexplained (TODO: verify). Flags: `--postgresql-statements`, `--postgresql-revoke-statement`. See docs/lab-journal.md, "B5a-gateway-2 retry".

## FINAL (2026-12-20): success after changing the Gateway identity

Diagnosis (correction): the Gateway 403 "missing read permissions on target ... for access id" named the lab-READER id, not the builder. An earlier note said builder; that was wrong. Creating a Dynamic Secret makes the GATEWAY read the Target with its own identity, and the Gateway was running with the reader key. Docs: https://docs.akeyless.io/docs/gateway-access-permissions (both scopes must allow; the primary Gateway identity needs its own RBAC policy, including an Administrative rule scoped to Gateway management) and https://docs.akeyless.io/docs/targets (list on the Target lets a user create dynamic secrets). No role was changed; the reader stays Read+List.

Fix (user approved "replace the Gateway identity"): in `docker/docker-compose.yml` the Gateway variables `GATEWAY_ACCESS_ID/KEY` now come from `AKEYLESS_BUILDER_ACCESS_ID/KEY` in `.env` (empty default, so `docker compose config` and CI stay safe). The Playwright B7 test still uses the reader key.

Results:
1. Gateway container recreated alone (postgres untouched). The Gateway log shows the builder id, not the reader id (compared by a script: True). Console answers (HTTP 307). The log also says "SDR: Engine not supported in tier": SDR is an unrelated engine, harmless.
2. B7 UI test in the container: 2 passed (the reader logs in).
3. `gateway-get-allowed-access --name lab-builder-allowed` now returns 404 NotFound: the entry is no longer present after the identity change. It is no longer needed. Nothing more is claimed.
4. Dynamic Secret create with the builder token (user-ttl 2m, `--postgresql-statements`, `--postgresql-revoke-statement`): "successfully created", exit code 0. `target get-details` was not used.
5. Reader fetch, `dynamic-secret/fetch_secret.py --type dynamic`: OK, keys `id, password, ttl_in_minutes, user`, password length 16 (values not printed).
6. DB proof from ANOTHER container (postgres:16 psql on `akeyless-lab-net`) as the temp user (name starts `tmp_Candidate_GitH_...`): `SELECT count(*)` on `public.lab_items` = 3; `INSERT` = "permission denied for table lab_items".
7. Expiry: admin check shows the role exists before the wait (1) and is gone after about 200 s (0); a login with the old temp credentials gives "password authentication failed".
8. `checks/` pytest: 16 passed. One check changed: `test_only_the_admin_db_user_exists` now ignores `tmp_*` roles (dynamic users live only for the TTL and the dynamic fetch check creates one). It failed once (1 failed, 15 passed) because a temp user existed; fixed; then 16 passed.

Not done: the CI fetch (B11); screenshots of the Target and Dynamic Secret in the console.
