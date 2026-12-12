-- Free Supabase projects pause after about a week without database activity.
-- .github/workflows/keep-awake.yml calls this once a day. It updates one
-- timestamp in one row, and does nothing if it already ran in the last hour,
-- so calling it in a loop is harmless.
create table if not exists public.heartbeat (
  id boolean primary key default true check (id),
  last_seen timestamptz not null default now()
);
alter table public.heartbeat enable row level security; -- no policies: only the function below touches it
insert into public.heartbeat (id) values (true) on conflict (id) do nothing;

create or replace function public.keep_awake() returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare seen timestamptz;
begin
  update public.heartbeat set last_seen = now() where last_seen < now() - interval '1 hour';
  select last_seen into seen from public.heartbeat;
  return seen;
end;
$$;
revoke execute on function public.keep_awake() from public;
grant execute on function public.keep_awake() to anon;
