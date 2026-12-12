import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { type PublicTable, handTotal } from '@bj/engine';
import type { BotId } from '@bj/bots';
import { Card } from './Card';
import { SeatHands, SeatPlate } from './Seat';

/**
 * A casino half-moon table: the dealer behind the flat edge, players evenly
 * spaced along the curved rail, each player's cards just inside the rail,
 * pointing at the dealer. Positions are computed from the measured size so
 * the arc stays a true, even curve on any screen.
 */

const FIRST_ANGLE = 170; // degrees; 90 = straight down (front and center)
const LAST_ANGLE = 10;

function Dealer({ view, size }: { view: PublicTable; size: 'lg' | 'xl' }) {
  const visible = view.dealer.cards.filter((c): c is string => c !== null);
  const total = visible.length ? handTotal(visible).total : null;
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-end">
        {view.dealer.cards.map((c, i) => (
          <div key={i} className={i ? (size === 'xl' ? '-ml-12' : '-ml-10') : ''} style={{ zIndex: i }}>
            <Card card={c} size={size} index={i} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 h-7">
        {total !== null && (
          <span
            className={`money rounded-full px-3 py-0.5 text-base font-extrabold shadow ${total > 21 ? 'bg-lose text-white' : 'bg-black/55'}`}
          >
            {total}
          </span>
        )}
      </div>
    </div>
  );
}

interface Props {
  view: PublicTable;
  human: number;
  notes: Record<number, { text: string; key: number }>;
  onInfo: (id: BotId) => void;
  /** Overlays (your result, banners), centered on the table. */
  overlay?: ReactNode;
}

export function Table({ view, human, notes, onInfo, overlay }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const wide = box.w >= 640;
  // On short screens (small phones, low laptop windows) lay the table out at a
  // comfortable height and shrink the whole thing to fit, so nothing overlaps.
  const k = Math.min(1, box.h / (wide ? 500 : 450)) || 1;
  const w = box.w / k;
  const h = box.h / k;
  const dealerZone = wide ? 178 : 146; // space for the dealer above the flat edge
  const plateRoom = wide ? 74 : 56; // nameplate hanging below the rail
  const pad = wide ? 30 : 22; // rail sits this far outside the betting arc
  const rx = Math.min(w * (wide ? 0.4 : 0.44), 430);
  const ry = Math.max(140, Math.min(h - dealerZone - plateRoom - pad - 8, rx * (wide ? 1.0 : 1.6)));
  const top = Math.max(4, (h - (dealerZone + ry + pad + plateRoom)) / 2);
  const cx = w / 2;
  const cy = top + dealerZone;
  const RX = rx + pad;
  const RY = ry + pad;

  // Arcs for the printed felt text, concentric with the table.
  const a1 = rx * (wide ? 0.5 : 0.5);
  const b1 = ry * (wide ? 0.34 : 0.34);
  const a2 = a1 * 1.1;
  const b2 = b1 + (wide ? 24 : 15);

  const n = view.seats.length;
  const angle = (i: number) => ((FIRST_ANGLE - (i * (FIRST_ANGLE - LAST_ANGLE)) / Math.max(1, n - 1)) * Math.PI) / 180;

  return (
    <main ref={ref} className="relative flex-1 overflow-hidden bg-[#071510]">
      {w > 0 && (
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: w, height: h, transform: k < 1 ? `scale(${k})` : undefined }}>
          {/* The table: flat dealer edge on top, half-moon below, padded rail. */}
          <svg className="pointer-events-none absolute inset-0" width={w} height={h} aria-hidden>
            <defs>
              <radialGradient id="felt" cx="50%" cy="35%" r="75%">
                <stop offset="0" stopColor="#1d6b4c" />
                <stop offset="0.6" stopColor="#11503a" />
                <stop offset="1" stopColor="#0a3627" />
              </radialGradient>
            </defs>
            <path
              d={`M ${cx - RX} ${top} L ${cx + RX} ${top} L ${cx + RX} ${cy} A ${RX} ${RY} 0 0 1 ${cx - RX} ${cy} Z`}
              fill="url(#felt)"
            />
            {/* rail */}
            <path
              d={`M ${cx + RX} ${cy} A ${RX} ${RY} 0 0 1 ${cx - RX} ${cy}`}
              fill="none"
              stroke="#2b1a0e"
              strokeWidth={wide ? 18 : 12}
            />
            <path
              d={`M ${cx + RX} ${cy} A ${RX} ${RY} 0 0 1 ${cx - RX} ${cy}`}
              fill="none"
              stroke="rgba(212,162,76,.55)"
              strokeWidth="1.2"
              transform={`translate(0 ${wide ? -9 : -6})`}
            />
            {/* betting arc */}
            <path
              d={`M ${cx + rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx - rx} ${cy}`}
              fill="none"
              stroke="rgba(212,162,76,.22)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            {/* Printed on the felt, like a casino layout */}
            <path id="felt-line-1" d={`M ${cx - a1} ${cy} A ${a1} ${b1} 0 0 0 ${cx + a1} ${cy}`} fill="none" />
            <path id="felt-line-2" d={`M ${cx - a2} ${cy} A ${a2} ${b2} 0 0 0 ${cx + a2} ${cy}`} fill="none" />
            <text
              fill="rgba(240,201,119,.42)"
              fontFamily="Fraunces Variable, Georgia, serif"
              fontWeight="700"
              fontSize={wide ? 17 : 10}
              letterSpacing={wide ? 3 : 1.2}
              textAnchor="middle"
            >
              <textPath href="#felt-line-1" startOffset="50%">
                BLACKJACK PAYS 3 TO 2
              </textPath>
            </text>
            <text
              fill="rgba(240,201,119,.3)"
              fontFamily="Manrope Variable, system-ui, sans-serif"
              fontWeight="700"
              fontSize={wide ? 12 : 8}
              letterSpacing={wide ? 2.5 : 1}
              textAnchor="middle"
            >
              <textPath href="#felt-line-2" startOffset="50%">
                DEALER STANDS ON 17
              </textPath>
            </text>
          </svg>

          {/* Dealer */}
          <div className="absolute z-10 -translate-x-1/2" style={{ left: cx, top: top + 12 }}>
            <Dealer view={view} size={wide ? 'xl' : 'lg'} />
          </div>

          {view.seats.map((s, i) => {
            if (s.kind === 'empty') return null;
            const you = s.id === human;
            const a = angle(i);
            const px = cx + rx * Math.cos(a);
            const py = cy + ry * Math.sin(a);
            // Unit vector from the seat toward the table's center (the dealer).
            const dx = cx - px;
            const dy = cy - py;
            const len = Math.hypot(dx, dy) || 1;
            // Cards sit just inside the rail, near their own seat.
            // Side seats need more room to clear their name tag; the inner ones
            // stay close to the rail so they don't crowd your cards.
            const side = Math.abs(Math.cos(a));
            const reach = you ? (wide ? 112 : 92) : (wide ? 56 : 44) + side * (wide ? 20 : 20);
            const hx = px + (dx / len) * reach;
            // Half the width of a two-card bot hand (card + one overlap step).
            const half = wide ? 32 : 24;
            const hy = py + (dy / len) * reach;
            // Nameplate on the rail, kept on screen.
            const plateHalf = you ? 60 : wide ? 36 : 28;
            const rpx = Math.min(w - plateHalf - 4, Math.max(plateHalf + 4, cx + RX * Math.cos(a)));
            const rpy = cy + RY * Math.sin(a);
            return (
              <div key={s.id}>
                <div
                  className="absolute"
                  style={{
                    left: hx,
                    top: hy,
                    // As bots take cards their hands grow into open felt: the
                    // seats beside you grow outward (away from your cards), the
                    // far side seats grow inward (away from their name tags).
                    transform: you
                      ? 'translate(-50%, -50%)'
                      : (px < cx) === (side < 0.8)
                        ? `translate(calc(-100% + ${half}px), -50%)`
                        : `translate(-${half}px, -50%)`,
                    zIndex: you ? 15 : 12,
                  }}
                >
                  <SeatHands
                    seat={s}
                    you={you}
                    activeHand={view.turn?.seat === s.id ? view.turn.hand : null}
                    note={notes[s.id]}
                    size={you ? (w >= 360 ? 'lg' : 'md') : wide ? 'md' : 'sm'}
                  />
                </div>
                <div className="absolute z-20" style={{ left: rpx, top: rpy, transform: you ? 'translate(-50%, -38%)' : 'translate(-50%, -50%)' }}>
                  <SeatPlate
                    seat={s}
                    you={you}
                    large={wide}
                    isTurn={view.turn?.seat === s.id}
                    onInfo={s.botId ? () => onInfo(s.botId as BotId) : undefined}
                  />
                </div>
              </div>
            );
          })}

          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
            {overlay}
          </div>
        </div>
      )}
    </main>
  );
}
