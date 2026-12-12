import { useEffect } from 'react';
import { type PlayAction, type PublicTable, legalActions, maxBetFor } from '@bj/engine';
import type { Waiting } from '@bj/bots';
import { ChipFace } from './Chip';
import { sfx } from '../lib/sound';

export const BETS = [10, 50, 100, 250] as const;

const PLAYS: { action: PlayAction; label: string; key: string }[] = [
  { action: 'hit', label: 'Hit', key: 'H' },
  { action: 'stand', label: 'Stand', key: 'S' },
  { action: 'double', label: 'Double', key: 'D' },
  { action: 'split', label: 'Split', key: 'P' },
];

interface Props {
  view: PublicTable;
  waiting: Waiting | null;
  humanSeat: number;
  busy: boolean;
  onBet: (amount: number) => void;
  onPlay: (action: PlayAction) => void;
  onResults: () => void;
}

/** Bottom bar: tap a chip to deal, then four play buttons. Nothing else. */
export function ActionBar({ view, waiting, humanSeat, busy, onBet, onPlay, onResults }: Props) {
  const seat = view.seats[humanSeat];
  const canBet = !busy && (waiting?.for === 'nextRound' || (waiting?.for === 'bet' && waiting.seat === humanSeat));
  const myTurn = !busy && waiting?.for === 'play' && waiting.seat === humanSeat;
  const legal = myTurn ? legalActions(view) : [];
  const finished = view.phase === 'finished' && !busy;
  const cap = maxBetFor(view, seat);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toUpperCase();
      if (myTurn) {
        const p = PLAYS.find((x) => x.key === k);
        if (p && legal.includes(p.action)) onPlay(p.action);
      } else if (canBet && ['1', '2', '3', '4'].includes(k)) {
        const amount = BETS[Number(k) - 1];
        if (amount <= cap) onBet(amount);
      } else if (canBet && k === '5' && cap >= view.config.minBet) {
        onBet(cap);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [myTurn, canBet, legal, cap, onBet, onPlay, view.config.minBet]);

  const wrap = 'safe-bottom border-t border-white/10 bg-ink/90 px-3 pt-3 backdrop-blur-md';

  if (finished) {
    return (
      <div className={wrap}>
        <button className="btn-brass mx-auto flex h-14 w-full max-w-md text-lg" onClick={onResults}>
          See results
        </button>
      </div>
    );
  }

  if (canBet || (busy && waiting === null && view.phase !== 'playing')) {
    return (
      <div className={wrap}>
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1.5 sm:gap-2">
          {BETS.map((amount, i) => (
            <button
              key={amount}
              disabled={!canBet || amount > cap}
              onClick={() => {
                sfx.chip();
                onBet(amount);
              }}
              className="btn h-16 flex-col gap-0.5 rounded-2xl bg-white/6 ring-1 ring-white/12 hover:bg-white/12"
              aria-label={`Bet $${amount}`}
            >
              <ChipFace amount={amount} size={32} />
              <span className="money text-xs font-bold">
                ${amount}
                <span className="kbd">{i + 1}</span>
              </span>
            </button>
          ))}
          <button
            disabled={!canBet || cap < view.config.minBet}
            onClick={() => {
              sfx.chip();
              onBet(cap);
            }}
            className="btn h-16 flex-col gap-0 rounded-2xl bg-gradient-to-b from-ruby to-[#8e1f26] text-white ring-1 ring-white/20 hover:brightness-110"
            aria-label={`All in: bet $${cap}`}
          >
            <span className="text-sm leading-none font-black tracking-wide">ALL IN</span>
            <span className="money mt-1 text-[11px] font-bold opacity-90">
              ${cap.toLocaleString('en-US')}
              <span className="kbd">5</span>
            </span>
          </button>
        </div>
        <p className="mt-1.5 h-4 text-center text-[11px] text-ivory/45">{canBet ? 'Pick your bet' : ''}</p>
      </div>
    );
  }

  return (
    <div className={wrap}>
      <div className="mx-auto grid max-w-md grid-cols-4 gap-2">
        {PLAYS.map((p) => {
          const enabled = myTurn && legal.includes(p.action);
          return (
            <button
              key={p.action}
              disabled={!enabled}
              onClick={() => onPlay(p.action)}
              className={`${p.action === 'hit' || p.action === 'stand' ? 'btn-brass' : 'btn-ghost'} h-16 flex-col gap-0 text-[15px]`}
            >
              {p.label}
              <span className="kbd !ml-0">{p.key}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 h-4 text-center text-[11px] text-ivory/45">{myTurn ? 'Your move' : ''}</p>
    </div>
  );
}
