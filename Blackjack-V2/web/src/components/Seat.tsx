import { AnimatePresence, motion } from 'framer-motion';
import { type Hand, type Seat as SeatT, formatMoney, handTotal } from '@bj/engine';
import { BOTS, type BotId } from '@bj/bots';
import { Avatar } from './Avatar';
import { Card, type CardSize } from './Card';
import { Chip } from './Chip';

const money = (n: number) => (n === 0 ? 'Push' : `${n > 0 ? '+' : '−'}${formatMoney(Math.abs(n))}`);
const tone = (n: number) => (n > 0 ? 'bg-win text-ink' : n < 0 ? 'bg-lose text-white' : 'bg-push text-ink');

/** Small money tag. Sits above cards, never on them. */
function ResultTag({ net, small }: { net: number; small?: boolean }) {
  return (
    <motion.span
      initial={{ scale: 0.5, opacity: 0, y: 6 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      className={`money rounded-full font-extrabold shadow-lg ${small ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs'} ${tone(net)}`}
    >
      {money(net)}
    </motion.span>
  );
}

export function HandView({
  hand,
  size,
  active,
  overlap,
  tagSlot,
}: {
  hand: Hand;
  size: CardSize;
  active: boolean;
  overlap: string;
  /** Reserve a row above the cards for this hand's result tag (your seat). */
  tagSlot?: boolean;
}) {
  const { total, soft } = handTotal(hand.cards);
  const showTotal = hand.cards.length >= 2 || (hand.cards.length === 1 && hand.fromSplit);
  const lost = hand.result === 'bust' || hand.result === 'lose' || hand.surrendered;
  return (
    <div className="relative flex flex-col items-center">
      {tagSlot && (
        <div className="mb-1 flex h-6 items-end">
          <AnimatePresence>{hand.result && <ResultTag net={hand.net ?? 0} />}</AnimatePresence>
        </div>
      )}
      <div className={`relative flex ${active ? 'drop-shadow-[0_0_14px_rgba(240,201,119,.55)]' : ''}`}>
        {hand.cards.map((c, i) => (
          <div key={`${i}-${c}`} className={i ? overlap : ''} style={{ zIndex: i }}>
            <Card card={c} size={size} index={i} dim={lost} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex h-5 items-center gap-1">
        {showTotal && (
          <span
            className={`money rounded-full px-1.5 text-[11px] font-bold ${
              total > 21 ? 'bg-lose/90 text-white' : total === 21 ? 'bg-brass-light text-ink' : 'bg-black/45 text-ivory'
            }`}
          >
            {soft && total < 21 ? `${total - 10}/${total}` : total}
          </span>
        )}
        {hand.doubled && <span className="rounded-full bg-white/15 px-1.5 text-[10px] font-bold">×2</span>}
      </div>
    </div>
  );
}

interface SeatProps {
  seat: SeatT;
  you?: boolean;
  activeHand: number | null;
  note?: { text: string; key: number };
  onInfo?: () => void;
  compact?: boolean;
}

export function SeatView({ seat, you, activeHand, note, onInfo, compact }: SeatProps) {
  const size: CardSize = you ? 'lg' : compact ? 'sm' : 'md';
  const overlap = you ? '-ml-9 sm:-ml-10' : compact ? '-ml-6' : '-ml-8';
  const bot = seat.botId ? BOTS[seat.botId as BotId] : null;
  const isTurn = activeHand !== null;
  const empty = seat.kind === 'empty';
  const settled = seat.hands.length > 0 && seat.hands.every((h) => h.result);
  const seatNet = seat.hands.reduce((a, h) => a + (h.net ?? 0), 0);

  if (empty) return <div className="min-w-0 flex-1" />;

  return (
    <div className={`relative flex min-w-0 flex-col items-center ${seat.sittingOut ? 'opacity-40' : ''}`}>
      {/* Speech bubble */}
      <div className="pointer-events-none absolute -top-8 z-20 flex w-[140%] justify-center">
        <AnimatePresence mode="wait">
          {!you && settled && <ResultTag key="result" net={seatNet} small />}
          {note && !you && !settled && (
            <motion.div
              key={note.key}
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              className="max-w-full truncate rounded-full bg-ivory px-2 py-1 text-[9px] leading-tight font-semibold text-ink shadow-xl sm:text-[11px]"
            >
              {note.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Hands */}
      <div className={`flex items-end justify-center gap-2 ${you ? 'min-h-[156px] sm:min-h-[168px]' : compact ? 'min-h-[76px]' : 'min-h-[96px]'}`}>
        {seat.hands.map((h, i) => (
          <HandView
            key={i}
            hand={h}
            size={seat.hands.length > 2 && you ? 'md' : size}
            active={isTurn && activeHand === i}
            overlap={overlap}
            tagSlot={you}
          />
        ))}
      </div>

      {/* Bet */}
      <div className="flex h-7 items-center">
        <AnimatePresence>{seat.bet > 0 && <Chip amount={seat.bet} key="chip" small={!you} />}</AnimatePresence>
      </div>

      {/* Nameplate */}
      <button
        type="button"
        onClick={onInfo}
        disabled={!onInfo}
        className={`mt-0.5 flex max-w-full items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1 transition ${
          isTurn ? 'bg-brass/25 ring-2 ring-brass-light' : 'bg-black/35 ring-1 ring-white/10'
        } ${onInfo ? 'hover:bg-black/50' : ''}`}
        aria-label={bot ? `${bot.name}, ${formatMoney(seat.bankroll)}. Show details` : undefined}
      >
        <Avatar botId={seat.botId} you={you} size={you ? 30 : compact ? 22 : 26} />
        <div className="min-w-0 text-left leading-tight">
          <div className={`truncate font-bold ${you ? 'text-sm' : 'text-[11px]'}`}>{you ? 'You' : (bot?.handle ?? seat.name)}</div>
          <div className={`money truncate font-semibold text-brass-light ${you ? 'text-xs' : 'text-[10px]'}`}>
            {formatMoney(seat.bankroll)}
          </div>
        </div>
      </button>
    </div>
  );
}
