-- Business rules (triggers) and Row Level Security.

-- ---------- Access helpers (private schema: not exposed through the API) ----------
create function private.role() returns public.app_role
language sql stable security definer set search_path = '' as
$$ select p.role from public.profiles p where p.id = auth.uid() and p.is_active $$;

create function private.is_active() returns boolean
language sql stable security definer set search_path = '' as
$$ select private.role() is not null $$;

create function private.is_manager() returns boolean
language sql stable security definer set search_path = '' as
$$ select coalesce(private.role() in ('super_admin', 'manager'), false) $$;

create function private.has_deal_on_contact(p_contact uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select private.is_active() and exists (
     select 1 from public.deals d where d.contact_id = p_contact and d.assigned_to = auth.uid()) $$;

-- A rep may work a contact (edit history, open deals) when it is theirs or they own a deal on it.
create function private.can_work_contact(p_contact uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select private.is_manager()
     or (private.is_active() and exists (
           select 1 from public.contacts c where c.id = p_contact and c.assigned_to = auth.uid()))
     or private.has_deal_on_contact(p_contact) $$;

-- An open task assigned by a manager also lets the assignee see that contact until the task is closed.
create function private.has_open_task_on_contact(p_contact uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select private.is_active() and exists (
     select 1 from public.tasks t
     where t.contact_id = p_contact and t.assigned_to = auth.uid() and t.status in ('pending', 'in_progress')) $$;

create function private.can_view_contact(p_contact uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select private.can_work_contact(p_contact) or private.has_open_task_on_contact(p_contact) $$;

create function private.can_view_deal(p_deal uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select private.is_manager()
     or (private.is_active() and exists (
           select 1 from public.deals d where d.id = p_deal and d.assigned_to = auth.uid())) $$;

-- ---------- Generic triggers ----------
create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); return new; end $$;

create trigger profiles_updated before update on public.profiles for each row execute function private.set_updated_at();
create trigger companies_updated before update on public.companies for each row execute function private.set_updated_at();
create trigger contacts_updated before update on public.contacts for each row execute function private.set_updated_at();
create trigger deals_updated before update on public.deals for each row execute function private.set_updated_at();
create trigger tasks_updated before update on public.tasks for each row execute function private.set_updated_at();

-- ---------- Profiles ----------
-- Every new auth user starts INACTIVE with the lowest role. A Super Admin activates them.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''),
          coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
                   split_part(coalesce(new.email, 'user'), '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

create function private.guard_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown timezone' using errcode = '22023';
  end if;
  -- auth.uid() is null only for the SQL editor / server maintenance.
  if auth.uid() is null then return new; end if;
  if new.id <> old.id or new.email is distinct from old.email then
    raise exception 'Email and ID cannot be changed here' using errcode = '42501';
  end if;
  if (new.role <> old.role or new.is_active <> old.is_active) then
    if private.role() is distinct from 'super_admin' then
      raise exception 'Only a Super Admin can change roles or access' using errcode = '42501';
    end if;
    if old.id = auth.uid() then
      raise exception 'You cannot change your own role or access' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function private.guard_profile();

-- ---------- Record ownership rules ----------
create function private.assert_active_assignee(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is not null and not exists (select 1 from public.profiles where id = p_user and is_active) then
    raise exception 'The assignee must be an active user' using errcode = '23514';
  end if;
end $$;

create function private.guard_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  else
    new.created_by := old.created_by;
    if new.archived_at is distinct from old.archived_at and not private.is_manager() then
      raise exception 'Only a manager can archive or restore companies' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger companies_guard before insert or update on public.companies for each row execute function private.guard_company();

create function private.guard_owned_record() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to then
    perform private.assert_active_assignee(new.assigned_to);
  end if;
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  else
    new.created_by := old.created_by;
    if new.assigned_to is distinct from old.assigned_to and not private.is_manager() then
      raise exception 'Only a manager can reassign records' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger contacts_guard before insert or update on public.contacts for each row execute function private.guard_owned_record();
create trigger deals_guard before insert or update on public.deals for each row execute function private.guard_owned_record();
create trigger tasks_guard before insert or update on public.tasks for each row execute function private.guard_owned_record();

-- ---------- Deal stage history (FR-045, BR-014) ----------
create function private.deal_stage_dates() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.stage <> old.stage then
    new.closed_at := case when new.stage in ('won', 'lost') then now() end;
  else
    new.closed_at := old.closed_at;
  end if;
  return new;
end $$;
create trigger deals_stage_dates before insert or update on public.deals for each row execute function private.deal_stage_dates();

create function private.log_deal_stage() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor uuid := coalesce(auth.uid(), new.created_by, new.assigned_to);
begin
  if tg_op = 'INSERT' then
    insert into public.activities (contact_id, deal_id, created_by, activity_type, description)
    values (new.contact_id, new.id, actor, 'status_change', 'Deal created in ' || initcap(new.stage::text));
  elsif new.stage <> old.stage then
    insert into public.activities (contact_id, deal_id, created_by, activity_type, description)
    values (new.contact_id, new.id, actor, 'status_change',
            'Stage changed from ' || initcap(old.stage::text) || ' to ' || initcap(new.stage::text));
  end if;
  return null;
end $$;
create trigger deals_log_stage after insert or update of stage on public.deals
for each row execute function private.log_deal_stage();

-- ---------- Contact/deal consistency and task completion ----------
create function private.match_contact_to_deal() returns trigger
language plpgsql security definer set search_path = '' as $$
declare deal_contact uuid;
begin
  if new.deal_id is not null then
    select contact_id into deal_contact from public.deals where id = new.deal_id;
    if new.contact_id is null then
      new.contact_id := deal_contact;
    elsif new.contact_id <> deal_contact then
      raise exception 'The deal belongs to a different contact' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger activities_match before insert on public.activities for each row execute function private.match_contact_to_deal();
create trigger tasks_match before insert or update of contact_id, deal_id on public.tasks for each row execute function private.match_contact_to_deal();

-- A task can only be pointed at records the user can already see. Checked only when the link changes,
-- so an assignee can always update the status of a task a manager gave them.
create function private.guard_task_links() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or private.is_manager() then return new; end if;
  if tg_op = 'UPDATE' and new.contact_id is not distinct from old.contact_id
     and new.deal_id is not distinct from old.deal_id then
    return new;
  end if;
  if (new.contact_id is not null and not private.can_view_contact(new.contact_id))
     or (new.deal_id is not null and not private.can_view_deal(new.deal_id)) then
    raise exception 'You do not have access to the linked record' using errcode = '42501';
  end if;
  return new;
end $$;
-- Named to run after tasks_match, which fills in the contact from the deal.
create trigger tasks_on_links before insert or update on public.tasks for each row execute function private.guard_task_links();

-- Completion time is set by the database, never by the client (FR-065, BR-010).
create function private.task_completion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'completed' then
    new.completed_at := case when tg_op = 'UPDATE' and old.status = 'completed' then old.completed_at else now() end;
  else
    new.completed_at := null;
  end if;
  return new;
end $$;
create trigger tasks_completion before insert or update on public.tasks for each row execute function private.task_completion();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.deals enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or private.is_active());
create policy profiles_update on public.profiles for update to authenticated
  using ((id = auth.uid() and private.is_active()) or private.role() = 'super_admin')
  with check ((id = auth.uid() and private.is_active()) or private.role() = 'super_admin');

create policy companies_select on public.companies for select to authenticated using (private.is_active());
create policy companies_insert on public.companies for insert to authenticated with check (private.is_active());
create policy companies_update on public.companies for update to authenticated
  using (private.is_active()) with check (private.is_active());

create policy contacts_select on public.contacts for select to authenticated
  using (private.is_manager() or (private.is_active() and assigned_to = auth.uid())
    or private.has_deal_on_contact(id) or private.has_open_task_on_contact(id));
create policy contacts_insert on public.contacts for insert to authenticated
  with check (private.is_manager() or (private.is_active() and assigned_to = auth.uid()));
create policy contacts_update on public.contacts for update to authenticated
  using (private.is_manager() or (private.is_active() and assigned_to = auth.uid()))
  with check (private.is_manager() or (private.is_active() and assigned_to = auth.uid()));

create policy deals_select on public.deals for select to authenticated
  using (private.is_manager() or (private.is_active() and assigned_to = auth.uid()));
create policy deals_insert on public.deals for insert to authenticated
  with check (private.is_manager()
    or (private.is_active() and assigned_to = auth.uid() and private.can_work_contact(contact_id)));
create policy deals_update on public.deals for update to authenticated
  using (private.is_manager() or (private.is_active() and assigned_to = auth.uid()))
  with check (private.is_manager()
    or (private.is_active() and assigned_to = auth.uid() and private.can_work_contact(contact_id)));

-- Activities are append-only history: no update or delete policy exists.
create policy activities_select on public.activities for select to authenticated
  using (private.is_manager()
    or (contact_id is not null and private.can_view_contact(contact_id))
    or (deal_id is not null and private.can_view_deal(deal_id)));
create policy activities_insert on public.activities for insert to authenticated
  with check (private.is_active() and created_by = auth.uid() and activity_type <> 'status_change'
    and (contact_id is null or private.can_view_contact(contact_id))
    and (deal_id is null or private.can_view_deal(deal_id)));

create policy tasks_select on public.tasks for select to authenticated
  using (private.is_manager() or (private.is_active() and (assigned_to = auth.uid() or created_by = auth.uid())));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (private.is_active() and created_by = auth.uid()
    and (private.is_manager() or assigned_to = auth.uid()));
create policy tasks_update on public.tasks for update to authenticated
  using (private.is_manager() or (private.is_active() and (assigned_to = auth.uid() or created_by = auth.uid())))
  with check (private.is_manager() or (private.is_active() and (assigned_to = auth.uid() or created_by = auth.uid())));
create policy tasks_delete on public.tasks for delete to authenticated
  using (status <> 'completed'
    and (private.is_manager() or (private.is_active() and created_by = auth.uid())));

-- ---------- Privileges: nothing for anonymous visitors, no hard deletes except open tasks ----------
revoke all on public.profiles, public.companies, public.contacts, public.deals, public.activities, public.tasks
  from anon, authenticated;
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.companies, public.contacts, public.deals to authenticated;
grant select, insert on public.activities to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public;
grant execute on function private.role(), private.is_active(), private.is_manager(),
  private.has_deal_on_contact(uuid), private.has_open_task_on_contact(uuid),
  private.can_work_contact(uuid), private.can_view_contact(uuid), private.can_view_deal(uuid) to authenticated;
