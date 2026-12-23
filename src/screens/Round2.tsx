import { useEffect, useRef, useState } from 'react';
import { Button, MuteButton, ScamCard, Timer } from '../components/ui';
import { FakeShopCard } from '../components/FakeShopCard';
import { CustomerImage, Logo } from '../lib/assets';
import { useText } from '../lib/i18n';
import { play } from '../lib/sound';
import { BUDGET, pointsLeft, ROUND2, toggleCard, type CardId, type Stage } from '../game/round2';

/** ลูกค้าที่จะมาวันนี้ ให้เดาทางได้ก่อนเลือกการ์ด */
function Today({ customers, compact }: { customers: string[]; compact?: boolean }) {
  const { t, customer } = useText();
  return (
    <section className={`today ${compact ? 'is-compact' : ''}`} aria-label={t('today')}>
      {!compact && <h2>{t('today')}</h2>}
      <ul>{customers.map((id) => { const c = customer(id); return <li key={id}><CustomerImage id={id} /><span>{!compact && <strong>{c.name}</strong>}{c.type}</span></li>; })}</ul>
    </section>
  );
}

export function Round2Intro({ stage, onStart }: { stage: Stage; onStart: () => void }) {
  const { t } = useText();
  return (
    <main className="screen start">
      <div className="start-mute"><MuteButton /></div>
      <div className="start-hero">
        <h1 className="swap-title">{t('swap')}</h1>
        <p className="start-line">{t('swapLine')}</p>
      </div>
      <FakeShopCard product={stage.product} cards={[]} />
      <Today customers={stage.customers} />
      <p className="start-line">{t('swapHow', { n: BUDGET })}</p>
      <div className="start-go"><Button block onClick={onStart}>{t('build')}</Button><p>{t('law')}</p></div>
    </main>
  );
}

export function Round2({ stage, onOpen }: { stage: Stage; onOpen: (cards: CardId[]) => void }) {
  const { t, cards } = useText();
  const [picked, setPicked] = useState<CardId[]>([]);
  const [time, setTime] = useState(ROUND2.seconds);
  const left = pointsLeft(picked);
  const latest = useRef({ picked, onOpen });
  latest.current = { picked, onOpen };

  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) setTime((n) => Math.max(0, n - 1)); }, 1000);
    return () => clearInterval(timer);
  }, []);
  // หมดเวลาแล้วเปิดร้านด้วยการ์ดเท่าที่ใส่ไว้
  useEffect(() => {
    if (time === 0) latest.current.onOpen(latest.current.picked);
    else if (time <= 10) play('tick');
  }, [time]);

  return (
    <main className="screen game round2">
      <header className="game-top game-head"><Logo kind="mark" className="game-logo" /><Timer seconds={time} /><MuteButton /></header>
      <h1 className="sr">{t('build')}</h1>
      <FakeShopCard product={stage.product} cards={picked} />
      <Today customers={stage.customers} compact />
      <p className="points" aria-live="polite"><span>{t('pointsLeft', { n: left, m: BUDGET })}</span>
        <span className="pips" aria-hidden="true">{Array.from({ length: BUDGET }, (_, i) => <span key={i} className={`pip ${i < left ? '' : 'is-spent'}`} />)}</span></p>
      <div className="deck">
        {cards.map((c) => {
          const on = picked.includes(c.id);
          return <ScamCard key={c.id} card={c} on={on} disabled={!on && c.cost > left} onToggle={() => { if (!on) play('scan'); setPicked(toggleCard(picked, c.id)); }} />;
        })}
      </div>
      <div className="game-foot"><Button block disabled={!picked.length} onClick={() => onOpen(picked)}>{picked.length ? t('open') : t('pickFirst')}</Button></div>
    </main>
  );
}
