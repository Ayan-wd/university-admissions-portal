# University Admissions Portal

Use Node.js 22.13 or newer within the 22.x release line and npm. From the repository root, run `npm ci`. The two apps use the defaults in their respective `.env.example` files. To override them, copy the example to `.env` in the same directory before starting the app.

Run these commands in separate terminals from the repository root.

- `npm run dev -w api` starts Express on port 4000 (`PORT`).
- `npm run dev -w web` starts Next.js at <http://localhost:3000>. Its server forwards `/api/*` to `API_ORIGIN` (default `http://127.0.0.1:4000`). If you change the API port, update this origin too.

Check <http://localhost:3000/api/health> with both apps running. Expect HTTP 200 and `{"status":"ok"}`.

Run `npm run check` for lint, strict type checks and formatting. Run `npm run build` to compile both apps. For a production smoke test, use `npm run start -w api` and `npm run start -w web` after building.

## PostgreSQL and Prisma

Use a dedicated development database. Copy `apps/api/.env.example` to `apps/api/.env` and replace the placeholders. For local PostgreSQL both URLs can target the same database. With Supabase, use the transaction pooler with `pgbouncer=true&connection_limit=5` for `DATABASE_URL` and a direct or session pooler connection for `DIRECT_URL`. Keep migration credentials in the migration environment. Never put either URL in the web app.

Run these commands from the repository root against a fresh development database.

```sh
npm run db:generate -w api
npm run db:deploy -w api
npm run db:seed -w api
npm run test:db -w api
```

The seed adds three demo programs and two 2027 intakes. Existing codes and names are preserved on repeat runs. Run integration tests only on disposable development or CI databases.

For schema changes, run `npm run db:migrate -w api -- --name describe_change` with a development role that can create a shadow database. Review the generated SQL, including custom checks for normalized user email and positive application versions. Use `db:deploy` for reviewed migrations in a separate release step.

## Authentication

Set the API's `WEB_ORIGIN` to the exact browser origin without a trailing slash (local default `http://localhost:3000`). Production requires an explicit origin. Use HTTPS for secure cookies. Sessions expire after eight hours. Send browser requests through the web app's relative `/api/auth` routes.

Only operators with database access should provision administrators. From the repository root in Bash, use the hidden prompt below. Replace the example name and email. The command refuses existing accounts, including agents. Passwords must be 12–256 characters.

```bash
(
  IFS= read -rs -p 'Admin password: ' password || exit 1
  printf '\n'
  printf '%s' "$password" | npm run --silent admin:create -w api -- "Demo Admin" "admin@example.invalid"
)
```

The API ignores forwarded addresses by default. Set `TRUSTED_PROXY` only to the addresses or CIDRs of known reverse proxies that sanitize forwarding headers. Until configured, requests through the same proxy share its IP limit. Before deployment verify the proxy chain and client addresses. PostgreSQL enforces 15-minute windows of 10 signup attempts per IP, 40 logins per IP and 10 logins per normalized account across both roles.

After applying migrations, run `npm run test:auth -w api` against a disposable test database. The suite creates temporary accounts and exercises login, session expiry, logout and rate limits.

## Application API

Signed-in users can fetch program and intake options from `GET /api/catalog`. `GET /api/applications` returns `items`, `total`, `page` and `pageSize` for the caller's scope. Pages start at 1 and contain 20 rows by default, up to 50. Filter by a single `status` enum value.

Agents create records with `POST /api/applications`. Send dates of birth as `YYYY-MM-DD`. Fetch a record at `GET /api/applications/:id`. To edit, PATCH the same URL with changed applicant fields and the current `version`. Admins can PATCH `/:id/status` under the same collection with only `status` and `version`, or DELETE the record. On HTTP 409, preserve unsaved input and reload the record before retrying.

Run `npm run test:applications -w api` against a disposable migrated and seeded database to check permissions, validation, pagination and concurrent edits.

## Agent portal

Open <http://localhost:3000/agent/signup> to register or <http://localhost:3000/agent/login> to sign in. The site root opens agent sign-in. From **My applications**, filter by review status, select a student to view or edit their record, or choose **New application**.

