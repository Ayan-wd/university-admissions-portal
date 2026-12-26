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
