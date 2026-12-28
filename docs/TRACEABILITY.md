# Requirements traceability matrix

Verification key: **Unit** = `tests/unit/rules.test.ts`, **Database** = `tests/integration/security.test.ts`, **Browser** = `tests/e2e/crm.spec.ts`. "Code review only" and "Manual screenshot" mean no automated test covers it yet. Paths are under `src/` unless stated.

## Functional requirements

| ID | Requirement | Implementation | Verification |
|---|---|---|---|
| FR-001 | Log in | actions/auth.ts, app/login | Database, Browser |
| FR-002 | Log out | actions/auth.ts | Browser |
| FR-003 | Sessions and expiry | proxy.ts | Browser |
| FR-004 | Protect routes and data | proxy.ts, lib/auth.ts, RLS | Database, Browser |
| FR-005 | Role permissions | RLS, triggers, lib/auth.ts | Database |
| FR-006 | Handle unauthorised access | lib/action-utils.ts, not-found page | Database |
| FR-007 | Dashboard metrics | app/(app)/dashboard | Browser (page loads), manual screenshot |
| FR-008 | Open pipeline value | dashboard_metrics() | Database |
| FR-009 | Won deal count | dashboard_metrics() | Database |
| FR-010 | Active leads | dashboard_metrics() | Manual screenshot |
| FR-011 | Tasks due today | dashboard_metrics(), lib/format.ts | Unit (day boundary) |
| FR-012 | Counts and values by stage | dashboard_metrics(), route-line.tsx | Manual screenshot |
| FR-013 | Recent activities | activity-timeline.tsx | Manual screenshot |
| FR-014 | Upcoming tasks | dashboard, task-list.tsx | Manual screenshot |
| FR-015 | Overdue tasks | dueState(), dashboard, tasks page | Unit, Browser |
| FR-016 | Sales performance chart | sales-chart.tsx | Manual screenshot |
| FR-017 | Create companies | saveCompany | Browser |
| FR-018 | View companies | companies pages | Browser |
| FR-019 | Update companies | saveCompany | Code review only (UI edit not automated) |
| FR-020 | Archive companies | setCompanyArchived | Database |
| FR-021 | Search companies | companies page | Code review only |
| FR-022 | Company contacts and deals | companies/[id] | Code review only |
| FR-023 | Create contacts | saveContact | Database, Browser |
| FR-024 | View contacts | contacts pages | Browser |
| FR-025 | Update contacts | saveContact | Database, Browser |
| FR-026 | Archive contacts | setContactArchived | Browser |
| FR-027 | Search name, email, phone | contacts page | Browser (name only) |
| FR-028 | Filter status and representative | contacts page | Code review only |
| FR-029 | Optional company | contacts.company_id | Unit, Database |
| FR-030 | Assign contacts | saveContact, guard_owned_record | Database |
| FR-031 | Duplicate check | find_duplicate_contacts() | Database, Browser |
| FR-032 | Create deals | saveDeal | Database, Browser |
| FR-033 | View deals | deals/[id] | Browser |
| FR-034 | Update deals | saveDeal, moveDeal | Database (database), E (stage) |
| FR-035 | Archive deals | setDealArchived | Code review only |
| FR-036 | Assign deals | saveDeal | Database |
| FR-037 | Numeric value | deals.value | Unit |
| FR-038 | Expected close date | deals.expected_close_date | Unit (form schema) |
| FR-039 | Deal needs contact | NOT NULL foreign key | Unit |
| FR-040 | Optional company | deals.company_id | Database |
| FR-041 | Kanban board | pipeline-board.tsx | Browser |
| FR-042 | Five stages | deal_stage type | Database, Browser |
| FR-043 | Drag and drop | pipeline-board.tsx | Browser (mouse) |
| FR-044 | Persist stage | moveDeal | Database, Browser |
| FR-045 | Stage history | log_deal_stage trigger | Database, Browser |
| FR-046 | Filter deals | pipeline page | Code review only |
| FR-047 | Stage survives refresh | database | Browser |
| FR-048 | Create activities | logActivity | Browser |
| FR-049 | Activity types | activity_type type | Unit, Database |
| FR-050 | Description | activities.description | Browser |
| FR-051 | Contact or deal required | check constraint | Unit |
| FR-052 | Chronological order | activity-timeline.tsx | Database (history order) |
| FR-053 | Author recorded | activities.created_by | Database |
| FR-054 | Timestamp automatic | column default | Database |
| FR-055 | History kept on archive | restrict keys, no delete grant | Database |
| FR-056 | Create tasks | saveTask | Database, Browser |
| FR-057 | Assign tasks | saveTask | Database |
| FR-058 | Due date and time | tasks.due_at | Unit, Browser |
| FR-059 | Four priorities | task_priority type | Unit |
| FR-060 | Four statuses | task_status type | Unit, Database |
| FR-061 | Complete tasks | setTaskStatus | Database, Browser |
| FR-062 | Identify overdue | dueState() | Unit, Browser |
| FR-063 | Due today and upcoming | tasks page views | Unit |
| FR-064 | Link contact or deal | tasks foreign keys | Database |
| FR-065 | Completion timestamp | task_completion trigger | Database |
| FR-066 | Edit own profile | saveProfile | Code review only |
| FR-067 | Manage team membership | updateMember | Database, Browser |
| FR-068 | Manage roles | updateMember, guard_profile | Database |
| FR-069 | Block disabled users | RLS, requireUser() | Database, Browser |

