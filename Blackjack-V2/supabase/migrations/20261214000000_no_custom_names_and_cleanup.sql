-- 1. Only auto-names ("Lucky Fox") can appear on the leaderboard. The custom
--    nickname feature was removed from the app, so its table goes too.
create or replace view public.daily_entries with (security_invoker = true) as
  select s.day, s.user_id, null::text as bot_id, false as is_bot,
         public.auto_name(s.user_id) as name,
         s.final_bankroll, s.profit, s.hand_results, s.finished_at
  from public.daily_scores s
  union all
  select b.day, null, b.bot_id, true, bots.name,
         b.final_bankroll, b.final_bankroll - 1000, null, null
  from public.bot_daily_results b
  join public.bots on bots.id = b.bot_id;

drop table if exists public.profiles;

-- 2. Detailed game records (cards, bets, moves) are only needed while a game
--    is being played. Clear them after 30 days; scores stay.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'clear-old-games',
  '17 3 * * *',
  $$delete from public.daily_runs where day < current_date - 30$$
);
