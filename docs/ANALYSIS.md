# Requirements analysis

## Summary of the documents

**Project Plan** (authoritative for milestones): a seven-day MVP, 26 December 2026 to 1 January 2027. Modules: authentication, dashboard, companies, contacts, deals and pipeline, activities, tasks, settings. Excludes marketing automation, external messaging, AI scoring, workflow automation, customer portal and commissions. Seed target: 10 companies, 25 contacts, 15 deals.

**SRS** (authoritative for behaviour): FR-001 to FR-069, NFR-001 to NFR-025, BR-001 to BR-015, three roles (Super Admin, Sales Manager, Sales Representative), five pipeline stages, archiving in place of deletion.

## Repository and Supabase assessment (26 December)

- The `DepoFlow` repository was empty. Nothing to reuse, and nothing that could be broken.
- The only Supabase project visible was **HarvestGo**, a different system. It was not touched.
- 28 December: a new **DepoFlow** Supabase project (region eu-west-1, Ireland) was connected, found empty and set up.
- 31 December: replaced by **DepoFlow SG** (`idqnmznlixjzdpdosovy`, region ap-southeast-1, Singapore), with all four migrations applied. The Ireland project is paused.

## Gaps, conflicts and the decisions taken

These are defaults. Each needs the project owner's confirmation.

| # | Issue | Decision |
|---|---|---|
| 1 | The brief asks to delete companies and contacts; the SRS says archive | Archive and restore. The database grants no delete on companies, contacts, deals or activities |
| 2 | Deleting tasks vs NFR-025 (completed tasks must not silently disappear) | Only tasks that are not completed can be deleted, by their creator or a manager |
| 3 | SRS deals table has no `archived_at`, but FR-035 requires archiving | Column added |
| 4 | "Active lead" (FR-010) is undefined | A non-archived contact with status Lead or Prospect |
| 5 | Contact status values are undefined | Lead, Prospect, Customer, Inactive |
| 6 | "Sales performance" (FR-016) is undefined | Value of won deals per month for six months. `closed_at` added to support it |
| 7 | No permission matrix | See [DATABASE.md](DATABASE.md#who-can-do-what) |
| 8 | A manager may assign a task on another rep's contact | The assignee can see that contact while the task is open, but cannot edit it or open deals on it |
| 9 | The brief allows tasks on companies; the SRS and Plan require a contact or deal | SRS followed. Company pages show tasks through their contacts and deals |
| 10 | Currency and timezone unspecified | Philippine peso; default `Asia/Manila`, changeable per user |
| 11 | How internal accounts are created | Created in the Supabase dashboard, inactive until a Super Admin activates them. The app never holds the service-role key |
| 12 | Duplicate contacts (FR-031): block or warn? | Warn on the same email or phone, with "Save anyway" |
| 13 | Reminders | In-app: overdue count on Tasks, due-today and overdue views. No email or push (Phase 2 in both documents) |
| 14 | Can activities be edited? | No. History is append-only |

## Additional recommendations (not in the documents)

- Self-service password reset by email.
- A searchable picker for contacts once there are more than a few hundred.
- An audit log of role changes and reassignments.
- Daily database backups before real customer data goes in (check what your Supabase plan includes).
- A separate Supabase project for testing, apart from production.

## Deviations from the requested stack

- **shadcn/ui:** the component registry could not be reached while building, so the components in `src/components/ui` are hand-written in the same style on Radix primitives.
- **Versions:** TypeScript 5.9, ESLint 9 and TanStack Table 8 were chosen over newer majors for compatibility with the rest of the tooling.

## Schedule status (as of 28 December)

| Day | Scope | Status |
|---|---|---|
| 1 | Analysis, diagrams, migrations, RLS, seed | Built. Documents await owner approval |
| 2 | Authentication, protected routes, layout | Built and tested locally |
| 3 | Companies, contacts | Built and tested locally |
| 4 | Deals, Kanban | Built and tested locally |
| 5 | Activities, tasks, reminders | Built and tested locally |
| 6 | Dashboard, QA | Built and tested locally |
| 7 | Deployment, documentation | Documentation written. Database set up on hosted Supabase. **App not yet deployed** to Vercel |

## Known limitations

- The app has not been run against hosted Supabase or deployed to Vercel. Only the database structure and rules were compared there.
- No email or push reminders, and no self-service password reset.
- Dropdowns list up to 1,000 records. The pipeline shows up to 300 deals; detail pages show up to 100 related records and 50 activities.
- Cards cannot be manually ordered within a pipeline column.
- Screens do not update live when a colleague makes a change; reload to see it.
- Archiving a contact or company does not archive its deals.
- Browser tests cover Chromium only. Safari, Firefox and real phones are untested.
- No load or performance testing (NFR-001).
- The walkthrough recording listed in the Project Plan has not been made.
- One lint warning: React Compiler skips the TanStack Table component, which is expected for that library.
