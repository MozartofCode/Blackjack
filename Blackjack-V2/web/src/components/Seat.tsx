import { AnimatePresence, motion } from 'framer-motion';
import { type Hand, type Seat as SeatT, formatMoney, handTotal } from '@bj/engine';
import { BOTS, type BotId } from '@bj/bots';
import { Avatar } from './Avatar';
import { Card, type CardSize } from './Card';
import { Chip, ChipFace } from './Chip';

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

/** A seat's cards, with the bot's speech bubble or result tag above them. */
export function SeatHands({
  seat,
  you,
  activeHand,
  note,
  size,
}: {
  seat: SeatT;
  you?: boolean;
  activeHand: number | null;
  note?: { text: string; key: number };
  size: CardSize;
}) {
  const overlap = size === 'lg' ? '-ml-9 sm:-ml-10' : size === 'md' ? '-ml-8' : '-ml-6';
  const settled = seat.hands.length > 0 && seat.hands.every((h) => h.result);
  const seatNet = seat.hands.reduce((a, h) => a + (h.net ?? 0), 0);
  return (
    <div className={`relative flex flex-col items-center ${seat.sittingOut ? 'opacity-40' : ''}`}>
      {!you && (
        <div className="pointer-events-none absolute -top-7 z-20 flex w-[160%] justify-center">
          <AnimatePresence mode="wait">
            {settled && <ResultTag key="result" net={seatNet} small />}
            {note && !settled && (
              <motion.div
                key={note.key}
                initial={{ opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4 }}
                className="max-w-full truncate rounded-full bg-ivory px-2 py-0.5 text-[10px] leading-tight font-semibold text-ink shadow-xl"
              >
                {note.text}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      <div className="flex items-end justify-center gap-2">
        {seat.hands.map((h, i) => (
          <HandView
            key={i}
            hand={h}
            size={seat.hands.length > 2 && size === 'lg' ? 'md' : size}
            active={activeHand === i}
            overlap={overlap}
            tagSlot={you}
          />
        ))}
      </div>
    </div>
  );
}

/** A seat's spot on the rail. Bots: compact avatar tag. You: chip + nameplate. */
export function SeatPlate({
  seat,
  you,
  isTurn,
  onInfo,
  large,
}: {
  seat: SeatT;
  you?: boolean;
  isTurn: boolean;
  onInfo?: () => void;
  large?: boolean;
}) {
  const bot = seat.botId ? BOTS[seat.botId as BotId] : null;
  if (!you) {
    return (
      <button
        type="button"
        onClick={onInfo}
        disabled={!onInfo}
        className={`flex flex-col items-center leading-none ${seat.sittingOut ? 'opacity-40' : ''}`}
        aria-label={bot ? `${bot.name}, ${formatMoney(seat.bankroll)}. Show details` : undefined}
      >
        <span className={`relative rounded-full ${isTurn ? 'ring-2 ring-brass-light ring-offset-2 ring-offset-[#2b1a0e]' : ''}`}>
          <Avatar botId={seat.botId} size={large ? 40 : 28} />
          {seat.bet > 0 && (
            <span className="absolute -right-2 -bottom-1">
              <ChipFace amount={seat.bet} size={large ? 20 : 16} />
            </span>
          )}
        </span>
        <span className="mt-1 rounded-full bg-[#0b1712]/90 px-1.5 py-0.5 text-center shadow">
          <span className={`block font-bold ${large ? 'text-xs' : 'text-[10px]'}`}>{bot?.handle ?? seat.name}</span>
          <span className={`money block font-semibold text-brass-light ${large ? 'text-[11px]' : 'text-[9px]'}`}>{formatMoney(seat.bankroll)}</span>
        </span>
      </button>
    );
  }
  return (
    <div className="flex flex-col items-center">
      <div className="flex h-6 items-center">
        <AnimatePresence>{seat.bet > 0 && <Chip amount={seat.bet} key="chip" />}</AnimatePresence>
      </div>
      <div
        className={`flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1 whitespace-nowrap shadow-lg transition ${
          isTurn ? 'bg-[#3a2c12] ring-2 ring-brass-light' : 'bg-[#0b1712] ring-1 ring-white/15'
        }`}
      >
        <Avatar you size={30} />
        <div className="text-left leading-tight">
          <div className="text-sm font-bold">You</div>
          <div className="money text-xs font-semibold text-brass-light">{formatMoney(seat.bankroll)}</div>
        </div>
      </div>
    </div>
  );
}
