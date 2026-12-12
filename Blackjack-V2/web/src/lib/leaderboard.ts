import { dayKey } from '@bj/engine';
import { supabase } from './supabase';

export type Board = 'today' | 'month' | 'all';

export interface BoardRow {
  rank: number;
  name: string;
  userId: string;
  /** Today: final bankroll. Month / all-time: total profit. */
  value: number;
  tiles?: string;
}

const VIEW: Record<Board, string> = {
  today: 'leaderboard_daily',
  month: 'leaderboard_monthly',
  all: 'leaderboard_alltime',
};

/** Top players plus your own row (players only; bots compete at your table). */
export async function fetchBoard(board: Board, me: string, limit = 10): Promise<{ rows: BoardRow[]; mine: BoardRow | null; total: number }> {
  const today = dayKey();
  const scoped = () => {
    let q = supabase().from(VIEW[board]).select('*');
    if (board === 'today') q = q.eq('day', today);
    if (board === 'month') q = q.eq('month', `${today.slice(0, 7)}-01`);
    return q;
  };
  const map = (r: Record<string, unknown>): BoardRow => ({
    rank: Number(r.rank),
    name: String(r.name),
    userId: String(r.user_id),
    value: Number(board === 'today' ? r.final_bankroll : r.total_profit),
    tiles: (r.hand_results as string | null) ?? undefined,
  });

  const { data, error } = await scoped().order('rank').limit(limit);
  if (error) throw new Error(error.message);
  const rows = (data ?? []).map(map);
  let mine = rows.find((r) => r.userId === me) ?? null;
  if (!mine) {
    const { data: m } = await scoped().eq('user_id', me).maybeSingle();
    mine = m ? map(m) : null;
  }
  const { count } = await supabase().from(VIEW[board]).select('*', { count: 'exact', head: true }).match(board === 'today' ? { day: today } : board === 'month' ? { month: `${today.slice(0, 7)}-01` } : {});
  return { rows, mine, total: count ?? rows.length };
}
