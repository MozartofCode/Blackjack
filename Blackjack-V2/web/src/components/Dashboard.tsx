import { useEffect, useRef, useState } from 'react';
import { type PublicTable, formatMoney, roundTile, shareGrid, shareText, signedMoney } from '@bj/engine';
import { Avatar } from './Avatar';
import { Countdown } from './Countdown';
import { FinePrint } from './FinePrint';
import { Modal } from './Modal';
import { Tiles } from './Tiles';
import { computeStats } from '../lib/stats';
import { type BoardRow, fetchBoard } from '../lib/leaderboard';
import { ensureUser } from '../lib/supabase';

export interface RankInfo {
  rank: number;
  players: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  view: PublicTable | null;
  humanSeat: number;
  day: string;
  online: boolean;
  rank: RankInfo | null;
  /** A newer table opened while this one was on screen. */
  newTable: boolean;
  onAbout: () => void;
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="text-center">
      <div className="money font-display text-3xl font-bold">{value}</div>
      <div className="text-[10px] tracking-wide text-ivory/55">{label}</div>
    </div>
  );
}

/** A plain circle with the player's initial (people only). */
function Initial({ name }: { name: string }) {
  return (
    <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-white/12 text-[10px] font-bold text-ivory/80">
      {name.charAt(0)}
    </span>
  );
}

/** Today's leaderboard: people and AI players, in one scrollable list. */
function Leaderboard({ day, refreshKey, start }: { day: string; refreshKey: number; start: number }) {
  const [me, setMe] = useState<string | null>(null);
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(false);
  const myRow = useRef<HTMLLIElement>(null);

  useEffect(() => {
    void ensureUser().then(setMe);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setRows(null);
    ensureUser()
      .then((id) => fetchBoard(day, id))
      .then((r) => {
        if (cancelled) return;
        setRows(r.rows);
        setTotal(r.total);
        setError(false);
      })
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [day, refreshKey]);

  // Bring your own row into view inside the list.
  useEffect(() => {
    myRow.current?.scrollIntoView({ block: 'nearest' });
  }, [rows, me]);

  return (
    <section className="mt-5">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-xs font-bold tracking-widest text-ivory/60 uppercase">Today's leaderboard</h3>
        {total > 0 && <span className="text-[11px] text-ivory/55">{total.toLocaleString()} players</span>}
      </div>
      {error ? (
        <p className="py-4 text-center text-sm text-ivory/50">Couldn't load the leaderboard.</p>
      ) : rows === null ? (
        <p className="py-4 text-center text-sm text-ivory/50">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-ivory/50">No scores yet. Be the first!</p>
      ) : (
        <ol className="flex max-h-64 flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-xl bg-black/20 p-1.5 ring-1 ring-white/5">
          {rows.map((r) => {
            const you = Boolean(r.userId) && r.userId === me;
            return (
              <li
                key={`${r.userId || r.botId}-${r.rank}`}
                ref={you ? myRow : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm ${you ? 'bg-brass/20 ring-1 ring-brass/50' : ''}`}
              >
                <span className="w-6 text-right text-xs font-bold text-ivory/50">
                  {r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}
                </span>
                {r.isBot ? <Avatar botId={r.botId ?? undefined} size={22} /> : you ? <Avatar you size={22} /> : <Initial name={r.name} />}
                <span className="flex min-w-0 flex-1 items-center gap-1.5 font-semibold">
                  <span className="truncate">{you ? 'You' : r.name}</span>
                  {r.isBot && (
                    <span className="shrink-0 rounded bg-white/10 px-1 py-px text-[9px] font-bold tracking-wider text-ivory/60">AI</span>
                  )}
                </span>
                <span className={`money font-bold ${r.bankroll >= start ? 'text-win' : 'text-lose'}`}>{formatMoney(r.bankroll)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** Wordle's stats screen: your numbers, today's result, the leaderboard, share. */
export function Dashboard({ open, onClose, view, humanSeat, day, online, rank, newTable, onAbout }: Props) {
  const stats = computeStats();
  const [toast, setToast] = useState<string | null>(null);
  const finished = view?.phase === 'finished';
  const me = view?.seats[humanSeat];
  const start = view?.config.startingBankroll ?? 1000;
  const bots = view?.seats.filter((s) => s.kind === 'bot') ?? [];
  const beaten = me ? bots.filter((b) => b.bankroll < me.bankroll).length : 0;
  const mine = view ? view.history.filter((r) => r.seat === humanSeat) : [];
  const tiles = mine.map(roundTile);
  const won = mine.filter((r) => r.net > 0).length;

  async function share() {
    if (!view || !me) return;
    const text = shareText({
      day,
      bankroll: me.bankroll,
      start,
      grid: shareGrid(view.history, humanSeat),
      rank: rank?.rank,
      players: rank?.players,
      botsBeaten: beaten,
      botsTotal: bots.length,
      url: `${location.origin}${location.pathname}`,
    });
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        setToast('Copied! Paste it anywhere to share.');
        setTimeout(() => setToast(null), 2200);
      }
    } catch {
      /* cancelled */
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Statistics">
      <div className="grid grid-cols-4 gap-2">
        <Stat value={stats.played} label="Played" />
        <Stat value={`${stats.handsWonPct}%`} label="Hands won" />
        <Stat value={stats.currentStreak} label="Streak" />
        <Stat value={stats.maxStreak} label="Best streak" />
      </div>

      {finished && me ? (
        <section className="mt-5 rounded-2xl bg-white/5 p-4 text-center ring-1 ring-white/10">
          <div className={`money font-display text-5xl font-black ${me.bankroll >= start ? 'brass-text' : 'text-ivory/80'}`}>
            {signedMoney(me.bankroll - start)}
          </div>
          <div className="mt-1 text-sm text-ivory/60">
            {formatMoney(me.bankroll)}
            {rank ? ` · #${rank.rank} of ${rank.players.toLocaleString()} today` : ''}
          </div>
          <div className="mt-4 flex justify-center">
            <Tiles tiles={tiles} total={view.config.maxRounds} size="md" rows />
          </div>
          <div className="mt-3 text-sm font-semibold">
            {mine.length < view.config.maxRounds
              ? `Out of chips after ${mine.length} ${mine.length === 1 ? 'hand' : 'hands'}`
              : `You won ${won} of ${mine.length} hands`}
          </div>
        </section>
      ) : null}

      {online && <Leaderboard day={day} refreshKey={finished ? 1 : 0} start={start} />}

      {finished && me ? (
        <div className="sticky -bottom-5 -mx-5 mt-4 -mb-5 border-t border-white/10 bg-[#0d1f18] px-5 pt-3 pb-5">
          <button className="btn h-14 w-full rounded-2xl bg-win text-lg text-ink" onClick={share}>
            Share result
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
              <path d="M16 6l-4-4-4 4" />
              <path d="M12 2v13" />
            </svg>
          </button>
          <p className="mt-2 text-center text-xs" role="status">
            {toast ? (
              <span className="text-win">{toast}</span>
            ) : newTable ? (
              <button className="-my-1 py-1 text-sm font-semibold text-brass-light underline underline-offset-2" onClick={() => location.reload()}>
                A new table is open. Play now
              </button>
            ) : (
              <span className="text-ivory/55">
                Come back tomorrow 👋 · new table in <Countdown className="font-semibold text-ivory/80" />
              </span>
            )}
          </p>
          <div className="mt-2">
            <FinePrint onOpen={onAbout} />
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <FinePrint onOpen={onAbout} />
        </div>
      )}
    </Modal>
  );
}
