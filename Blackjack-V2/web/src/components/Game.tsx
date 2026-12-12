import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { type PlayAction, type PublicTable, dayNumber, formatMoney, roundTile, seatWorth } from '@bj/engine';
import type { BotId } from '@bj/bots';
import { useGame } from '../game/store';
import { ActionBar } from './ActionBar';
import { BotSheet } from './BotSheet';
import { Money } from './Money';
import { Table } from './Table';
import { Tiles } from './Tiles';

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
    // A new hand started: clear the old result now. Betting quickly cancels the
    // timer below, so without this the result would sit on top of the cards.
    if (!key) {
      setShown(null);
      return;
    }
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
  const { display: view, waiting, busy, notes, banner, act, retry, driver, error } = useGame();
  const [info, setInfo] = useState<BotId | null>(null);
  const outcome = useOutcome(view, driver?.humanSeat ?? null);

  const onBet = useCallback(
    async (amount: number) => {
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

      <Table
        view={view}
        human={human}
        notes={notes}
        onInfo={setInfo}
        overlay={
          <>
            <AnimatePresence>
              {outcome && (
                <motion.div
                  key={outcome.key}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                  role="status"
                  className="flex flex-col items-center rounded-3xl bg-ink/85 px-8 py-4 shadow-2xl ring-1 ring-white/10 backdrop-blur-sm"
                >
                  <span className="text-sm font-bold tracking-widest text-ivory/70 uppercase">{outcome.label}</span>
                  <span
                    className={`money font-display text-5xl font-black ${
                      outcome.net > 0 ? 'text-win' : outcome.net < 0 ? 'text-lose' : 'text-ivory/80'
                    }`}
                  >
                    {outcome.net === 0 ? '±$0' : `${outcome.net > 0 ? '+' : '−'}${formatMoney(Math.abs(outcome.net))}`}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {banner && !outcome && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  role="status"
                  className="rounded-full bg-ink/85 px-5 py-2 font-display text-lg font-bold text-brass-light shadow-2xl ring-1 ring-brass/40"
                >
                  {banner}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        }
      />

      {error ? (
        <div className="safe-bottom border-t border-white/10 bg-ink/90 px-3 pt-3" role="alert">
          <p className="mb-2 text-center text-sm">{error} Your game is saved.</p>
          <button className="btn-brass mx-auto flex h-14 w-full max-w-md text-lg" onClick={retry}>
            Try again
          </button>
        </div>
      ) : (
        <ActionBar
          view={view}
          waiting={waiting}
          humanSeat={human}
          busy={busy}
          onBet={onBet}
          onPlay={onPlay}
          onResults={onDashboard}
        />
      )}

      <BotSheet botId={info} onClose={() => setInfo(null)} bankroll={info ? view.seats.find((s) => s.botId === info)?.bankroll : undefined} />
    </div>
  );
}
