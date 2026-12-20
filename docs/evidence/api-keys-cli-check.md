# CLI check of both API keys (2026-12-20)

Source of truth: `docs/evidence/api-keys-cli-check.raw.txt` (redacted raw output). Environment: Akeyless CLI 1.158.0 against the real system. Branch: `akeyless/B5a-users-dynamic-secret`.

Keys: `lab-reader` (Read + List, the old `Cli` key) and `lab-builder` (role `lab-builder-role`). Access IDs and Access Keys come only from `.env` and are never written here (shown as `p-****`). Secret values were never printed; only their length was checked.

## Result table (operation x key)

| Operation | Expected reader | Actual reader | Expected builder | Actual builder |
|---|---|---|---|---|
| auth (access_key) | ok | ok | ok | ok |
| read `MySecret` | allow | allow (value length 6) | allow | allow (value length 6) |
| list-items | allow | allow, `client_permissions` = read, list | allow | allow, `client_permissions` = read, list, update, delete, create |
| create static secret | deny | deny, 401 UnauthorizedAccess | allow | allow (created, read length 12) |
| update secret value | not run | not run | allow | allow (length 12 -> 13) |
| delete item | deny | deny, 401 UnauthorizedAccess (non-existing name, nothing deleted) | allow | allow (deleted; a read afterwards gives 404 NotFound, so it is gone) |
| `target list` | allow or deny, unknown | exit 0, `targets` = null | unknown | exit 0, `targets` = null, `next_page` = `e30=` (unexplained) |
| `target create db` | deny | 401 (earlier check, B5a) | allow | NOT tested yet |
| describe-permissions on `MySecret` | - | read, list | - | read, list, update, delete, create |
| list-roles, auth-method list | unknown | exit 0, empty (null) | unknown | exit 0, empty (null) |
| get-role, describe-role-am-assoc | unknown | exit 0, empty (null) | unknown | exit 0, empty (null) |

The builder test secret was named `PlaywrightPermCheck_<timestamp>` and was deleted by the same run (cleanup).

## Commands used (flags only, no values)

- `akeyless auth --access-type access_key --json`
- `akeyless get-secret-value -n <name>`
- `akeyless list-items -p <path>`
- `akeyless create-secret -n <name> -v <value>`
- `akeyless update-secret-val -n <name> -v <value>`
- `akeyless delete-item -n <name>`
- `akeyless target list --gateway-url <url>`
- `akeyless list-roles`
- `akeyless auth-method list`
- `akeyless get-role -n <role>`
- `akeyless describe-role-am-assoc`
- `akeyless describe-permissions -p <path> -t item`

## Redacted outputs (from the raw file)

Reader, create static secret (exit 1):

```
failed to create the requested secret: Desc: failed to obtain upload secret credentials, Error: Desc: Failed to get upload secret creds. Status 401 Unauthorized, Error: UnauthorizedAccess. Message: account id: acc-..., access id: ****. unauthorized access for access id ****. Please contact ...
```

Reader, delete a non-existing item (exit 1):

```
failed to delete item /Candidate GitHub ****: Desc: Failed to delete item. Status 401 Unauthorized, Error: UnauthorizedAccess. Message: account id: acc-..., access id: ****. unauthorized access for access id ****. Please contact your account admin ...
```

Builder, the cycle (all exit 0): `A new secret named ... was successfully created`, read length 12, `The value of secret ... was successfully updated`, read length 13, `Item ... was successfully deleted`. Then the confirm step (exit 1): `failed to get the value of the requested secrets: ... Status 404 Not Found, Error: NotFound.`

`target list` (both keys): `{"targets": null, "next_page": ""}`; for the builder `next_page` is `"e30="`.

describe-permissions on `MySecret`: reader `["read","list"]`, builder `["read","list","update","delete","create"]`.

## What this shows

- Reader is really Read + List only on `MySecret`: create and delete are refused with 401.
- Builder can run the full static-secret cycle (create, read, update, delete).
- Surprise: builder can also update and delete the existing `MySecret`, so its rule covers existing items in the folder, not only new ones.
- list-roles, auth-method list, get-role and describe-role-am-assoc return exit 0 but empty for both keys. So the role rules and the link between the renamed auth method and its role could NOT be viewed with these keys (likely missing management permission, unverified). Only the console or an admin key shows the rules.

## Open items

- TODO: verify the scope of the reader rule: `MySecret` only, or the whole folder `/Candidate GitHub Access/login/noga4miz/*`.
- TODO: verify the auth-method to role link after the rename `Cli` -> `lab-reader` (not visible through the CLI with these keys).
- TODO: verify `target create db` as builder (not tested yet).
- Unexplained: builder `target list` returns `next_page` = `e30=` while no targets are listed.
- TODO: verify the Gateway allows the builder access id for `dynamic_secret` and `targets`.
