import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { type PlayAction, type PublicTable, dayNumber, formatMoney, handTotal, roundTile, seatWorth } from '@bj/engine';
import type { BotId } from '@bj/bots';
import { useGame } from '../game/store';
import { ActionBar } from './ActionBar';
import { BotSheet } from './BotSheet';
import { Card } from './Card';
import { Money } from './Money';
import { SeatView } from './Seat';
import { Tiles } from './Tiles';

const AREAS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

function Dealer({ view }: { view: PublicTable }) {
  const visible = view.dealer.cards.filter((c): c is string => c !== null);
  const total = visible.length ? handTotal(visible).total : null;
  return (
    <div className="flex flex-col items-center">
      <div className="flex min-h-[92px] items-end sm:min-h-[104px]">
        {view.dealer.cards.map((c, i) => (
          <div key={i} className={i ? '-ml-9 sm:-ml-10' : ''} style={{ zIndex: i }}>
            <Card card={c} size="lg" index={i} />
          </div>
        ))}
      </div>
      <div className="mt-1 h-5">
        {total !== null && (
          <span className={`money rounded-full px-2 text-xs font-bold ${total > 21 ? 'bg-lose text-white' : 'bg-black/45'}`}>
            {total}
          </span>
        )}
      </div>
    </div>
  );
}

interface Outcome {
  key: string;
  label: string;
  net: number;
}

