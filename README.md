# DepoFlow

Internal CRM for The Depot Station: companies, contacts, a five-stage sales pipeline, activity history, follow-up tasks, a dashboard and team access control.

Next.js (App Router) · React · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, Row Level Security)

## Quick start

1. `npm install`
2. Create a Supabase project and apply the files in `supabase/migrations/` in order.
3. `cp .env.example .env.local` and fill in the two values.
4. Create your first user and make them Super Admin.
5. `npm run dev`, then open http://localhost:3000.

Full steps: [docs/SETUP.md](docs/SETUP.md).

## Documentation

| Document | Contents |
|---|---|
| [ANALYSIS.md](docs/ANALYSIS.md) | Summary of the SRS and Project Plan, gaps, conflicts, decisions, schedule status, known limitations |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture, use case and activity diagrams |
| [DATABASE.md](docs/DATABASE.md) | ERD, schema, constraints, access rules |
| [TRACEABILITY.md](docs/TRACEABILITY.md) | Each requirement mapped to code and test |
| [SETUP.md](docs/SETUP.md) | Installation, Supabase, environment, deployment |
| [USER_GUIDE.md](docs/USER_GUIDE.md) | How the sales team uses it |
| [TESTING.md](docs/TESTING.md) | How to test, and the latest results |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build, serve |
| `npm run lint` / `typecheck` | ESLint, TypeScript |
| `npm test` | Unit tests |
| `npm run test:db` | Security and business-rule tests (local backend only) |
| `npm run test:e2e` | Browser tests (local backend only) |
