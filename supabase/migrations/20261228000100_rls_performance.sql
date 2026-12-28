-- Performance: wrap calls that do not depend on the row in a scalar subquery,
-- so Postgres evaluates them once per statement instead of once per row.
-- Access rules are unchanged.

alter policy profiles_select on public.profiles
  using (id = (select auth.uid()) or (select private.is_active()));

alter policy profiles_update on public.profiles
  using ((id = (select auth.uid()) and (select private.is_active())) or (select private.role()) = 'super_admin')
  with check ((id = (select auth.uid()) and (select private.is_active())) or (select private.role()) = 'super_admin');

alter policy companies_select on public.companies using ((select private.is_active()));

alter policy companies_insert on public.companies with check ((select private.is_active()));

alter policy companies_update on public.companies
  using ((select private.is_active())) with check ((select private.is_active()));

alter policy contacts_select on public.contacts
  using ((select private.is_manager()) or ((select private.is_active()) and assigned_to = (select auth.uid()))
    or private.has_deal_on_contact(id) or private.has_open_task_on_contact(id));

alter policy contacts_insert on public.contacts
  with check ((select private.is_manager()) or ((select private.is_active()) and assigned_to = (select auth.uid())));

alter policy contacts_update on public.contacts
  using ((select private.is_manager()) or ((select private.is_active()) and assigned_to = (select auth.uid())))
  with check ((select private.is_manager()) or ((select private.is_active()) and assigned_to = (select auth.uid())));

alter policy deals_select on public.deals
  using ((select private.is_manager()) or ((select private.is_active()) and assigned_to = (select auth.uid())));

alter policy deals_insert on public.deals
  with check ((select private.is_manager())
    or ((select private.is_active()) and assigned_to = (select auth.uid()) and private.can_work_contact(contact_id)));

alter policy deals_update on public.deals
  using ((select private.is_manager()) or ((select private.is_active()) and assigned_to = (select auth.uid())))
  with check ((select private.is_manager())
    or ((select private.is_active()) and assigned_to = (select auth.uid()) and private.can_work_contact(contact_id)));

alter policy activities_select on public.activities
  using ((select private.is_manager())
    or (contact_id is not null and private.can_view_contact(contact_id))
    or (deal_id is not null and private.can_view_deal(deal_id)));

alter policy activities_insert on public.activities
  with check ((select private.is_active()) and created_by = (select auth.uid()) and activity_type <> 'status_change'
    and (contact_id is null or private.can_view_contact(contact_id))
    and (deal_id is null or private.can_view_deal(deal_id)));

alter policy tasks_select on public.tasks
  using ((select private.is_manager()) or ((select private.is_active()) and (assigned_to = (select auth.uid()) or created_by = (select auth.uid()))));

alter policy tasks_insert on public.tasks
  with check ((select private.is_active()) and created_by = (select auth.uid())
    and ((select private.is_manager()) or assigned_to = (select auth.uid())));

alter policy tasks_update on public.tasks
  using ((select private.is_manager()) or ((select private.is_active()) and (assigned_to = (select auth.uid()) or created_by = (select auth.uid()))))
  with check ((select private.is_manager()) or ((select private.is_active()) and (assigned_to = (select auth.uid()) or created_by = (select auth.uid()))));

alter policy tasks_delete on public.tasks
  using (status <> 'completed'
    and ((select private.is_manager()) or ((select private.is_active()) and created_by = (select auth.uid()))));
