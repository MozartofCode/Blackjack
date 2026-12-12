-- AI players join the leaderboard: each bot's official daily score (the day's
-- shoe played with only bots) is ranked alongside people, flagged is_bot so
-- the app can tag it "AI".

update public.bots set name = v.name, handle = v.name
from (values ('bot1', 'Mike'), ('bot2', 'Leo'), ('bot3', 'Mia'), ('bot4', 'Emma'), ('bot5', 'Sofia'), ('bot6', 'Jack'))
  as v(id, name)
where bots.id = v.id;

drop view if exists public.leaderboard_alltime, public.leaderboard_monthly, public.leaderboard_daily, public.daily_entries;

create view public.daily_entries with (security_invoker = true) as
  select s.day, s.user_id, null::text as bot_id, false as is_bot,
         coalesce(p.nickname::text, 'Player ' || left(s.user_id, 4)) as name,
         s.final_bankroll, s.profit, s.hand_results, s.finished_at
  from public.daily_scores s
  left join public.profiles p on p.id = s.user_id
  union all
  select b.day, null, b.bot_id, true, bots.name,
         b.final_bankroll, b.final_bankroll - 1000, null, null
  from public.bot_daily_results b
  join public.bots on bots.id = b.bot_id;

create view public.leaderboard_daily with (security_invoker = true) as
  select e.*,
         rank() over (partition by e.day order by e.final_bankroll desc, e.finished_at asc nulls last) as rank
  from public.daily_entries e;

create view public.leaderboard_monthly with (security_invoker = true) as
  select date_trunc('month', e.day)::date as month, e.user_id, e.bot_id, bool_or(e.is_bot) as is_bot,
         max(e.name) as name, sum(e.profit) as total_profit, count(*) as days_played,
         max(e.final_bankroll) as best_day,
         rank() over (partition by date_trunc('month', e.day) order by sum(e.profit) desc) as rank
  from public.daily_entries e
  group by date_trunc('month', e.day), e.user_id, e.bot_id;

create view public.leaderboard_alltime with (security_invoker = true) as
  select e.user_id, e.bot_id, bool_or(e.is_bot) as is_bot, max(e.name) as name,
         sum(e.profit) as total_profit, count(*) as days_played, max(e.final_bankroll) as best_day,
         rank() over (order by sum(e.profit) desc) as rank
  from public.daily_entries e
  group by e.user_id, e.bot_id;

grant select on public.daily_entries, public.leaderboard_daily, public.leaderboard_monthly,
  public.leaderboard_alltime to anon, authenticated;
