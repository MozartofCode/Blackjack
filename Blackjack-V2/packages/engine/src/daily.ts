import type { RoundSummary } from './types.ts';

/** Day #1 of Blackjack Daily. */
export const LAUNCH_DAY = '2026-12-12';
const DAY_MS = 86_400_000;

/** A new table opens at midnight here, for everyone, wherever they are. */
const newYork = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The date in New York, e.g. "2026-11-17". */
export function dayKey(date: Date = new Date()): string {
  const part = Object.fromEntries(newYork.formatToParts(date).map((p) => [p.type, p.value]));
  return `${part.year}-${part.month}-${part.day}`;
}

/** Calendar arithmetic on a day key (no time zones involved). */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Wordle-style puzzle number: LAUNCH_DAY is #1. */
export function dayNumber(day: string = dayKey()): number {
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${LAUNCH_DAY}T00:00:00Z`)) / DAY_MS) + 1;
}

export function msUntilNextDay(now: Date = new Date()): number {
  const tomorrow = addDays(dayKey(now), 1);
  // Midnight in New York is 04:00 UTC in summer and 05:00 UTC in winter.
  const summer = Date.parse(`${tomorrow}T04:00:00Z`);
  const midnight = dayKey(new Date(summer)) === tomorrow ? summer : summer + 3_600_000;
  return midnight - now.getTime();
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
  url: string;
}

export const signedMoney = (n: number) => `${n >= 0 ? '+' : '−'}${formatMoney(Math.abs(n))}`;

/**
 * What people paste to friends: the score, the tiles, the link. Nothing else.
 *
 *   Blackjack Daily #1  +$225
 *
 *   🟩🟩⬛🟩🟨
 *   🟩⬛🟩🟩⬛
 *
 *   https://…
 */
export function shareText(i: ShareInput): string {
  const tiles = Array.from(i.grid);
  const rows: string[] = [];
  for (let k = 0; k < tiles.length; k += 5) rows.push(tiles.slice(k, k + 5).join(''));
  return [`Blackjack Daily #${dayNumber(i.day)}  ${signedMoney(i.bankroll - i.start)}`, '', ...rows, '', i.url].join('\n');
}
