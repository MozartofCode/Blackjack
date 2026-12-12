// Backend switch: Supabase when configured, otherwise a fully local daily table.
import { DAILY_CONFIG } from '@bj/engine';
import { dailySeats } from '@bj/bots';
import { LocalDriver, type TableDriver } from '../game/driver';
import { load, save } from './storage';

/** A random shuffle for this device and day (kept so a reload resumes it). */
function deviceSeed(day: string): string {
  const key = `seed:${day}`;
  let seed = load<string | null>(key, null);
  if (!seed) {
    seed = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    save(key, seed);
  }
  return seed;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isOnline = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export async function createDailyDriver(day: string): Promise<TableDriver> {
  if (isOnline()) {
    const { RemoteDailyDriver } = await import('./remote');
    return new RemoteDailyDriver(day);
  }
  // Offline: same lineup, a random shoe for this device. Unranked; a reload
  // replays the saved action log so refreshing can't reroll a hand.
  return new LocalDriver({
    mode: 'daily',
    seed: `offline-daily:${day}:${deviceSeed(day)}`,
    seats: dailySeats(day, 'You'),
    config: DAILY_CONFIG,
    persistKey: `run:${day}`,
  });
}
