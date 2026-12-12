import type { ReactNode } from 'react';
import { Modal } from './Modal';

const REPO = 'https://github.com/MozartofCode/Blackjack';

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-brass-light underline underline-offset-2">
      {children}
    </a>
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
    <Modal open={open} onClose={onClose} title="About">
      <div className="flex flex-col gap-4">
        <Item title="Just a game">
          Chips are pretend. You can't buy them, cash them out or win anything. It's not gambling, and not betting or financial
          advice. Doing well here doesn't mean you'd win with real money.
        </Item>
        <Item title="For adults, 18+">
          If gambling is a problem for you or someone close, <Link href="https://www.gamblersanonymous.org/">free help is out there</Link>.
        </Item>
        <Item title="Privacy">
          No accounts, ads or trackers. Your browser keeps a random player ID and your stats. Our server saves your games under a
          scrambled version of that ID, and your score shows on the leaderboard with a made-up name. Our hosting providers may
          log IP addresses to keep the site running. Clearing this site's data in your browser gives you a fresh start.
        </Item>
        <Item title="A free hobby project">
          Made for fun by Bertan Berker, open source under the MIT license and provided as is.{' '}
          <Link href={`${REPO}/tree/main/Blackjack-V2`}>See the code</Link> or <Link href={`${REPO}/issues`}>report a problem</Link>. Not affiliated with any
          casino or other game. <Link href="/licenses.txt">Library and font credits</Link>.
        </Item>
      </div>
    </Modal>
  );
}
