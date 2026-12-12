import { useEffect, useState } from 'react';
import { type PublicTable, formatMoney, roundTile, shareGrid, shareText, signedMoney } from '@bj/engine';
import { BOTS, type BotId } from '@bj/bots';
import { Avatar } from './Avatar';
import { Countdown } from './Countdown';
import { Modal } from './Modal';
import { Tiles } from './Tiles';
import { computeStats } from '../lib/stats';
import { type Board, type BoardRow, fetchBoard } from '../lib/leaderboard';
import { ensureUser, getNickname, setNickname } from '../lib/supabase';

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
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="text-center">
      <div className="money font-display text-3xl font-bold">{value}</div>
      <div className="text-[10px] tracking-wide text-ivory/55">{label}</div>
    </div>
  );
}

function NameForm({ onSaved }: { onSaved: (n: string) => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
          await setNickname(value);
          onSaved(value.trim());
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={16}
          placeholder="Your name"
          aria-label="Your name on the leaderboard"
          className="h-10 min-w-0 flex-1 rounded-xl bg-black/40 px-3 text-sm text-ivory ring-1 ring-white/15 outline-none focus:ring-brass-light"
        />
        <button className="btn-brass h-10 px-4 text-sm" disabled={saving || value.trim().length < 2}>
          Save
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-lose" role="alert">{error}</p>}
    </form>
  );
}

function LeaderboardSection({ refreshKey }: { refreshKey: number }) {
  const [board, setBoard] = useState<Board>('today');
  const [me, setMe] = useState<string | null>(null);
  const [nick, setNick] = useState<string | null | undefined>(undefined);
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [mine, setMine] = useState<BoardRow | null>(null);
  const [total, setTotal] = useState(0);
  const [all, setAll] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    void ensureUser().then(setMe);
    getNickname().then(setNick).catch(() => setNick(undefined));
  }, []);

  useEffect(() => {
    if (!me) return;
    setRows(null);
    fetchBoard(board, me, all ? 100 : 10)
      .then((r) => {
        setRows(r.rows);
        setMine(r.mine);
        setTotal(r.total);
        setError(false);
      })
      .catch(() => setError(true));
  }, [board, me, nick, refreshKey, all]);

  const fmt = board === 'today' ? formatMoney : signedMoney;
  const row = (r: BoardRow) => (
    <li
      key={`${r.userId}-${r.rank}`}
      className={`flex items-center gap-3 rounded-lg px-2.5 py-1.5 text-sm ${r.userId === me ? 'bg-brass/20 ring-1 ring-brass/50' : ''}`}
    >
      <span className={`w-6 text-right font-bold ${r.rank <= 3 ? 'text-brass-light' : 'text-ivory/50'}`}>
        {r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}
      </span>
      <span className="min-w-0 flex-1 truncate font-semibold">
        {r.name}
        {r.userId === me && <span className="ml-1 text-[10px] text-brass-light">YOU</span>}
      </span>
      {board === 'today' && r.tiles && <span className="hidden text-[10px] tracking-tighter sm:inline">{r.tiles}</span>}
      <span className="money font-bold">{fmt(r.value)}</span>
    </li>
  );

  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold tracking-widest text-ivory/60 uppercase">
          Leaderboard{total > 0 && <span className="ml-1 normal-case tracking-normal text-ivory/40">· {total.toLocaleString()} players</span>}
        </h3>
        <div className="flex rounded-full bg-black/30 p-0.5 text-xs ring-1 ring-white/10" role="tablist">
          {(
            [
              ['today', 'Today'],
              ['month', 'Month'],
              ['all', 'All time'],
            ] as [Board, string][]
          ).map(([b, label]) => (
            <button
              key={b}
              role="tab"
              aria-selected={board === b}
              onClick={() => setBoard(b)}
              className={`rounded-full px-3 py-1 font-semibold transition ${board === b ? 'bg-brass text-ink' : 'text-ivory/60'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {nick === null && (
        <div className="mb-3">
          <NameForm onSaved={setNick} />
        </div>
      )}
      {error ? (
        <p className="py-4 text-center text-sm text-ivory/50">Couldn't load the leaderboard.</p>
      ) : rows === null ? (
        <p className="py-4 text-center text-sm text-ivory/50">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-ivory/50">No scores yet. Be the first!</p>
      ) : (
        <>
          <ol className="flex flex-col gap-0.5">
            {rows.map(row)}
            {mine && !rows.some((r) => r.userId === me) && (
              <>
                <li className="text-center text-xs text-ivory/30">⋯</li>
                {row(mine)}
              </>
            )}
          </ol>
          {total > rows.length || all ? (
            <button className="mt-2 w-full text-center text-xs font-semibold text-brass-light" onClick={() => setAll(!all)}>
              {all ? 'Show top 10' : 'Show all'}
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}

/** Wordle's stats screen, plus today's result, your table and the leaderboard. */
export function Dashboard({ open, onClose, view, humanSeat, day, online, rank }: Props) {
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
  const standings = view ? view.seats.filter((s) => s.kind !== 'empty').sort((a, b) => b.bankroll - a.bankroll) : [];
  const place = me ? standings.findIndex((s) => s.id === me.id) + 1 : 0;
  const link = `${location.origin}${location.pathname}`;

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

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
      url: link,
    });
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        flash('Result copied! Paste it in any chat.');
      }
    } catch {
      /* cancelled */
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      flash('Link copied!');
    } catch {
      /* blocked */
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
        <>
          <section className="mt-6 rounded-2xl bg-white/5 p-4 text-center ring-1 ring-white/10">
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
              You won {won} of {mine.length} hands
            </div>
          </section>

          <section className="mt-4">
            <h3 className="mb-2 text-xs font-bold tracking-widest text-ivory/60 uppercase">
              Your table · you finished {['1st', '2nd', '3rd', '4th', '5th'][place - 1] ?? `#${place}`}
            </h3>
            <ol className="flex flex-col gap-0.5">
              {standings.map((s, i) => {
                const you = s.id === humanSeat;
                return (
                  <li
                    key={s.id}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1 text-sm ${you ? 'bg-brass/20 ring-1 ring-brass/50' : ''}`}
                  >
                    <span className="w-4 text-right font-bold text-ivory/50">{i + 1}</span>
                    <Avatar botId={s.botId} you={you} size={22} />
                    <span className="flex-1 font-semibold">{you ? 'You' : BOTS[s.botId as BotId].handle}</span>
                    <span className={`money font-bold ${s.bankroll >= start ? 'text-win' : 'text-lose'}`}>{formatMoney(s.bankroll)}</span>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="mt-4 flex gap-2">
            <button className="btn h-12 flex-1 rounded-xl bg-win text-base text-ink" onClick={share}>
              Share result
            </button>
            <button className="btn-ghost h-12 rounded-xl px-4 text-sm" onClick={copyLink}>
              Copy link
            </button>
          </div>
          <p className="mt-2 h-4 text-center text-xs text-win" role="status">
            {toast ?? ''}
          </p>

          <div className="mt-2 text-center">
            <div className="font-display text-xl font-bold">Come back tomorrow 👋</div>
            <div className="text-xs text-ivory/55">
              New table in <Countdown className="font-semibold text-ivory/80" />
            </div>
          </div>
        </>
      ) : (
        <p className="mt-6 text-center text-sm text-ivory/60">Finish today's hands to see your result.</p>
      )}

      {online && <LeaderboardSection refreshKey={finished ? 1 : 0} />}
    </Modal>
  );
}
