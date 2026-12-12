import { useState } from 'react';
import { DAILY_CONFIG } from '@bj/engine';
import { Modal } from './Modal';
import { TILE_STYLE } from './Tiles';
import { isMuted, setMuted } from '../lib/sound';

const LEGEND = [
  ['win', 'Won the hand'],
  ['blackjack', 'Blackjack'],
  ['push', 'Push'],
  ['loss', 'Lost the hand'],
] as const;

export function Help({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [muted, setMutedState] = useState(isMuted());
  return (
    <Modal open={open} onClose={onClose} title="How to play">
      <p className="text-[15px] leading-relaxed">
        Play <b>{DAILY_CONFIG.maxRounds} hands</b> of blackjack with <b>$1,000</b>. Four AI bots play the same cards. Finish
        with the most money.
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ivory/80">
        <li>Tap a chip to bet and deal.</li>
        <li>Get closer to 21 than the dealer without going over.</li>
        <li>A new table every day, the same for everyone.</li>
      </ul>
      <div className="mt-5 grid grid-cols-2 gap-2">
        {LEGEND.map(([tile, label]) => (
          <div key={tile} className="flex items-center gap-2 text-sm">
            <span className={`h-6 w-6 rounded-[5px] border-2 ${TILE_STYLE[tile]}`} />
            {label}
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm">
        <span className="text-ivory/60">Play money only</span>
        <button
          className="btn-ghost h-9 rounded-full px-3 text-xs"
          onClick={() => {
            setMuted(!muted);
            setMutedState(!muted);
          }}
        >
          {muted ? 'Sound off' : 'Sound on'}
        </button>
      </div>
    </Modal>
  );
}