/** Your hand's result, big and centered: the one thing the player cares about. */
function useOutcome(view: PublicTable | null, human: number | null): Outcome | null {
  const [shown, setShown] = useState<Outcome | null>(null);
  const hands = view && human != null ? view.seats[human].hands : [];
  const done = hands.length > 0 && hands.every((h) => h.result);
  const net = hands.reduce((a, h) => a + (h.net ?? 0), 0);
  const key = done && view ? `${view.round}` : '';

  useEffect(() => {
    if (!key) return;
    const label = hands.some((h) => h.result === 'blackjack')
      ? 'Blackjack!'
      : net > 0
        ? 'You win'
        : net < 0
          ? hands.every((h) => h.result === 'bust')
            ? 'Bust'
            : 'Dealer wins'
          : 'Push';
    setShown({ key, label, net });
    const t = setTimeout(() => setShown(null), 1700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return shown;
}

interface Props {
  day: string;
  onHelp: () => void;
  onDashboard: () => void;
}

/** The one screen: header, the Wordle row, the table, the action bar. */
export function Game({ day, onHelp, onDashboard }: Props) {
  const { display: view, waiting, busy, notes, banner, act, driver, error } = useGame();
  const [info, setInfo] = useState<BotId | null>(null);
  const outcome = useOutcome(view, driver?.humanSeat ?? null);

  const onBet = useCallback(
    async (amount: number) => {
      if (useGame.getState().waiting?.for === 'nextRound') await act({ type: 'nextRound' });
      await act({ type: 'bet', amount });
    },
    [act],
  );
  const onPlay = useCallback((action: PlayAction) => act({ type: action }), [act]);

  if (!view || !driver || driver.humanSeat == null) return null;
  const human = driver.humanSeat;
  const me = view.seats[human];
  const tiles = view.history.filter((r) => r.seat === human).map(roundTile);
  const total = view.config.maxRounds;
  const current = view.phase === 'finished' ? null : Math.min(view.round, total) - 1;

  // Semicircle: seats lift and tilt by their place on a circle.
  const bots = view.seats.filter((s) => s.id !== human);
  const order = view.seats.map((s) => AREAS[s.id]);
  // 5 seats: outer pair up top at the sides, inner pair beside you, you in front.
  const mobileAreas =
    order.length === 5 && human === 2
      ? `'${order[0]} . ${order[4]}' '${order[1]} ${order[2]} ${order[3]}'`
      : `'${bots.map((s) => AREAS[s.id]).join(' ')}' '${Array(bots.length).fill(AREAS[human]).join(' ')}'`;
  const MOBILE_ARC = [
    { y: '0px', r: '13deg' },
    { y: '-22px', r: '6deg' },
    { y: '0px', r: '0deg' },
    { y: '-22px', r: '-6deg' },
    { y: '0px', r: '-13deg' },
  ];
  const desktopAreas = `'${view.seats.map((s) => AREAS[s.id]).join(' ')}'`;
  const arc = (index: number, count: number, depth: number, tilt: number) => {
    const x = count > 1 ? (index / (count - 1)) * 2 - 1 : 0;
    return { y: `${-depth * (1 - Math.sqrt(1 - x * x))}px`, r: `${-x * tilt}deg` };
  };
  const seatStyle = (id: number) => {
    const d = arc(view.seats.findIndex((s) => s.id === id), view.seats.length, 120, 14);
    const pos = view.seats.findIndex((s) => s.id === id);
    const mi = bots.findIndex((s) => s.id === id);
    const m =
      view.seats.length === 5 && human === 2
        ? MOBILE_ARC[pos]
        : mi >= 0
          ? arc(mi, bots.length, 34, 9)
          : { y: '0px', r: '0deg' };
    return { ['--my' as string]: m.y, ['--mr' as string]: m.r, ['--dy' as string]: d.y, ['--dr' as string]: d.r };
  };

  return (
    <div className="flex h-full flex-col">
      {/* Header, Wordle style */}
      <header className="z-30 border-b border-white/10 bg-ink">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-3">
          <button className="btn h-10 w-10 rounded-full text-lg text-ivory/80 hover:bg-white/10" onClick={onHelp} aria-label="How to play">
            ?
          </button>
          <h1 className="text-center leading-none">
            <span className="font-display text-xl font-black tracking-tight sm:text-2xl">Blackjack Daily</span>
            <span className="ml-2 align-middle text-xs font-bold text-ivory/45">#{dayNumber(day)}</span>
          </h1>
          <button className="btn h-10 w-10 rounded-full text-ivory/80 hover:bg-white/10" onClick={onDashboard} aria-label="Results and leaderboard">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <rect x="3" y="12" width="4" height="9" rx="1" />
              <rect x="10" y="7" width="4" height="14" rx="1" />
              <rect x="17" y="3" width="4" height="18" rx="1" />
            </svg>
          </button>
        </div>
      </header>

      {/* The Wordle row + bankroll */}
      <div className="z-20 border-b border-white/5 bg-ink/70">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2.5">
          <Tiles tiles={tiles} total={total} current={current} />
          <Money value={seatWorth(me)} className="font-display text-xl font-bold text-brass-light" />
        </div>
      </div>

      {/* Felt */}
      <main className="felt relative flex flex-1 flex-col overflow-hidden">
        <div className="relative z-10 flex flex-1 flex-col justify-between gap-2 px-2 pt-4 pb-3 sm:px-6">
          <Dealer view={view} />
          <div className="relative mx-auto w-full max-w-5xl">
            <svg
              className="pointer-events-none absolute inset-x-[4%] -top-[6%] h-[105%] w-[92%] md:top-[2%]"
              viewBox="0 0 100 50"
              preserveAspectRatio="none"
              aria-hidden
            >
              <path d="M1,1 A49,48 0 0 0 99,1" fill="none" stroke="rgba(212,162,76,.22)" strokeWidth="0.35" vectorEffect="non-scaling-stroke" />
            </svg>
            <div
              className="relative grid w-full grid-cols-[1fr_1.25fr_1fr] items-end gap-x-1 gap-y-1 pt-6 md:grid-cols-none md:gap-y-3 md:pt-32 [grid-template-areas:var(--m)] md:[grid-template-areas:var(--d)]"
              style={{ ['--m' as string]: mobileAreas, ['--d' as string]: desktopAreas, gridAutoColumns: '1fr' }}
            >
              {view.seats.map((s) => (
                <div
                  key={s.id}
                  style={{ gridArea: AREAS[s.id], ...seatStyle(s.id) }}
                  className="origin-bottom [transform:translateY(var(--my))_rotate(var(--mr))] md:[transform:translateY(var(--dy))_rotate(var(--dr))]"
                >
                  <SeatView
                    seat={s}
                    you={s.id === human}
                    compact={s.id !== human}
                    activeHand={view.turn?.seat === s.id ? view.turn.hand : null}
                    note={notes[s.id]}
                    onInfo={s.botId ? () => setInfo(s.botId as BotId) : undefined}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <AnimatePresence>
          {outcome && (
            <motion.div
              key={outcome.key}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className="pointer-events-none absolute inset-x-0 top-[26%] z-40 flex justify-center sm:top-[30%]"
              role="status"
            >
              <div className="flex flex-col items-center rounded-3xl bg-ink/80 px-8 py-4 shadow-2xl ring-1 ring-white/10 backdrop-blur-sm">
                <span className="text-sm font-bold tracking-widest text-ivory/70 uppercase">{outcome.label}</span>
                <span
                  className={`money font-display text-5xl font-black ${
                    outcome.net > 0 ? 'text-win' : outcome.net < 0 ? 'text-lose' : 'text-ivory/80'
                  }`}
                >
                  {outcome.net === 0 ? '±$0' : `${outcome.net > 0 ? '+' : '−'}${formatMoney(Math.abs(outcome.net))}`}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {banner && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-x-0 top-[38%] z-40 flex justify-center"
              role="status"
            >
              <div className="rounded-full bg-ink/85 px-5 py-2 font-display text-lg font-bold text-brass-light shadow-2xl ring-1 ring-brass/40">
                {banner}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div className="absolute inset-x-3 top-3 z-50 rounded-xl bg-lose/90 px-4 py-2 text-sm font-semibold text-white shadow-xl" role="alert">
            {error}
          </div>
        )}
      </main>

      <ActionBar
        view={view}
        waiting={waiting}
        humanSeat={human}
        busy={busy}
        onBet={onBet}
        onPlay={onPlay}
        onResults={onDashboard}
      />

      <BotSheet botId={info} onClose={() => setInfo(null)} bankroll={info ? view.seats.find((s) => s.botId === info)?.bankroll : undefined} />
    </div>
  );
}
