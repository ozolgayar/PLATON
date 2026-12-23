-- Required for PostgREST/Supabase client: table privileges + RLS (not instead of RLS).
-- Without INSERT/SELECT grants, authenticated users get "permission denied" even with policies.

grant usage on schema public to postgres, anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;

grant select on all tables in schema public to anon;

grant usage, select on all sequences in schema public to authenticated;

alter default privileges in schema public
grant select, insert, update, delete on tables to authenticated;

alter default privileges in schema public
grant usage, select on sequences to authenticated;