For the browser regression, start both apps with the default ports and a disposable migrated and seeded database. Run `npm run test:agent -w web` from the root with Google Chrome installed. The test uses headless Chrome, creates a synthetic agent and application, and leaves them in the test database. Each run counts toward local signup limits.

## Admin portal

Use [Admin sign-in](http://localhost:3000/admin/login) with an operator-provisioned account. **All applications** lists the submitting agent under each student. Open a record to edit details, update its review status, or confirm permanent deletion. Cancel or press Escape to dismiss the confirmation.

With both servers running on their default ports, run `npm run test:admin -w web` using Google Chrome and the same disposable database as the API. Build the API first. The test provisions a synthetic administrator using the API operator command and creates two agent accounts and applications. It deletes one test application and leaves the other records in the test database.

## Application list benchmark

Run `npm run benchmark -w api` with a dedicated PostgreSQL database named `admissions_bench` on `127.0.0.1`. Export `DATABASE_URL` with only `?connection_limit=5` in the query string and set `DIRECT_URL` to the same database. Run the migration and catalog seed commands above first. Use an empty database with no other clients. The script starts Express on a temporary loopback port and removes its synthetic rows on completion. Run this separately from CI because timings vary by host.

### Local baseline before joining related records

Measured on PostgreSQL 14.24, Node 22.22.1 and Prisma 6.19.3. The dataset contained 20,000 synthetic applications across 100 agents, 3 programs, 2 intakes and 4 statuses. Each agent owned 200 records. For each role and first-page size, the script sent 5 warmups followed by 50 sequential authenticated HTTP requests with no status filter. HTTP timing includes reading the JSON response from Express over loopback. It excludes Next.js, browser rendering and hosted network latency.

| Role  | Rows | JSON bytes | SELECTs | HTTP median / p95 (ms) | Summed SELECT median / p95 (ms) |
| ----- | ---: | ---------: | ------: | ---------------------: | ------------------------------: |
| Admin |   10 |      3,061 |       7 |           7.14 / 11.19 |                           1 / 2 |
| Admin |   50 |     15,140 |       7 |          10.24 / 13.15 |                           2 / 2 |
| Agent |   10 |      2,779 |       6 |            6.77 / 8.44 |                           0 / 0 |
| Agent |   50 |     13,748 |       6 |            7.26 / 9.29 |                           0 / 0 |

Prisma query events recorded two authentication reads, one page read and one total count per request. Programs and intakes took two batched reads. Admin lists used one additional read for submitting agents. The counts stayed constant at both page sizes. Three transaction-control statements bring the totals to 10 statements for admins and 9 for agents. Prisma reports whole milliseconds per statement, so sub-millisecond reads can register as zero. The test asserts query counts and row counts without enforcing a time threshold.

### Reducing network round trips

The updated list endpoint uses two parameterized SELECTs for both roles. The first joins the session to its user and checks expiry. The second reads the requested page, related names and total count in one snapshot. The browser starts the session and data requests together and waits for the role check before displaying records.

With the same local dataset and request counts, the updated endpoint returned the same response sizes and used no transaction-control statements. Local timings vary with machine load. The goal is fewer round trips to hosted PostgreSQL, so use browser timings for the end-to-end comparison.

| Role  | Rows | SELECTs | HTTP median / p95 (ms) | Summed SELECT median / p95 (ms) |
| ----- | ---: | ------: | ---------------------: | ------------------------------: |
| Admin |   10 |       2 |           6.52 / 10.63 |                           2 / 3 |
| Admin |   50 |       2 |          13.62 / 29.23 |                          5 / 11 |
| Agent |   10 |       2 |           6.65 / 11.60 |                           1 / 3 |
| Agent |   50 |       2 |           8.66 / 12.09 |                           1 / 2 |

### PostgreSQL plans

The script runs `EXPLAIN (ANALYZE, BUFFERS)` on a temporary copy of the same rows, first without indexes and then with copies of the two existing list indexes. Each query selects the newest 50 rows ordered by creation time and ID descending. The agent query also filters by owner. These are single page-query measurements with temporary-table buffers, excluding counts and relation reads.

| Scope | Before                                                                                | With the existing B-tree                                                   |
| ----- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Admin | Sequential scan of 20,000 rows, top-N heapsort, 385 local hits, 6.716 ms              | Backward scan on `(createdAt, id)`, 2 hits and 2 reads, 0.026 ms           |
| Agent | Sequential scan of 20,000 rows, 200 matches, top-N heapsort, 385 local hits, 1.114 ms | Backward scan on `(agentId, createdAt, id)`, 50 hits and 3 reads, 0.041 ms |

Both indexes removed the explicit sort. This run does not establish a benefit for extra status indexes or caching. The API reuses one Prisma client per process, defaulting to five connections unless the URL supplies a limit. A sample from `pg_stat_activity` during each ten-request burst showed five open connections. Budget the per-process limit across replicas against the database connection allowance.

Request logs contain the HTTP method, route template, response status and elapsed milliseconds. Query events are enabled only for the benchmark. To run browser checks on an alternate local port, set `TEST_WEB_PORT` to that port and match the API's `WEB_ORIGIN`.

## Hosted demo release

Use a dedicated Supabase project for synthetic data only. The Mumbai demo uses two PostgreSQL login roles. Keep their passwords in a secret manager. Never upload local environment files as deployment sources.

1. Give the migration role usage and create privileges on the public schema. In a release shell set both `DIRECT_URL` and `DATABASE_URL` to its TLS session pooler URL on port 5432. Run `npm run db:deploy -w api` and `npm run db:seed -w api`. The seed inserts three programs and two intakes and skips duplicate codes.
2. Revoke table access from PUBLIC, anon and authenticated before adding accounts. Grant the runtime role schema usage, read access to Program and Intake, select and insert on User, select/insert/delete on Session and select/insert/update/delete on AuthLimit and Application. Keep migration history and schema creation private. Recheck grants after schema changes.
3. Switch to the runtime role on the transaction pooler (port 6543) with `sslmode=require&pgbouncer=true&connection_limit=3`. Unset `DIRECT_URL`. Use the admin command above, then sign up two agents and submit one synthetic application per agent. The Mumbai database has both checked-in migrations, one administrator and the two sample records.
4. In Vercel Hobby, connect the same private repository to two projects with Node 22 and access to files outside each app root for the workspace lockfile. For Express use `apps/api`, generate Prisma Client before building, and serve the default export in `src/app.ts`. Set only the runtime `DATABASE_URL` as a sensitive production variable and set `WEB_ORIGIN` to the exact HTTPS web origin without a trailing slash.
5. For Next.js use `apps/web` and override the install command with `cd ../.. && npm ci --include=dev` so Next.js can resolve the root TypeScript dependencies. Set production `API_ORIGIN` to the stable HTTPS API origin. Rebuild after origin changes. Leave authenticated previews disabled. Check `/api/health` directly and through the web origin, then follow the [review guide](RECRUITER.md) in isolated browser sessions. Verify the session cookie is host-only, Secure, HttpOnly and SameSite=Lax, and that logout invalidates it.

Keep database integration tests and benchmarks on disposable local databases. Share temporary demo credentials privately and retire the accounts after review.

### Verified release

Both Vercel projects build [d046dbb](https://github.com/Ayan-wd/university-admissions-portal/commit/d046dbbb3cd588e4a9a95e53880023fe9c7093e0) from the private repository’s `master` branch. The [Express health endpoint](https://university-admissions-api-ayan-wd.vercel.app/api/health) and the [Next.js proxy](https://university-admissions-web-ayan-wd.vercel.app/api/health) both returned HTTP 200 with `{"status":"ok"}`. A future push to master can trigger both deployments. Apply compatible database migrations separately before releasing dependent code.

The live Chrome check passed on 27 December 2026 (Pakistan time). It verified signup, role-specific login, a Secure, HttpOnly, host-only SameSite=Lax session cookie, cross-agent denial (404), admin edits and status visibility after reload, cancellation and confirmed deletion, and a 401 after sign-out. The temporary records and test accounts were removed.
