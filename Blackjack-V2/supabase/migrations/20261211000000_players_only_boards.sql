-- Leaderboards are people only. Bots compete at each player's own table
-- ("beat 3/4 bots"), so their official scores no longer appear here.

drop view if exists public.leaderboard_alltime, public.leaderboard_monthly, public.leaderboard_daily, public.daily_entries;

create view public.daily_entries with (security_invoker = true) as
  select s.day, s.user_id,
         coalesce(p.nickname::text, 'Player ' || left(s.user_id, 4)) as name,
         s.final_bankroll, s.profit, s.hand_results, s.bots_beaten, s.finished_at
  from public.daily_scores s
  left join public.profiles p on p.id = s.user_id;

create view public.leaderboard_daily with (security_invoker = true) as
  select e.*,
         rank() over (partition by e.day order by e.final_bankroll desc, e.finished_at asc) as rank
  from public.daily_entries e;

create view public.leaderboard_monthly with (security_invoker = true) as
  select date_trunc('month', e.day)::date as month, e.user_id, max(e.name) as name,
         sum(e.profit) as total_profit, count(*) as days_played, max(e.final_bankroll) as best_day,
         rank() over (partition by date_trunc('month', e.day) order by sum(e.profit) desc) as rank
  from public.daily_entries e
  group by date_trunc('month', e.day), e.user_id;

create view public.leaderboard_alltime with (security_invoker = true) as
  select e.user_id, max(e.name) as name,
         sum(e.profit) as total_profit, count(*) as days_played, max(e.final_bankroll) as best_day,
         rank() over (order by sum(e.profit) desc) as rank
  from public.daily_entries e
  group by e.user_id;

grant select on public.daily_entries, public.leaderboard_daily, public.leaderboard_monthly,
  public.leaderboard_alltime to anon, authenticated;
