# ♠ Blackjack Daily

**[▶ Play now: blackjack-daily.vercel.app](https://blackjack-daily.vercel.app/)**

[![Play Blackjack Daily: 10 hands, $1,000 in play money, beat the AI](web/public/og.png)](https://blackjack-daily.vercel.app/)

A quick blackjack game you play once a day. You get **10 hands and $1,000 in pretend chips** at a
table with four AI players. Finish with as much as you can, see where you land on today's
leaderboard, and share your tiles.

Free, open source, no sign-up, no ads. The once-a-day format is inspired by daily puzzle games.

> **This is a game, not gambling.** Chips are pretend: they can't be bought, sold, cashed out or
> exchanged for anything, and there are no prizes. See the [disclaimer](#disclaimer).

## How it plays

- Tap a chip ($10, $50, $100, $250 or **All in**) to bet and deal. Then Hit, Stand, Double or Split.
- Ten tiles at the top fill in as you play: 🟩 win · 🟨 blackjack · ⬜ push · ⬛ loss.
- After hand 10 (or when you run out of chips) you get your result, your stats, today's leaderboard
  and a Share button.
- Every player gets their own random shuffle. Reloading resumes your game, it never re-deals.
- A new table opens every day at midnight New York time.

```
Blackjack Daily #1  +$225

🟩🟩⬛🟩🟨
🟩⬛🟩🟩⬛

https://blackjack-daily.vercel.app/
```

**House rules:** 6 decks · dealer stands on 17 · blackjack pays 3 to 2 · double on any two cards,
including after a split · split up to 4 hands, split Aces get one card each · no insurance or
surrender · bets in steps of $10, up to everything you have.

## The AI players

These are models from the original project in this repo, ported to TypeScript.

| Player | How it decides |
|---|---|
| **Mike** | Basic strategy, plus Hi-Lo card counting |
| **Emma** | Random forest trained on Mike's decisions |
| **Sofia** | Decision tree trained on Bertan's own hands |
| **Mia** | Neural network trained on Bertan's own hands |
| **Leo** | Neural network trained on Mike's decisions |
| **Jack** | Q-learning (only hits or stands) |

Emma and Mike play every day. One of Sofia or Mia and one of Jack or Leo join them. They all size
their bets with the same Hi-Lo count. On the leaderboard they carry an **AI** tag, and their score
comes from one bots-only game the server plays each day.

<details>
<summary>How the models were ported</summary>

- `tools/export_models.py` reads the original models from `../Backend/Bots` (it never changes them)
  and writes JSON to `packages/bots/models`.
- The TypeScript versions must match 2,000 Python predictions exactly (`npm test`).
- Emma's forest was retrained because the original file is 44 MB. The smaller one has the same
  holdout accuracy (81.7%) and agrees with the original on about 96% of decisions.
- A model makes the first decision on each hand. After that the bot hits below 17, as in the
  original. Mike and Jack use their own method for every decision.
- If a model picks a move that isn't allowed, the bot plays basic strategy instead.

</details>

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # rules, bots and server logic
```

Without a `web/.env` file the game runs fully offline, with no leaderboard. To go online, copy
`web/.env.example` to `web/.env` and fill in your Supabase project's URL and publishable key.

```
packages/engine   game rules, no dependencies
packages/bots     AI players and their models
web/              the app (React, Vite, Tailwind)
api/              a daily ping (Vercel cron) that keeps the free database awake
supabase/         database migrations and the `daily` server function
tools/, scripts/  model export, preview image, simulations
```

<details>
<summary>Hosting your own copy</summary>

1. Create a Supabase project and apply everything in `supabase/migrations`.
2. Run `npm run sync:shared`, then `npx supabase functions deploy daily --project-ref <your-ref>`.
   The function checks the player key itself, so it runs with `verify_jwt = false`.
3. On Vercel, import the repo, set the root directory to `Blackjack-V2`, and add `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`. `vercel.json` covers the rest. On any other static host, also set
   `VITE_SITE_URL` (your public address, used for link previews), run `npm run build` and serve `web/dist`.

The cards are dealt on the server, so the browser never sees the shoe or the dealer's hidden card.
The function loads the AI models from this repo on GitHub, pinned to one commit. Set
`MODELS_BASE_URL` to host them yourself.

If you run your own copy, you're responsible for it, including the privacy notice and any rules
about simulated gambling where you or your players live.

</details>

## Privacy

There are no accounts, ads or tracking cookies, and the game never asks for your name
or email.

| Where | What | Why |
|---|---|---|
| Your browser (local storage) | A random player key, your stats, and small settings | To remember you on this device |
| The game's database | A hash of that key, your cards, bets and results, and when you played | To run the game. Cleared after 30 days; scores stay |
| Vercel Web Analytics | Page visited, referring site, rough location, device and browser type. No cookies | To count visits |
| Public leaderboard | An auto-generated name like "Lucky Fox" and your score | So players can compare |

The database runs on Supabase. Like any website, the hosting providers may log technical details
such as IP addresses. Scores are public, including the hashed ID behind them.

To erase everything, use **Delete my data** under **Terms & privacy** in the game. It removes your games and scores
from the server and everything saved in your browser. Do this before clearing your browser's data:
the key stored there is the only way to tell which scores are yours.

## Disclaimer

- **No real money.** Chips have no value. Nothing can be bought, won, withdrawn or redeemed.
- **Not gambling, and not advice.** Nothing here is gambling, betting, financial or investment
  advice. The AI players are a learning project, not a system for beating a casino, and results in
  this game say nothing about results with real money.
- **For adults.** The game simulates a casino card game and is meant for people 18 or older.
- **Hobby project.** It's made for fun and earns nothing. It comes as is, with no warranty, and may
  change, break or disappear at any time.
- **Independent.** Not affiliated with or endorsed by any casino, or by any other game or its owner.

If gambling is causing problems for you or someone you know, free support exists, for example
[Gamblers Anonymous](https://www.gamblersanonymous.org/).

## License

[MIT](LICENSE) © 2026 Bertan Berker. You can use, change and share this code, as long as you
keep the copyright notice.

The bundled fonts, [Fraunces](https://github.com/undercasetype/Fraunces) and
[Manrope](https://github.com/sharanda/manrope), are under the SIL Open Font License 1.1. Notices for
every bundled library and font are in [licenses.txt](web/public/licenses.txt) (`npm run licenses`).

Found a bug or have an idea? [Open an issue](https://github.com/MozartofCode/Blackjack/issues).
