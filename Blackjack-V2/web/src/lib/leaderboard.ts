import { supabase } from './supabase';

export interface BoardRow {
  rank: number;
  name: string;
  /** Empty for AI players. */
  userId: string;
  botId: string | null;
  isBot: boolean;
  bankroll: number;
}

const TOP = 100;

/** One day's leaderboard: the top 100 people and AI players, plus your own row. */
export async function fetchBoard(day: string, me: string): Promise<{ rows: BoardRow[]; total: number }> {
  const board = () =>
    supabase()
      .from('leaderboard_daily')
      .select('rank, name, user_id, bot_id, is_bot, final_bankroll', { count: 'exact' })
      .eq('day', day);
  const { data, error, count } = await board().order('rank').limit(TOP);
  if (error) throw new Error(error.message);
  const found = [...(data ?? [])];
  if (found.length === TOP && !found.some((r) => r.user_id === me)) {
    const mine = await board().eq('user_id', me).maybeSingle();
    if (mine.data) found.push(mine.data);
  }
  const rows = found.map((r) => ({
    rank: Number(r.rank),
    name: String(r.name),
    userId: r.user_id ? String(r.user_id) : '',
    botId: (r.bot_id as string | null) ?? null,
    isBot: Boolean(r.is_bot),
    bankroll: Number(r.final_bankroll),
  }));
  return { rows, total: count ?? rows.length };
}
