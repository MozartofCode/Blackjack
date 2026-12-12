import { motion, useReducedMotion } from 'framer-motion';
import type { Tile } from '@bj/engine';

export const TILE_STYLE: Record<Tile, string> = {
  win: 'bg-[#4a9d5b] border-[#4a9d5b]',
  blackjack: 'bg-[#c9a227] border-[#c9a227]',
  push: 'bg-[#8a8f8c] border-[#8a8f8c]',
  loss: 'bg-[#2c3330] border-[#3d4642]',
};

interface Props {
  tiles: Tile[];
  total: number;
  /** Index of the hand being played (outlined), if any. */
  current?: number | null;
  size?: 'sm' | 'md';
  /** Wrap into rows of five (results card). */
  rows?: boolean;
}

/** The Wordle row: one square per hand, filled in as hands finish. */
export function Tiles({ tiles, total, current = null, size = 'sm', rows }: Props) {
  const reduce = useReducedMotion();
  const box = size === 'sm' ? 'h-5 w-5 rounded-[4px] sm:h-6 sm:w-6 sm:rounded-[5px]' : 'h-11 w-11 rounded-lg';
  return (
    <div
      className={`grid ${rows ? 'grid-cols-5 gap-1.5' : 'gap-1 sm:gap-1.5'}`}
      style={rows ? undefined : { gridTemplateColumns: `repeat(${total}, auto)` }}
      aria-label={`${tiles.length} of ${total} hands played`}
    >
      {Array.from({ length: total }, (_, i) => {
        const t = tiles[i];
        return (
          <motion.div
            key={`${i}-${t ?? 'empty'}`}
            initial={t && !reduce ? { rotateX: -90 } : false}
            animate={{ rotateX: 0 }}
            transition={{ duration: 0.35, delay: rows ? i * 0.06 : 0 }}
            className={`${box} border-2 ${
              t ? TILE_STYLE[t] : i === current ? 'border-ivory/70' : 'border-white/15'
            }`}
            title={t}
          />
        );
      })}
    </div>
  );
}
