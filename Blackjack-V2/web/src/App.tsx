import { useEffect, useRef, useState } from 'react';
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

function Splash({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="felt grid h-full place-items-center p-6 text-center">
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="font-display text-3xl font-black">Blackjack Daily</div>
        <p className="text-sm text-ivory/60">{text}</p>
        {onRetry && (
          <button className="btn-brass mt-2 h-12 px-8 text-base" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Phones keep tabs open for days. Once the date changes, load the new table,
 * unless the player is in the middle of a game or looking at their result;
 * then just report that a new one is ready.
 */
function useNewTable(midGame: boolean, finished: boolean): boolean {
  const [opened] = useState(dayKey);
  const [ready, setReady] = useState(false);
  const state = useRef({ midGame, finished });
  state.current = { midGame, finished };

  useEffect(() => {
    const check = (cameBack: boolean) => {
      if (document.visibilityState !== 'visible' || dayKey() === opened) return;
      const { midGame, finished } = state.current;
      if (!midGame && (!finished || cameBack)) location.reload();
      else setReady(true);
    };
    const onReturn = () => check(true);
    const timer = setInterval(() => check(false), 15_000);
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('pageshow', onReturn);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('pageshow', onReturn);
    };
  }, [opened]);
  return ready;
}

/** One screen, one table a day — like Wordle. */
export default function App() {
  const { begin, leave, retry, display, busy, driver, error } = useGame();
  const [openedDay] = useState(dayKey);
  // The server decides which day it is; a phone's clock can be wrong.
  const day = (display && driver?.day) || openedDay;
  const [help, setHelp] = useState(() => !load<boolean>('seenHelp', false));
  const [dash, setDash] = useState(false);
  // Which panel the fine print was opened from, so closing it goes back there.
  const [about, setAbout] = useState<'help' | 'dash' | null>(null);
  const [rank, setRank] = useState<RankInfo | null>(null);
  const online = isOnline();

  useEffect(() => {
    let cancelled = false;
    void createDailyDriver(openedDay).then((d) => {
      if (!cancelled) void begin(d);
    });
    return () => {
      cancelled = true;
      leave();
    };
  }, [begin, leave, openedDay]);

  // Back online after a failed request: carry on without being asked.
  useEffect(() => {
    const onOnline = () => {
      if (useGame.getState().error) void retry();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [retry]);

  // When the last hand settles: save the result, fetch the rank, open the dashboard.
  const finished = display?.phase === 'finished' && !busy;
  const midGame = !!display && display.phase !== 'finished' && (display.history.length > 0 || display.phase !== 'betting');
  const newTable = useNewTable(midGame, display?.phase === 'finished');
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

  if (error && !display) return <Splash text={error} onRetry={retry} />;
  if (!display || !driver) return <Splash text="Shuffling today's cards…" />;

  return (
    <>
      {/* Phones on their side are too short for the table. */}
      <div className="fixed inset-0 z-[100] hidden place-items-center bg-ink text-center [@media(orientation:landscape)_and_(max-height:430px)_and_(pointer:coarse)]:grid">
        <p className="text-lg font-semibold">Turn your phone upright to play</p>
      </div>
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
        newTable={newTable}
        onAbout={() => {
          setDash(false);
          setAbout('dash');
        }}
      />
    </>
  );
}
