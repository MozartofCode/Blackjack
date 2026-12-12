import { type SeatInit, pick } from '@bj/engine';

export type BotId = 'bot1' | 'bot2' | 'bot3' | 'bot4' | 'bot5' | 'bot6';
export type BotKind = 'basic' | 'nn' | 'tree' | 'forest' | 'q';

export interface BotProfile {
  id: BotId;
  name: string;
  /** One-word handle shown on chips and seats. */
  handle: string;
  kind: BotKind;
  model: string;
  trainedOn: string;
  blurb: string;
  /** From Backend/Bots/Bots_Comparison.csv (100 runs of up to 300 hands). */
  sim: { avgProfitPct: number; timesOver30: number };
  /** Accent hue for the avatar. */
  hue: number;
  gender: 'woman' | 'man';
}

export const BOTS: Record<BotId, BotProfile> = {
  bot1: {
    id: 'bot1', name: 'Mike', handle: 'Mike', kind: 'basic', gender: 'man',
    model: 'Basic strategy + Hi-Lo card counting', trainedOn: "Bertan's basic strategy table",
    blurb: 'Mike plays by the book and counts cards. When the deck turns in his favor, he bets bigger.',
    sim: { avgProfitPct: -22.4, timesOver30: 37 }, hue: 42,
  },
  bot2: {
    id: 'bot2', name: 'Leo', handle: 'Leo', kind: 'nn', gender: 'man',
    model: 'Neural network', trainedOn: "10,000 of Mike's decisions",
    blurb: 'Leo is a neural network that learned by watching Mike play.',
    sim: { avgProfitPct: -70.3, timesOver30: 17 }, hue: 200,
  },
  bot3: {
    id: 'bot3', name: 'Mia', handle: 'Mia', kind: 'nn', gender: 'woman',
    model: 'Neural network', trainedOn: "Bertan's own hands",
    blurb: 'Mia is a neural network trained on how Bertan really plays, gut calls included.',
    sim: { avgProfitPct: -68.6, timesOver30: 20 }, hue: 280,
  },
  bot4: {
    id: 'bot4', name: 'Emma', handle: 'Emma', kind: 'forest', gender: 'woman',
    model: 'Random forest', trainedOn: "10,000 of Mike's decisions",
    blurb: 'Emma is a random forest: 40 decision trees vote on her moves. The best bot in testing.',
    sim: { avgProfitPct: -5.1, timesOver30: 51 }, hue: 140,
  },
  bot5: {
    id: 'bot5', name: 'Sofia', handle: 'Sofia', kind: 'tree', gender: 'woman',
    model: 'Decision tree', trainedOn: "Bertan's own hands",
    blurb: "Sofia is a single decision tree grown from Bertan's play. Quick, and sometimes bold.",
    sim: { avgProfitPct: -41.7, timesOver30: 29 }, hue: 95,
  },
  bot6: {
    id: 'bot6', name: 'Jack', handle: 'Jack', kind: 'q', gender: 'man',
    model: 'Reinforcement learning (Q-learning)', trainedOn: '100,000 practice games',
    blurb: 'Jack taught himself by trial and error. He only knows hit and stand.',
    sim: { avgProfitPct: -49.7, timesOver30: 17 }, hue: 0,
  },
};

/** Emma and Mike sit every day; one more woman and one more man rotate in. */
export const HEADLINERS: BotId[] = ['bot4', 'bot1'];
export const ROTATION_WOMEN: BotId[] = ['bot5', 'bot3'];
export const ROTATION_MEN: BotId[] = ['bot6', 'bot2'];

/** Seat index of the human at the 5-seat Daily Table (center). */
export const HUMAN_SEAT = 2;

/** Today's 4 bots, always two women and two men. Seats: woman · Mike · YOU · Emma · man. */
export function dailyLineup(seed: string): BotId[] {
  const [w] = pick(ROTATION_WOMEN, 1, `${seed}#lineup-w`);
  const [m] = pick(ROTATION_MEN, 1, `${seed}#lineup-m`);
  return [w, 'bot1', 'bot4', m];
}

export function dailySeats(seed: string, humanName: string | null): SeatInit[] {
  const [s0, s1, s3, s4] = dailyLineup(seed);
  const bot = (id: BotId): SeatInit => ({ kind: 'bot', name: BOTS[id].handle, botId: id });
  return [
    bot(s0),
    bot(s1),
    humanName === null ? { kind: 'empty', name: '' } : { kind: 'human', name: humanName },
    bot(s3),
    bot(s4),
  ];
}
