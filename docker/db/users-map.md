# Lab database: users (optional user testing)

Database `labdb` (container `akeyless-lab-postgres`, reached from the Gateway as `postgres:5432`).
Table `public.lab_items` (id, name), 3 sample rows from `docker/db/seed.sh` (optional).

## Users that exist
- The admin user from `.env` (`POSTGRES_USER`, example `labadmin`). The Akeyless **Target** logs in with it to create temporary users.
- No other fixed users. (`lab_reader` and `lab_writer` were tried on 2026-12-20 and removed: the Dynamic Secret creates its own users.)

## Optional: user testing (not part of the assignment)
Each `get-value` of the Dynamic Secret creates a new temporary user with a random name and password, and drops it after the TTL. Possible checks, all NOT RUN YET:

| Check | Expected | Status |
|---|---|---|
| `get-value` returns a user + password | both present | TODO: verify |
| Login with it from another container (not from inside the DB container: local logins there ignore passwords) | works | TODO: verify |
| `select` on `lab_items` | allowed (creation statement grants SELECT) | TODO: verify |
| `insert` on `lab_items` | `permission denied` (no INSERT grant) | TODO: verify |
| Login after the TTL passed | fails | TODO: verify |
| Two `get-value` calls in a row | two different users | TODO: verify |
| More user types (for example read + insert) | create a second Dynamic Secret with other statements | optional |

Careful: the CLI's default creation statement says `GRANT CONNECT ON DATABASE postgres`. Our database is `labdb`, so pass our own statements with `labdb`.
