import { useEffect, useRef, useState } from 'react';
import { Button, MuteButton } from '../components/ui';
import { Spots } from '../components/ResultCards';
import { FakeShopCard } from '../components/FakeShopCard';
import { CustomerImage, Icon } from '../lib/assets';
import { burstAt } from '../lib/fx';
import { useText } from '../lib/i18n';
import { play } from '../lib/sound';
import { judge, type CardId, type Stage } from '../game/round2';

const LOOK_MS = 1300;
const NEXT_MS = 1100;

/** ลูกค้าเข้าร้านทีละคน จบแล้วเฉลยในหน้าเดียวกัน */
export function Round2Result({ stage, cards, nextLabel, onNext, onRetry }: { stage: Stage; cards: CardId[]; nextLabel: string; onNext: () => void; onRetry: () => void }) {
  const text = useText();
  const { t } = text;
  const item = text.goods(stage.product);
  const [verdicts] = useState(() => judge(cards, stage.customers));
  // เลขคู่ = คนที่ step/2 กำลังดูร้าน, เลขคี่ = คนนั้นตัดสินใจแล้ว
  const [step, setStep] = useState(0);
  const end = verdicts.length * 2;
  const done = step >= end;
  const list = useRef<HTMLUListElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const fooled = verdicts.filter((v) => v.fell).length;

  useEffect(() => {
    if (done) { play('finish'); title.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); return; }
    if (step % 2 === 1) {
      const i = (step - 1) / 2;
      play(verdicts[i].fell ? 'buy' : 'safe');
      if (verdicts[i].fell) burstAt(list.current?.children[i].querySelector('img') ?? null, { color: '#ff4d5e', count: 14, spread: 70 });
    }
    const timer = setTimeout(() => setStep(step + 1), step % 2 ? NEXT_MS : LOOK_MS);
    return () => clearTimeout(timer);
  }, [step, done, verdicts]);

  return (
    <main className="screen summary r2">
      <header><h1 ref={title} tabIndex={-1}>{done ? text.round2.titles[fooled] : t('coming')}</h1><MuteButton /></header>
      <FakeShopCard product={stage.product} cards={cards} />
      <ul className="customers" ref={list} aria-live="polite">
        {verdicts.map(({ customer, fell, hook }, i) => {
          const c = text.customer(customer.id);
          const looking = step === i * 2;
          const decided = step > i * 2;
          return (
            <li key={c.id} className={`customer ${decided ? (fell ? 'is-fell' : 'is-escaped') : looking ? 'is-looking' : 'is-waiting'}`}>
              <CustomerImage id={c.id} />
              <div>
                <p className="customer-head"><strong>{c.name}{text.lang === 'en' ? ', ' : ' '}{c.type}</strong>
                  {decided && <span className="customer-tag"><Icon name={fell ? 'cross' : 'shield'} size={16} />{fell ? t('fell') : t('escaped')}</span>}</p>
                {decided ? <p className="customer-say">{text.lang === 'ja' ? '「' : '“'}{fell ? c.fell[hook!]!.replace('{was}', String(item.price)).replace('{now}', String(item.shockPrice)) : c.escaped}{text.lang === 'ja' ? '」' : '”'}</p> : <p className="hint">{looking ? t('looking') : t('waiting')}</p>}
                {done && fell && <p className="customer-spot"><strong>{t('because', { card: text.card(hook!).name })}</strong></p>}
              </div>
            </li>
          );
        })}
      </ul>
      {done && (
        <>
          {cards.length > 0 && <Spots cards={cards} title={t('spots')} />}
          <Button block onClick={onNext}>{nextLabel}</Button>
          <Button block kind="secondary" onClick={onRetry}>{t('again')}</Button>
          {fooled < 3 && <p className="hint">{t('combo')}</p>}
        </>
      )}
    </main>
  );
}
