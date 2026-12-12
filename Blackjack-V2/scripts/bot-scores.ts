// Official AI scores for a day: the day's shoe played with only the bots.
// Same as the `daily` function computes when a day's table is created.
// Usage: npx tsx scripts/bot-scores.ts <day YYYY-MM-DD> <seed_secret>
import { DAILY_CONFIG, createTable } from '@bj/engine';
import { BOTS, type BotId, dailyLineup, dailySeats, simulateToEnd } from '@bj/bots';
import { models } from '@bj/bots/bundle';

const [day, secret] = process.argv.slice(2);
if (!day || !secret) {
  console.error('usage: tsx scripts/bot-scores.ts <day> <seed_secret>');
  process.exit(1);
}
const end = simulateToEnd(createTable(`${day}:${secret}`, dailySeats(day, null), DAILY_CONFIG), models);
const results = end.seats.filter((s) => s.kind === 'bot').map((s) => ({ bot_id: s.botId!, final_bankroll: s.bankroll }));
console.log(JSON.stringify({ day, lineup: dailyLineup(day), results }, null, 2));
for (const r of results) console.error(`${BOTS[r.bot_id as BotId].name.padEnd(6)} $${r.final_bankroll}`);
