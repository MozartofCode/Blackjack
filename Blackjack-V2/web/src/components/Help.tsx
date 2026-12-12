import { Modal } from './Modal';

const LINES = [
  ['🃏', 'Get closer to 21 than the dealer'],
  ['🔟', '10 hands. $1,000 to play with'],
  ['🏆', 'Most money wins. New table daily'],
];

export function Help({ open, onClose, onAbout }: { open: boolean; onClose: () => void; onAbout: () => void }) {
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
      <p className="mt-3 text-center text-xs text-ivory/60">
        Pretend money, just for fun ·{' '}
        <button className="-my-2 py-2 font-semibold underline underline-offset-2" onClick={onAbout}>
          About
        </button>
      </p>
    </Modal>
  );
}
