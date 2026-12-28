# Database

Source of truth: `supabase/migrations/`.

## Entity relationship diagram

```mermaid
erDiagram
  auth_users ||--|| profiles : "has"
  companies |o--o{ contacts : "employs"
  companies |o--o{ deals : "involved in"
  contacts ||--o{ deals : "has"
  contacts |o--o{ activities : "has"
  deals |o--o{ activities : "has"
  contacts |o--o{ tasks : "has"
  deals |o--o{ tasks : "has"
  profiles |o--o{ contacts : "assigned"
  profiles ||--o{ deals : "assigned"
  profiles ||--o{ tasks : "assigned"
  profiles ||--o{ activities : "writes"

  auth_users {
    uuid id PK
  }
  profiles {
    uuid id PK, FK
    text email
    text full_name
    app_role role
    boolean is_active
    text timezone
    timestamptz created_at
    timestamptz updated_at
  }
  companies {
    uuid id PK
    text name
    text industry
    text website
    text phone
    text address
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz archived_at
  }
  contacts {
    uuid id PK
    uuid company_id FK
    text first_name
    text last_name
    text email
    text phone
    contact_status status
    uuid assigned_to FK
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz archived_at
  }
  deals {
    uuid id PK
    uuid contact_id FK
    uuid company_id FK
    text title
    text description
    numeric value
    deal_stage stage
    date expected_close_date
    uuid assigned_to FK
    uuid created_by FK
    timestamptz closed_at
    timestamptz created_at
    timestamptz updated_at
    timestamptz archived_at
  }
  activities {
    uuid id PK
    uuid contact_id FK
    uuid deal_id FK
    uuid created_by FK
    activity_type activity_type
    text description
    timestamptz created_at
  }
  tasks {
    uuid id PK
    uuid contact_id FK
    uuid deal_id FK
    uuid assigned_to FK
    uuid created_by FK
    text title
    text description
    task_priority priority
    timestamptz due_at
    task_status status
    timestamptz completed_at
    timestamptz created_at
    timestamptz updated_at
  }
```

## Constraints

| Rule | Enforced by |
|---|---|
| First and last name required | NOT NULL and length checks |
| Deal needs a contact; value is zero or more | NOT NULL foreign key, check |
| Activity and task need a contact or a deal | Check constraint |
| Activity or task contact must match its deal | Trigger |
| Task has assignee and due time | NOT NULL |
| Completion time exists exactly when completed | Trigger and check |
| Assignee must be an active user | Trigger |

Foreign keys use `ON DELETE RESTRICT`, so linked history cannot be removed. `profiles` cascades from `auth.users`, but a user who owns records cannot be deleted: disable them instead. There are no unique constraints on contact email or phone because shared addresses are legitimate; duplicates are warned about instead.

## Indexes

Every foreign key; trigram indexes for company and contact name search; status, stage and archive filters; `tasks(assigned_to, due_at)` and open-task due dates; activity timelines by record and date.

## Audit trail

`created_by`, `created_at`, `updated_at` on records, and an append-only activity entry for every deal creation and stage change.

## Who can do what

| Action | Sales Representative | Sales Manager | Super Admin |
|---|---|---|---|
| Companies: view, create, edit | Yes | Yes | Yes |
| Companies: archive, restore | No | Yes | Yes |
| Contacts and deals: view | Assigned (plus contacts of own deals and open tasks) | All | All |
| Contacts and deals: create, edit, archive | Assigned | All | All |
| Reassign records | No | Yes | Yes |
| Activities | Add on visible records | Add anywhere | Add anywhere |
| Tasks: view and update | Assigned or created by them | All | All |
| Tasks: create for someone else | No | Yes | Yes |
| Team list | No | View | Manage roles and access |

Disabled and not-yet-activated accounts can read only their own profile. Anonymous visitors have no access.

## Seed data

`supabase/seed.sql` adds 10 companies, 25 contacts, 15 deals, 45 activities (30 written ones plus one per deal) and 20 tasks. All are fictional, use `example.com` addresses and have ids starting `5eed0000-`. Remove them with `supabase/seed_remove.sql`.
