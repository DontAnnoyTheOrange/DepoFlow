-- DepoFlow core schema (SRS section 7). UTC timestamps, UUID keys, archive instead of delete.
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create schema if not exists private;

create type public.app_role as enum ('super_admin', 'manager', 'sales_rep');
create type public.contact_status as enum ('lead', 'prospect', 'customer', 'inactive');
create type public.deal_stage as enum ('lead', 'contacted', 'proposal', 'won', 'lost');
create type public.activity_type as enum ('call', 'email', 'meeting', 'note', 'status_change');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.task_status as enum ('pending', 'in_progress', 'completed', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  role public.app_role not null default 'sales_rep',
  is_active boolean not null default false,
  timezone text not null default 'Asia/Manila',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  industry text check (char_length(industry) <= 80),
  website text check (char_length(website) <= 200),
  phone text check (char_length(phone) <= 40),
  address text check (char_length(address) <= 300),
  created_by uuid default auth.uid() references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete restrict,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 80),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 80),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  status public.contact_status not null default 'lead',
  assigned_to uuid references public.profiles (id) on delete restrict,
  created_by uuid default auth.uid() references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts (id) on delete restrict,
  company_id uuid references public.companies (id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text check (char_length(description) <= 4000),
  value numeric(14, 2) not null default 0 check (value >= 0),
  stage public.deal_stage not null default 'lead',
  expected_close_date date,
  assigned_to uuid not null references public.profiles (id) on delete restrict,
  created_by uuid default auth.uid() references public.profiles (id) on delete restrict,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.contacts (id) on delete restrict,
  deal_id uuid references public.deals (id) on delete restrict,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  activity_type public.activity_type not null,
  description text not null check (char_length(btrim(description)) between 1 and 4000),
  created_at timestamptz not null default now(),
  constraint activities_need_a_record check (contact_id is not null or deal_id is not null)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.contacts (id) on delete restrict,
  deal_id uuid references public.deals (id) on delete restrict,
  assigned_to uuid not null references public.profiles (id) on delete restrict,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text check (char_length(description) <= 4000),
  priority public.task_priority not null default 'medium',
  due_at timestamptz not null,
  status public.task_status not null default 'pending',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_need_a_record check (contact_id is not null or deal_id is not null),
  constraint tasks_completion_consistent check ((status = 'completed') = (completed_at is not null))
);

-- Indexes: relationships, filters, search and due dates (NFR-002).
create index companies_name_trgm on public.companies using gin (name extensions.gin_trgm_ops);
create index companies_active_idx on public.companies (name) where archived_at is null;
create index companies_created_by_idx on public.companies (created_by);
create index contacts_company_idx on public.contacts (company_id);
create index contacts_assigned_idx on public.contacts (assigned_to);
create index contacts_created_by_idx on public.contacts (created_by);
create index contacts_status_idx on public.contacts (status) where archived_at is null;
create index contacts_email_idx on public.contacts (lower(email));
create index contacts_search_trgm on public.contacts
  using gin ((first_name || ' ' || last_name) extensions.gin_trgm_ops);
create index deals_contact_idx on public.deals (contact_id);
create index deals_company_idx on public.deals (company_id);
create index deals_assigned_idx on public.deals (assigned_to);
create index deals_created_by_idx on public.deals (created_by);
create index deals_stage_idx on public.deals (stage) where archived_at is null;
create index activities_contact_idx on public.activities (contact_id, created_at desc);
create index activities_deal_idx on public.activities (deal_id, created_at desc);
create index activities_created_by_idx on public.activities (created_by);
create index activities_recent_idx on public.activities (created_at desc);
create index tasks_contact_idx on public.tasks (contact_id);
create index tasks_deal_idx on public.tasks (deal_id);
create index tasks_assigned_due_idx on public.tasks (assigned_to, due_at);
create index tasks_created_by_idx on public.tasks (created_by);
create index tasks_open_due_idx on public.tasks (due_at) where status in ('pending', 'in_progress');
