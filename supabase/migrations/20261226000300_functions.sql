-- Read functions used by the app.

-- FR-031: warn about duplicates, including ones owned by another representative.
-- Returns only the name and owner, never contact details.
create function public.find_duplicate_contacts(p_email text, p_phone text, p_exclude uuid default null)
returns table (id uuid, full_name text, owner_name text, matched_on text)
language sql stable security definer set search_path = '' as $$
  with input as (
    select nullif(lower(btrim(p_email)), '') as email,
           right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10) as phone
  )
  select c.id, c.first_name || ' ' || c.last_name, p.full_name,
         case when lower(c.email) = i.email then 'email' else 'phone' end
  from public.contacts c
  cross join input i
  left join public.profiles p on p.id = c.assigned_to
  where private.is_active()
    and c.id is distinct from p_exclude
    and ((i.email is not null and lower(c.email) = i.email)
      or (char_length(i.phone) >= 7 and right(regexp_replace(coalesce(c.phone, ''), '\D', '', 'g'), 10) = i.phone))
  limit 5
$$;

-- FR-007..FR-016. SECURITY INVOKER: every figure respects the caller's RLS access.
create function public.dashboard_metrics() returns jsonb
language sql stable security invoker set search_path = '' as $$
  with me as (
    select coalesce((select timezone from public.profiles where id = auth.uid()), 'Asia/Manila') as tz
  ),
  today as (
    select (date_trunc('day', now() at time zone me.tz)) at time zone me.tz as starts,
           (date_trunc('day', now() at time zone me.tz) + interval '1 day') at time zone me.tz as ends,
           date_trunc('month', now() at time zone me.tz) as month_start, me.tz
    from me
  ),
  d as (select * from public.deals where archived_at is null),
  open_tasks as (select * from public.tasks where status in ('pending', 'in_progress')),
  months as (
    select generate_series(t.month_start - interval '5 months', t.month_start, interval '1 month') as m, t.tz
    from today t
  )
  select jsonb_build_object(
    'companies', (select count(*) from public.companies where archived_at is null),
    'contacts', (select count(*) from public.contacts where archived_at is null),
    'deals', (select count(*) from d),
    'pipeline_value', (select coalesce(sum(value), 0) from d where stage not in ('won', 'lost')),
    'open_deals', (select count(*) from d where stage not in ('won', 'lost')),
    'total_value', (select coalesce(sum(value), 0) from d),
    'won_count', (select count(*) from d where stage = 'won'),
    'won_value', (select coalesce(sum(value), 0) from d where stage = 'won'),
    'lost_count', (select count(*) from d where stage = 'lost'),
    'active_leads', (select count(*) from public.contacts where archived_at is null and status in ('lead', 'prospect')),
    'due_today', (select count(*) from open_tasks, today where due_at >= today.starts and due_at < today.ends),
    'overdue', (select count(*) from open_tasks where due_at < now()),
    'by_stage', (select jsonb_agg(jsonb_build_object('stage', s.stage,
                    'count', (select count(*) from d where d.stage = s.stage),
                    'value', (select coalesce(sum(value), 0) from d where d.stage = s.stage)) order by s.stage)
                 from (select unnest(enum_range(null::public.deal_stage)) as stage) s),
    'won_by_month', (select jsonb_agg(jsonb_build_object('month', to_char(months.m, 'YYYY-MM-01'),
                    'value', (select coalesce(sum(value), 0) from d
                              where stage = 'won' and date_trunc('month', closed_at at time zone months.tz) = months.m))
                    order by months.m)
                 from months)
  )
$$;

revoke execute on function public.find_duplicate_contacts(text, text, uuid), public.dashboard_metrics() from public, anon;
grant execute on function public.find_duplicate_contacts(text, text, uuid), public.dashboard_metrics() to authenticated;
