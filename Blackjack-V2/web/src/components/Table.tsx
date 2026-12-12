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

function Dealer({ view, size }: { view: PublicTable; size: 'md' | 'lg' }) {
  const visible = view.dealer.cards.filter((c): c is string => c !== null);
  const total = visible.length ? handTotal(visible).total : null;
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-end">
        {view.dealer.cards.map((c, i) => (
          <div key={i} className={i ? (size === 'lg' ? '-ml-10' : '-ml-8') : ''} style={{ zIndex: i }}>
            <Card card={c} size={size} index={i} />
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
  const [{ w, h }, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const wide = w >= 640;
  const dealerZone = wide ? 150 : 124; // space for the dealer above the flat edge
  const plateRoom = wide ? 74 : 56; // nameplate hanging below the rail
  const rx = Math.min(w * (wide ? 0.4 : 0.44), 430);
  const ry = Math.max(140, Math.min(h - dealerZone - plateRoom - 8, rx * (wide ? 1.0 : 1.6)));
  const pad = wide ? 30 : 22; // rail sits this far outside the betting arc
  const top = Math.max(4, (h - (dealerZone + ry + pad + plateRoom)) / 2);
  const cx = w / 2;
  const cy = top + dealerZone;
  const RX = rx + pad;
  const RY = ry + pad;

  const n = view.seats.length;
  const angle = (i: number) => ((FIRST_ANGLE - (i * (FIRST_ANGLE - LAST_ANGLE)) / Math.max(1, n - 1)) * Math.PI) / 180;

  return (
    <main ref={ref} className="relative flex-1 overflow-hidden bg-[#071510]">
      {w > 0 && (
        <>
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
          </svg>

          {/* Dealer */}
          <div className="absolute z-10 -translate-x-1/2" style={{ left: cx, top: top + 8 }}>
            <Dealer view={view} size={wide ? 'lg' : 'md'} />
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
            const hy = py + (dy / len) * reach;
            const tilt = you ? 0 : ((a * 180) / Math.PI - 90) * 0.2;
            // Nameplate on the rail, kept on screen.
            const plateHalf = you ? 60 : wide ? 36 : 28;
            const rpx = Math.min(w - plateHalf - 4, Math.max(plateHalf + 4, cx + RX * Math.cos(a)));
            const rpy = cy + RY * Math.sin(a);
            return (
              <div key={s.id}>
                <div
                  className="absolute"
                  style={{ left: hx, top: hy, transform: `translate(-50%, -50%) rotate(${tilt}deg)`, zIndex: you ? 15 : 12 }}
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

          <div className="pointer-events-none absolute inset-x-0 z-40 flex justify-center" style={{ top: cy - 34 }}>
            {overlay}
          </div>
        </>
      )}
    </main>
  );
}
