import { type ReactNode, useState } from 'react';
import { Modal } from './Modal';
import { isOnline } from '../lib/backend';
import { deleteMyData } from '../lib/supabase';

const REPO = 'https://github.com/MozartofCode/Blackjack';

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-brass-light underline underline-offset-2">
      {children}
    </a>
  );
}

/** Two taps on purpose: deleting can't be undone. */
function DeleteData() {
  const [step, setStep] = useState<'idle' | 'confirm' | 'busy'>('idle');
  const [error, setError] = useState(false);

  async function erase() {
    setStep('busy');
    setError(false);
    try {
      await deleteMyData(isOnline());
      location.reload();
    } catch {
      setError(true);
      setStep('confirm');
    }
  }

  if (step === 'idle') {
    return (
      <button className="-my-1 self-start py-1 text-sm font-semibold text-lose underline underline-offset-2" onClick={() => setStep('confirm')}>
        Delete my data
      </button>
    );
  }
  return (
    <div className="rounded-xl bg-black/25 p-3 ring-1 ring-white/10">
      <p className="text-sm" role="status">
        {error ? "That didn't work. Check your connection and try again." : "Delete your games, scores and stats? This can't be undone."}
      </p>
      <div className="mt-2.5 flex gap-2">
        <button className="btn h-11 flex-1 rounded-xl bg-ruby text-sm text-white" disabled={step === 'busy'} onClick={erase}>
          {step === 'busy' ? 'Deleting…' : 'Delete'}
        </button>
        <button className="btn-ghost h-11 flex-1 text-sm" disabled={step === 'busy'} onClick={() => setStep('idle')}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function Item({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="font-bold">{title}</h3>
      <p className="mt-0.5 text-sm leading-relaxed text-ivory/70">{children}</p>
    </section>
  );
}

/**
 * The fine print, in plain words. Keep it true: if the app starts storing
 * something new or calling a new service, update "Privacy" here and in the README.
 */
export function About({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Terms & privacy">
      <div className="flex flex-col gap-4">
        <Item title="Just a game">
          Chips are pretend. You can't buy them, cash them out or win anything. It's not gambling, and not betting or financial
          advice. Doing well here doesn't mean you'd win with real money.
        </Item>
        <Item title="For adults, 18+">
          If gambling is a problem for you or someone close, <Link href="https://www.gamblersanonymous.org/">free help is out there</Link>.
        </Item>
        <Item title="Privacy">
          No accounts, ads or tracking cookies. We count visits with Vercel Web Analytics: page, referring site, rough location,
          and device and browser type. Your browser keeps a random player ID and your stats. Our server saves your games under a
          scrambled version of that ID, and your score shows on the leaderboard with a made-up name. Game details are cleared
          after 30 days; scores stay. Our hosting providers may log IP addresses to keep the site running.
        </Item>
        <DeleteData />
        <Item title="A free hobby project">
          Made for fun by Bertan Berker, open source under the MIT license. It's provided as is, with no guarantees: it can
          change, break, reset scores or go away at any time. If you don't agree with any of this, please don't play.{' '}
          <Link href={`${REPO}/tree/main/Blackjack-V2`}>See the code</Link> or <Link href={`${REPO}/issues`}>report a problem</Link>. Not affiliated with any
          casino or other game. <Link href="/licenses.txt">Library and font credits</Link>.
        </Item>
      </div>
    </Modal>
  );
}
