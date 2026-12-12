import type { RoundSummary } from './types.ts';

/** Day #1 of Blackjack Daily (UTC). */
export const LAUNCH_DAY = '2026-11-17';
const DAY_MS = 86_400_000;

/** UTC calendar day key, e.g. "2026-11-17". */
export function dayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** Wordle-style puzzle number: LAUNCH_DAY is #1. */
export function dayNumber(day: string = dayKey()): number {
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${LAUNCH_DAY}T00:00:00Z`)) / DAY_MS) + 1;
}

export function msUntilNextDay(now: Date = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return next - now.getTime();
}

export type Tile = 'win' | 'blackjack' | 'push' | 'loss';

/** One tile per hand, Wordle style. */
export function roundTile(r: Pick<RoundSummary, 'results' | 'net'>): Tile {
  if (r.results.includes('blackjack') && r.net > 0) return 'blackjack';
  if (r.net > 0) return 'win';
  if (r.net < 0) return 'loss';
  return 'push';
}

const TILE_EMOJI: Record<Tile, string> = { win: '🟩', blackjack: '🟨', push: '⬜', loss: '⬛' };

export function roundEmoji(r: RoundSummary): string {
  return TILE_EMOJI[roundTile(r)];
}

export function shareGrid(history: RoundSummary[], seat: number): string {
  return history.filter((r) => r.seat === seat).map(roundEmoji).join('');
}

export function formatMoney(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export interface ShareInput {
  day: string;
  bankroll: number;
  start: number;
  grid: string;
  rank?: number;
  players?: number;
  botsBeaten: number;
  botsTotal: number;
  url: string;
}

export const signedMoney = (n: number) => `${n >= 0 ? '+' : '−'}${formatMoney(Math.abs(n))}`;

/**
 * Wordle-style share card:
 *
 *   Blackjack Daily #26 🃏
 *   💰 +$225 · 7/10 hands won
 *   🟩🟩⬛🟩🟨
 *   🟩⬛🟩🟩⬛
 *   🏆 #3 today · beat 3/4 AI
 *   https://…
 */
export function shareText(i: ShareInput): string {
  const tiles = Array.from(i.grid);
  const rows: string[] = [];
  for (let k = 0; k < tiles.length; k += 5) rows.push(tiles.slice(k, k + 5).join(''));
  const won = tiles.filter((t) => t === '🟩' || t === '🟨').length;
  const profit = i.bankroll - i.start;
  const money = `${profit >= 0 ? '💰' : '💸'} ${signedMoney(profit)} · ${won}/${tiles.length} hands won`;
  const brag = [i.rank ? `🏆 #${i.rank} today` : null, `beat ${i.botsBeaten}/${i.botsTotal} AI`].filter(Boolean).join(' · ');
  return [`Blackjack Daily #${dayNumber(i.day)} 🃏`, money, ...rows, brag, i.url].join('\n');
}
