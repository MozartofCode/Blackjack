import { type SupabaseClient, createClient } from '@supabase/supabase-js';
import { clearAll, load, save } from './storage';

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!url || !key) throw new Error('Supabase is not configured');
  client ??= createClient(url, key, { auth: { persistSession: false } });
  return client;
}

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');

let currentKey: string | null = null;

/**
 * A random secret that identifies this browser as a player (no signup).
 * The server only stores sha256(key), which is also the public player id.
 */
export function playerKey(): string {
  // Kept in memory too, so the game still works when storage is blocked.
  if (currentKey) return currentKey;
  let key = load<string | null>('playerKey', null);
  if (!key || !/^[0-9a-f]{64}$/.test(key)) {
    key = hex(crypto.getRandomValues(new Uint8Array(32)));
    save('playerKey', key);
  }
  currentKey = key;
  return key;
}

let idPromise: Promise<string> | null = null;
/** Public player id (as stored in leaderboards). */
export function ensureUser(): Promise<string> {
  idPromise ??= crypto.subtle.digest('SHA-256', new TextEncoder().encode(playerKey())).then(hex);
  return idPromise;
}

/** Call the `daily` Edge Function, surfacing its own error message. */
export async function callDaily<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase().functions.invoke<T>('daily', {
    body: { ...body, playerKey: playerKey() },
    timeout: 15_000,
  });
  if (error) {
    let message = "Can't reach the table. Check your connection.";
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) message = (await ctx.json()).error ?? message;
    } catch {
      /* keep default message */
    }
    throw new Error(message);
  }
  if (!data) throw new Error('Empty response from the table');
  return data;
}

/**
 * Erase this player everywhere: games and scores on the server, then
 * everything this site saved in the browser. The server goes first, because
 * the player key is the only proof of which data is ours.
 */
export async function deleteMyData(online: boolean): Promise<void> {
  if (online) await callDaily({ op: 'delete' });
  clearAll();
}
