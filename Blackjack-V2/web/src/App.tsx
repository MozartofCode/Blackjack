import { useEffect, useState } from 'react';
import { dayKey, shareGrid } from '@bj/engine';
import { About } from './components/About';
import { Dashboard, type RankInfo } from './components/Dashboard';
import { Game } from './components/Game';
import { Help } from './components/Help';
import type { TableDriver } from './game/driver';
import { useGame } from './game/store';
import { createDailyDriver, isOnline } from './lib/backend';
import { recordDaily } from './lib/stats';
import { load, save } from './lib/storage';

type Finishable = TableDriver & { finish?: () => Promise<RankInfo | null> };

function Splash({ text }: { text: string }) {
  return (
    <div className="felt grid h-full place-items-center p-6 text-center">
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="font-display text-3xl font-black">Blackjack Daily</div>
        <p className="text-sm text-ivory/60">{text}</p>
      </div>
    </div>
  );
}

/** One screen, one table a day — like Wordle. */
export default function App() {
  const { begin, leave, display, busy, driver, error } = useGame();
  const [day] = useState(dayKey);
  const [help, setHelp] = useState(() => !load<boolean>('seenHelp', false));
  const [dash, setDash] = useState(false);
  // Which panel the fine print was opened from, so closing it goes back there.
  const [about, setAbout] = useState<'help' | 'dash' | null>(null);
  const [rank, setRank] = useState<RankInfo | null>(null);
  const online = isOnline();

  useEffect(() => {
    let cancelled = false;
    void createDailyDriver(day).then((d) => {
      if (!cancelled) void begin(d);
    });
    return () => {
      cancelled = true;
      leave();
    };
  }, [begin, leave, day]);

  // When the last hand settles: save the result, fetch the rank, open the dashboard.
  const finished = display?.phase === 'finished' && !busy;
  useEffect(() => {
    if (!finished || !display || !driver || driver.humanSeat == null) return;
    const seat = driver.humanSeat;
    const me = display.seats[seat];
    const bots = display.seats.filter((s) => s.kind === 'bot');
    let cancelled = false;
    void (async () => {
      const info = (await (driver as Finishable).finish?.()) ?? null;
      if (cancelled) return;
      setRank(info);
      const mine = display.history.filter((r) => r.seat === seat);
      recordDaily({
        day,
        handsPlayed: mine.length,
        handsWon: mine.filter((r) => r.net > 0).length,
        bankroll: me.bankroll,
        profit: me.bankroll - display.config.startingBankroll,
        grid: shareGrid(display.history, seat),
        botsBeaten: bots.filter((b) => b.bankroll < me.bankroll).length,
        botsTotal: bots.length,
        ...(info ?? {}),
      });
      setTimeout(() => !cancelled && setDash(true), 900);
    })();
    return () => {
      cancelled = true;
    };
  }, [finished, display, driver, day]);

  if (error && !display) return <Splash text={`Couldn't open today's table. ${error}`} />;
  if (!display || !driver) return <Splash text="Shuffling today's cards…" />;

  return (
    <>
      <Game day={day} onHelp={() => setHelp(true)} onDashboard={() => setDash(true)} />
      <Help
        open={help}
        onClose={() => {
          setHelp(false);
          save('seenHelp', true);
        }}
        onAbout={() => {
          setHelp(false);
          setAbout('help');
        }}
      />
      <About
        open={about !== null}
        onClose={() => {
          if (about === 'dash') setDash(true);
          else setHelp(true);
          setAbout(null);
        }}
      />
      <Dashboard
        open={dash}
        onClose={() => setDash(false)}
        view={display}
        humanSeat={driver.humanSeat ?? 2}
        day={day}
        online={online}
        rank={rank}
        onAbout={() => {
          setDash(false);
          setAbout('dash');
        }}
      />
    </>
  );
}
