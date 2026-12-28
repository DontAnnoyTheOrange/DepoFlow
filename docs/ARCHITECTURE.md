# Architecture

## System

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| P[proxy.ts<br/>session refresh, route guard]
  subgraph Vercel[Next.js on Vercel]
    P --> SC[Server Components<br/>read data]
    P --> SA[Server Actions<br/>Zod validation, role check]
  end
  subgraph Supabase
    AUTH[Auth]
    API[Data API]
    DB[(PostgreSQL<br/>RLS, triggers, constraints)]
    AUTH --> DB
    API --> DB
  end
  SC -->|as the signed-in user| API
  SA -->|as the signed-in user| API
  SA --> AUTH
  P --> AUTH
```

**Why it is built this way**

- The browser never talks to the database directly. Every read and write goes through the server using the signed-in user's own session.
- Permissions are enforced in the database (RLS). A bug in a page cannot show a rep another rep's records.
- Stage history, completion times and authorship are set by database triggers, so no client can forge or skip them.
- No service-role key is used anywhere in the app.

## Folders

| Path | Contents |
|---|---|
| `src/app` | Pages and layouts |
| `src/actions` | All writes |
| `src/components` | Interface pieces; `ui/` holds the basics |
| `src/lib` | Validation schemas, dates and money, Supabase client, types |
| `supabase` | Migrations and development seed |
| `tests`, `scripts/local-stack` | Tests and the throwaway backend they run against |

## Use cases

```mermaid
flowchart LR
  Rep((Sales<br/>Representative))
  Mgr((Sales<br/>Manager))
  Adm((Super<br/>Admin))
  subgraph DepoFlow
    U1([Log in and out])
    U2([Manage own contacts and deals])
    U3([Create and edit companies])
    U4([Move deals in the pipeline])
    U5([Log activities])
    U6([Manage follow-up tasks])
    U7([View dashboard])
    U8([See all team records])
    U9([Assign and reassign])
    U10([Archive companies])
    U11([Activate users and set roles])
  end
  Rep --> U1 & U2 & U3 & U4 & U5 & U6 & U7
  Mgr --> U8 & U9 & U10
  Adm --> U11
  Mgr -. includes all of .-> Rep
  Adm -. includes all of .-> Mgr
```

## Activity: new customer lead (SRS 6.1)

```mermaid
flowchart TD
  A([Inquiry received]) --> B[Search contacts]
  B --> C{Found?}
  C -- No --> D[Create contact]
  D --> E{Email or phone already used?}
  E -- Yes --> F[Show warning with owner]
  F --> G{Same person?}
  G -- Yes --> H([Ask the owner or a manager])
  G -- No --> I[Save anyway]
  E -- No --> I
  C -- Yes --> J[Open contact]
  I --> J
  J --> K[Create deal in Lead]
  K --> L[Log first interaction]
  L --> M[Schedule follow-up task]
  M --> N([Done])
```

## Activity: deal progression (SRS 6.2)

```mermaid
flowchart TD
  A([Deal in Lead]) --> B[Contact customer: Contacted]
  B --> C[Send proposal: Proposal]
  C --> D{Accepted?}
  D -- Yes --> W[Won]
  D -- No --> L[Lost]
  W & L --> R[Database stamps closing time and records the change]
  R --> E([Excluded from pipeline value])
```

## Activity: follow-up task (SRS 6.3)

```mermaid
flowchart TD
  A([Create task]) --> B[Link contact or deal, set assignee, due time, priority]
  B --> C{Valid and permitted?}
  C -- No --> B
  C -- Yes --> D[Shows in assignee's list]
  D --> E{Due time passed?}
  E -- Yes --> F[Marked overdue, counted on the Tasks menu]
  E -- No --> G[Upcoming or due today]
  F & G --> H[Mark completed]
  H --> I([Database records completion time])
```
