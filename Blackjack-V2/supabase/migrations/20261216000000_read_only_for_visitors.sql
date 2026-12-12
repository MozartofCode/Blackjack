-- Visitors only ever read the leaderboard. Row level security already blocks
-- everything else; this removes the underlying permissions too, so one mistake
-- in a policy can't open the database. The game server (service_role) and
-- keep_awake() are unaffected.
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke all on public.daily_runs, public.daily_tables, public.heartbeat from anon, authenticated;

-- Same default for any table added later: nothing until it is granted on purpose.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
