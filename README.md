# University Admissions Portal

Use Node.js 22.13 or newer within the 22.x release line and npm. From the repository root, run `npm ci`. The two apps use the defaults in their respective `.env.example` files. To override them, copy the example to `.env` in the same directory before starting the app.

Run these commands in separate terminals from the repository root.

- `npm run dev -w api` starts Express on port 4000 (`PORT`).
- `npm run dev -w web` starts Next.js at <http://localhost:3000>. Its server forwards `/api/*` to `API_ORIGIN` (default `http://127.0.0.1:4000`). If you change the API port, update this origin too.

Check <http://localhost:3000/api/health> with both apps running. Expect HTTP 200 and `{"status":"ok"}`.

Run `npm run check` for lint, strict type checks and formatting. Run `npm run build` to compile both apps. For a production smoke test, use `npm run start -w api` and `npm run start -w web` after building.
