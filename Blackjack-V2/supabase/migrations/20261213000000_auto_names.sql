-- No typing a name: every player gets a friendly, stable auto-name
-- ("Lucky Fox") derived from their player id. The app shows "You" for
-- your own row.

create or replace function public.auto_name(id text) returns text
language sql immutable set search_path = '' as $$
  select (array['Lucky','Bold','Sly','Swift','Cool','Wild','Sharp','Clever','Brave','Calm',
                'Quick','Sunny','Rapid','Smooth','Mighty','Silent','Golden','Jolly','Daring','Witty'])
           [1 + get_byte(decode(md5(id), 'hex'), 0) % 20]
      || ' ' ||
         (array['Fox','Owl','Tiger','Panda','Wolf','Otter','Hawk','Lynx','Koala','Raven',
                'Falcon','Badger','Bear','Shark','Moose','Rabbit','Gecko','Bison','Heron','Llama'])
           [1 + get_byte(decode(md5(id), 'hex'), 1) % 20];
$$;

create or replace view public.daily_entries with (security_invoker = true) as
  select s.day, s.user_id, null::text as bot_id, false as is_bot,
         coalesce(p.nickname::text, public.auto_name(s.user_id)) as name,
         s.final_bankroll, s.profit, s.hand_results, s.finished_at
  from public.daily_scores s
  left join public.profiles p on p.id = s.user_id
  union all
  select b.day, null, b.bot_id, true, bots.name,
         b.final_bankroll, b.final_bankroll - 1000, null, null
  from public.bot_daily_results b
  join public.bots on bots.id = b.bot_id;
