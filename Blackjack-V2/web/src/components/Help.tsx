import { useState } from 'react';
import { Modal } from './Modal';
import { isMuted, setMuted } from '../lib/sound';

const LINES = [
  ['🃏', 'Get closer to 21 than the dealer'],
  ['🔟', '10 hands. $1,000 to play with'],
  ['🏆', 'Most money wins. New table daily'],
];

export function Help({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [muted, setMutedState] = useState(isMuted());
  return (
    <Modal open={open} onClose={onClose} title="Blackjack Daily">
      <ul className="flex flex-col gap-3">
        {LINES.map(([icon, text]) => (
          <li key={text} className="flex items-center gap-3 text-base font-semibold">
            <span className="text-2xl">{icon}</span>
            {text}
          </li>
        ))}
      </ul>
      <button className="btn-brass mt-6 h-14 w-full text-lg" onClick={onClose}>
        Play
      </button>
      <button
        className="mx-auto mt-3 block text-xs text-ivory/45"
        onClick={() => {
          setMuted(!muted);
          setMutedState(!muted);
        }}
      >
        {muted ? '🔇 Sound off' : '🔊 Sound on'}
      </button>
    </Modal>
  );
}
