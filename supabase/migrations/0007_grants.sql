-- Explicit API grants (projects created with "Grant API access to new tables automatically" off get none).
-- Clients (anon, authenticated) only read, and RLS filters the rows; every write goes through the server
-- with the service role (0002 rule).
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
-- RLS policies call this as the requesting role; it only reveals the caller's own membership.
grant execute on function is_conversation_member(uuid) to anon, authenticated;

alter default privileges in schema public grant select on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- work_views is server-only (no client policies, no client grant).
revoke select on work_views from anon, authenticated;
-- ai_jobs: clients may read only their own rows (policy ai_jobs_own); keep select.

-- Advisor: pin search_path on functions.
alter function touch_updated_at() set search_path = public;
alter function match_works(vector, jsonb, int) set search_path = public;
alter function match_designers(vector, jsonb, text, int) set search_path = public;