## Non-functional requirements

| ID | Requirement | Implementation | Verification |
|---|---|---|---|
| NFR-001 | Reasonable performance | Server rendering | Not measured |
| NFR-002 | Indexes and pagination | migrations, list pages | Code review only |
| NFR-003 | No oversized loads | page sizes and limits | Code review only |
| NFR-004 | Authentication required | proxy.ts, RLS | Database, Browser |
| NFR-005 | RLS enforces access | migrations | Database |
| NFR-006 | No secrets in browser | only publishable key used | Code review only |
| NFR-007 | Server-side authorisation | requireUser(), RLS | Database |
| NFR-008 | Validate input | lib/schemas.ts, constraints | Unit |
| NFR-009 | No restricted access | RLS | Database |
| NFR-010 | No service-role exposure | app never uses it | Code review only |
| NFR-011 | Consistent interface | shared components | Manual screenshot |
| NFR-012 | Validation messages | record-form.tsx | Browser |
| NFR-013 | Action feedback | toasts | Browser |
| NFR-014 | Loading, empty, success, error states | loading.tsx, error.tsx, EmptyState | Code review only |
| NFR-015 | Modern desktop browsers | standard web APIs | Browser (Chromium only) |
| NFR-016 | Mobile and tablet | responsive layout | Browser (375px); tablet not tested |
| NFR-017 | Deployable to Vercel | standard Next.js | Production build passes; not deployed |
| NFR-018 | Modular code | folder structure | Code review only |
| NFR-019 | TypeScript | whole app | typecheck |
| NFR-020 | Versioned migrations | supabase/migrations | Code review only |
| NFR-021 | Documentation | docs/ | Code review only |
| NFR-022 | Foreign keys | migrations | Database |
| NFR-023 | Required and allowed values | constraints, enums | Unit, Database |
| NFR-024 | UTC timestamps | timestamptz, lib/format.ts | Unit |
| NFR-025 | No silent deletion | grants and policies | Database |

## Business rules

| ID | Rule | Enforced by | Verification |
|---|---|---|---|
| BR-001 | Contact has first and last name | constraint | Unit |
| BR-002 | Contact optionally in a company | nullable key | Unit, Database |
| BR-003 | Deal has a contact | NOT NULL key | Unit |
| BR-004 | Deal optionally has a company | nullable key | Database |
| BR-005 | Deal has a valid stage | enum | Database |
| BR-006 | Won and Lost are closed | deal_stage_dates | Database |
| BR-007 | Closed deals excluded from pipeline | dashboard_metrics() | Database |
| BR-008 | Activity has contact or deal | check | Unit |
| BR-009 | Task has user and due date | NOT NULL | Database |
| BR-010 | Completion time retained | trigger, delete policy | Database |
| BR-011 | Only authorised users assign | guard_owned_record | Database |
| BR-012 | Disabled accounts blocked | RLS | Database, Browser |
| BR-013 | Archiving keeps relationships | restrict keys | Database |
| BR-014 | Stage changes recorded | log_deal_stage | Database, Browser |
| BR-015 | Metrics from real records | dashboard_metrics() | Database |
