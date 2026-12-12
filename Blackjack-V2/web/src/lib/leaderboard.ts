import { dayKey } from '@bj/engine';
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

/** Today's leaderboard: everyone who finished, plus the AI players. */
export async function fetchToday(): Promise<BoardRow[]> {
  const { data, error } = await supabase()
    .from('leaderboard_daily')
    .select('rank, name, user_id, bot_id, is_bot, final_bankroll')
    .eq('day', dayKey())
    .order('rank')
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    rank: Number(r.rank),
    name: String(r.name),
    userId: r.user_id ? String(r.user_id) : '',
    botId: (r.bot_id as string | null) ?? null,
    isBot: Boolean(r.is_bot),
    bankroll: Number(r.final_bankroll),
  }));
}
