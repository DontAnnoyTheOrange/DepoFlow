-- Removes the development seed data only (ids starting with 5eed0000-). Run in the SQL editor.
-- It fails, on purpose, if real records have since been linked to seed records.
begin;
delete from public.tasks where id::text like '5eed0000-%';
delete from public.activities where id::text like '5eed0000-%' or deal_id::text like '5eed0000-%';
delete from public.deals where id::text like '5eed0000-%';
delete from public.contacts where id::text like '5eed0000-%';
delete from public.companies where id::text like '5eed0000-%';
commit;
