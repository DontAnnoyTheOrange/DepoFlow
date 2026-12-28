# Testing and validation

## Results, 28 December 2026

Environment: local PostgreSQL 16, Supabase Auth v2.180.0, PostgREST 13.0.4, Google Chrome. **Not** hosted Supabase.

After the migrations were applied to the hosted project, its columns, constraints, functions, grants, policies and triggers matched the local database, and the index definitions differed only in how one schema name is printed. No application tests were run against it. `npm run test:db` needs the seed data loaded.

| Command | Result |
|---|---|
| `npm run lint` | 0 errors, 1 warning (TanStack Table and React Compiler) |
| `npm run typecheck` (includes `tsc --noEmit`) | Passed |
| `npm run build` | Passed |
| `npm test` | 11 of 11 passed |
| `npm run test:db` | 20 of 20 passed |
| `npm run test:e2e` | 5 of 5 passed |

## What is covered

Login and rejection, disabled accounts, anonymous access, role changes, record ownership, duplicate warning, stage history, task completion and deletion rules, archiving, dashboard pipeline value, the new-lead workflow with mouse drag-and-drop, expired session, and a 375px phone layout.

## Found and fixed during testing

- A rep assigned a task on another rep's contact could not complete it.

## Not covered

Some requirements rely on code review or screenshots only (see [TRACEABILITY.md](TRACEABILITY.md)). Not tested: hosted Supabase, Vercel, Safari, Firefox, real devices, touch dragging, tablet widths, load.

## Running the tests

`npm test` needs nothing else. The other two need the throwaway local backend and **refuse or must never be pointed at real data**.

It needs PostgreSQL 16 plus two release binaries, placed in one folder:
[PostgREST](https://github.com/PostgREST/postgrest/releases) (`postgrest`) and [Supabase Auth](https://github.com/supabase/auth/releases) (`auth` and its `migrations/`). This script is written for Linux.

```bash
STACK_BIN=~/stack ./scripts/local-stack/start.sh
node scripts/local-stack/users.mjs
psql -h /tmp -p 54322 -U postgres -d depoflow -f supabase/seed.sql
cp .env.test.local .env.local   # back up your own .env.local first; remove the TEST_ line
npm run test:db
npm run build && npm run test:e2e   # set CHROME_PATH, or run: npx playwright install chromium
./scripts/local-stack/stop.sh
```

Restart the stack before repeating a run, so tests start from clean data.
