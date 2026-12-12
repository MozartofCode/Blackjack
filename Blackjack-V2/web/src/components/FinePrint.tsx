/** The one-line disclaimer, with the way in to the full text. */
export function FinePrint({ onOpen }: { onOpen: () => void }) {
  return (
    <p className="text-center text-xs text-ivory/65">
      Pretend money, not gambling ·{' '}
      <button className="-my-2 py-2 font-semibold text-ivory/90 underline underline-offset-2" onClick={onOpen}>
        Terms & privacy
      </button>
    </p>
  );
}
