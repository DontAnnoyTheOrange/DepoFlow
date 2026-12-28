-- Minimal stand-in for the roles a hosted Supabase project already has. Local testing only.
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role authenticator login password 'local' noinherit;
grant anon, authenticated, service_role to authenticator;
create role supabase_auth_admin login password 'local' createrole;
create schema auth authorization supabase_auth_admin;
alter role supabase_auth_admin set search_path = auth;
grant usage on schema auth to anon, authenticated, service_role;
grant create on database depoflow to supabase_auth_admin;
grant usage on schema public to anon, authenticated, service_role;
