# Setup, configuration and deployment

## What is code and what you do by hand

| Already in the code | You do in a dashboard |
|---|---|
| Tables, indexes, constraints, triggers | Create the Supabase project |
| RLS policies and permissions | Turn off public sign-ups |
| Seed data | Create user accounts and promote the first Super Admin |
| Application and tests | Set environment variables, connect Vercel |

## 1. Install tools

Install [Node.js 22 LTS](https://nodejs.org), [Git](https://git-scm.com) and an editor such as VS Code. Check with `node -v` and `git --version`.

## 2. Get the project

```bash
git clone https://github.com/DontAnnoyTheOrange/DepoFlow.git
cd DepoFlow
npm install
```

## 3. Create the Supabase project

1. Sign in at https://supabase.com/dashboard.
2. **New project**, name it `depoflow`, choose the Singapore region, set a strong database password and keep it in a password manager.
3. Do not reuse another system's project (for example HarvestGo).

## 4. Create the tables and security rules

In **SQL Editor**, run these files one at a time, in order. Paste the whole file, then **Run**.

1. `supabase/migrations/20261226000100_schema.sql`
2. `supabase/migrations/20261226000200_rules_and_rls.sql`
3. `supabase/migrations/20261226000300_functions.sql`
4. `supabase/migrations/20261228000100_rls_performance.sql`

The `DepoFlow SG` project (`idqnmznlixjzdpdosovy`, Singapore) already has all four applied, so skip to step 5 for it.

The second file enables Row Level Security, so there is no separate RLS step. Run each only once.

With the Supabase CLI instead: `npx supabase init`, `npx supabase link --project-ref <ref>`, `npx supabase db push`.

## 5. Configure authentication

1. **Authentication > Sign In / Providers**: keep Email enabled and turn **Allow new users to sign up** off.
2. **Authentication > Users > Add user > Create new user**: your email and a strong password, with auto-confirm on.
3. In **SQL Editor**, make yourself the first Super Admin:

```sql
update public.profiles
set role = 'super_admin', is_active = true, full_name = 'Your Name'
where email = 'you@yourcompany.com';
```

4. For each teammate: add the user the same way, then in DepoFlow open **Settings > Team**, choose a role and press **Activate**.

**Forgotten password** (no reset screen yet): run this in SQL Editor, then ask the person to change it in Settings.

```sql
update auth.users
set encrypted_password = extensions.crypt('a-temporary-password', extensions.gen_salt('bf'))
where email = 'teammate@yourcompany.com';
```

## 6. Environment variables

```bash
cp .env.example .env.local
```

Fill in the project URL and the **publishable** key from **Project Settings > API Keys**. Never put the secret or service-role key in this app.

## 7. Check security

Open **Advisors > Security Advisor** in Supabase and resolve anything it reports. In **Table Editor**, all six tables should show RLS enabled.

## 8. Run locally

```bash
npm run dev
```

Open http://localhost:3000. Optional test data (**development projects only**): run `supabase/seed.sql` in SQL Editor after at least one user is active. Remove it with `supabase/seed_remove.sql`.

## 9. Test

See [TESTING.md](TESTING.md).

## 10. GitHub

The repository is already connected. For new work: `git checkout -b my-change`, commit, `git push -u origin my-change`, then open a pull request. `.env` files are ignored; never commit keys.

## 11. Deploy to Vercel

1. Sign in at https://vercel.com with GitHub.
2. **Add New > Project**, import `DepoFlow`. Keep the detected Next.js settings.
3. Add the environment variables below, then **Deploy**.

## 12. Production variables

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production publishable key |

After changing either, redeploy. In Supabase, set **Authentication > URL Configuration > Site URL** to the Vercel address.

## Release checklist

- [ ] Production project has **no seed data**
- [ ] Sign-ups are off; Security Advisor is clean
- [ ] Log in, create a contact, move a deal, complete a task
- [ ] A rep cannot see another rep's contact
- [ ] Check on a real phone
- [ ] Backups understood for your Supabase plan
