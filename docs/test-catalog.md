# Test catalog

GENERATED FILE, do not edit by hand. Regenerate with `npm run catalog` (in `playwright-ts/`); source: `playwright-ts/scripts/gen-test-catalog.mjs`.

> **How to read the numbers.** Different places show different counts; they all come from the same code:
> - **33 catalog rows** = test cases, the table below (a test that runs for both users is one row).
> - **46 Playwright results** = the rows, plus the repeated runs (one run per user or per data row), plus the 2 login setups (they log in, they are not test cases).
> - **22 pytest checks** = the environment checks in `checks/` (not listed in the table; counted with `pytest --collect-only`).
> - **68 in total** = Playwright results + pytest checks.
> - Which tests run in CI and which only locally is not known to this generator, so it is not shown here.

It lists every test Playwright knows (`playwright test --list`): 33 rows (a data-driven test is one row per data row). The login setup is not listed.

Title format: `<ID> <Area>: <what is checked>`. Users: `restricted` = the read-only reader key, `builder` = the key that may create and delete.
"GATE-CLI" is a gate: the E2E tests start only if this one CLI login test passes.

| ID | What it checks | File | User | Origin |
|---|---|---|---|---|
| B21-4.1 | Gateways: the lab gateway row is Healthy for the builder and only Inactive for the reader | `tests/gateways.spec.ts` | restricted, builder | Added by us |
| B8.1-2 | Items create form: required fields, defaults, Finish disabled while empty | `tests/items-create-form.spec.ts` | restricted, builder | Added by us |
| B8.1-4 | Items create form: Cancel discards the typed data, nothing is created | `tests/items-create-form.spec.ts` | restricted, builder | Added by us |
| B8.1-1 | Items create form: fill the "Text" format, press Finish, the secret is created (builder) | `tests/items-create-form.spec.ts` | builder | Added by us |
| B8.1-1 | Items create form: fill the "JSON" format, press Finish, the secret is created (builder) | `tests/items-create-form.spec.ts` | builder | Added by us |
| B8.1-1 | Items create form: fill the "Key/value" format, press Finish, the secret is created (builder) | `tests/items-create-form.spec.ts` | builder | Added by us |
| B8.4-1 | Items: the restricted (reader) user cannot create a Static Secret | `tests/items-create.spec.ts` | restricted | Added by us |
| B22-3.3 | Items: Filter by name keeps only the matching rows | `tests/items.spec.ts` | restricted, builder | Added by us |
| B22-3.4 | Items: the New menu lists all item types | `tests/items.spec.ts` | restricted, builder | Added by us |
| B20-2.1 | Navigation: the side-menu link "Home" opens /console/home | `tests/navigation.spec.ts` | restricted, builder | Added by us |
| B20-2.1 | Navigation: the side-menu link "Items" opens /console/items | `tests/navigation.spec.ts` | restricted, builder | Added by us |
| B20-2.1 | Navigation: the side-menu link "Gateways" opens /console/gateways | `tests/navigation.spec.ts` | restricted, builder | Added by us |
| B8-1.1, B8-1.5 | Login: sign in, the session survives a page reload, Sign Out ends it | `tests/login.spec.ts` | restricted, builder | Required by the PDF |
| E2E-3.1 | Identity: the Access ID shown in the console, the CLI and .env is the same | `tests/e2e-identity.spec.ts` | restricted, builder | Added by us |
| E2E-3.2 | Identity: the Account ID shown in the console and by the CLI is the same | `tests/e2e-identity.spec.ts` | restricted, builder | Added by us |
| E2E-1 | Static Secret (builder): create in the console, check in console, CLI and API, delete, check it is gone | `tests/e2e.spec.ts` | builder | Required by the PDF |
| GATE-CLI | CLI gate: the builder profile can log in (E2E tests start only if this passes) | `tests/cli-canary.spec.ts` | builder | Added by us |
| B8-1.2 | Login: a wrong key is refused | `tests/login-negative.spec.ts` | none (no login) | Added by us |
| B8-1.3 | Login: Sign in with empty fields is refused | `tests/login-negative.spec.ts` | none (no login) | Added by us |
| B8-1.4 | Login: opening /console/items without a session shows the login page | `tests/login-negative.spec.ts` | none (no login) | Added by us |
| B8-1.4 | Login: opening /console/gateways without a session shows the login page | `tests/login-negative.spec.ts` | none (no login) | Added by us |
| B19.1-1 | CLI auth: a valid key returns a token (restricted user) | `tests/cli/auth.spec.ts` | restricted | Added by us |
| B19.1-2 | CLI auth: a valid key returns a token (builder user) | `tests/cli/auth.spec.ts` | builder | Added by us |
| B19.2-1 | CLI auth: a wrong (fake) key is refused (restricted user) | `tests/cli/auth.spec.ts` | restricted | Added by us |
| B19.3-1 | CLI Items: list-items of the test folder shows MySecret (reader) | `tests/cli/items-read.spec.ts` | restricted | Added by us |
| B19.3-2 | CLI Items: describe-item says MySecret is a STATIC_SECRET (reader) | `tests/cli/items-read.spec.ts` | restricted | Added by us |
| B19.3-3 | CLI Items: describe-permissions: the reader has only read and list on MySecret | `tests/cli/items-read.spec.ts` | restricted | Required by the PDF |
| B19.4-1 | CLI Items: get-secret-value of MySecret returns a value (reader; only the length is checked) | `tests/cli/items-read.spec.ts` | restricted | Required by the PDF |
| B19.5-1 | CLI Items: get-secret-value of a missing item is refused with 404 NotFound (reader) | `tests/cli/items-read.spec.ts` | restricted | Added by us |
| B19.6-1 | CLI Permissions: the reader cannot create a Static Secret (401 UnauthorizedAccess) | `tests/cli/permissions.spec.ts` | restricted | Added by us |
| B19.6-2 | CLI Permissions: the reader cannot delete an item (401 UnauthorizedAccess) | `tests/cli/permissions.spec.ts` | restricted | Added by us |
| B19.7-1 | CLI Items: the builder creates, reads and deletes a Static Secret | `tests/cli/secret-lifecycle.spec.ts` | builder | Added by us |
| API-1 | REST API (reader): log in with the key, read the lab secret metadata, reject a fake token, report a missing item | `tests/api/api-secret.spec.ts` | restricted | Added by us |
