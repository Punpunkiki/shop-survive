import { useEffect, useReducer, useRef, useState } from 'react';
import { MuteButton, ProductCard, Timer, Wallet, type ProductState } from '../components/ui';
import { Icon, Logo } from '../lib/assets';
import { useText } from '../lib/i18n';
import { burstAt, scamHit } from '../lib/fx';
import { play } from '../lib/sound';
import { boughtIn, CONFIG, initRound1, nextStep, round1Reducer, type Round1State, type ToolId } from '../game/round1';
import { Round1Modal } from './Round1Modal';

export function Round1({ onDone }: { onDone: (s: Round1State) => void }) {
  const [s, dispatch] = useReducer(round1Reducer, null, () => initRound1());
  const text = useText();
  const { t } = text;
  const step = nextStep(s);
  const paused = s.modal !== null || step !== null || s.done;
  const list = useRef<HTMLDivElement>(null);

  // นาฬิกาเซล หยุดเองเมื่อมีป๊อปอัปหรือสลับไปแอปอื่น
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => { if (!document.hidden) dispatch({ type: 'tick' }); }, 1000);
    return () => clearInterval(t);
  }, [paused]);

  // เหตุการณ์ที่เกิดต่อเอง รอให้เห็นตราประทับก่อนถ้าเพิ่งซื้อ
  useEffect(() => {
    if (!step) return;
    const t = setTimeout(() => dispatch({ type: 'step' }), s.justBought ? 1200 : 350);
    return () => clearTimeout(t);
  }, [step, s.justBought]);

  useEffect(() => { if (s.done) onDone(s); }, [s, onDone]);
  useEffect(() => { if (s.time > 0 && s.time <= 10 && !paused) play('tick'); }, [s.time, paused]);

  const boughtTotal = Object.values(s.status).filter((x) => x === 'bought').length;
  const prevBought = useRef(0);
  useEffect(() => {
    if (boughtTotal > prevBought.current) { play('buy'); burstAt(list.current?.querySelector('.stamp') ?? null, { count: 18, spread: 90 }); }
    prevBought.current = boughtTotal;
  }, [boughtTotal]);

  const modalKind = s.modal?.kind;
  useEffect(() => {
    if (modalKind === 'scammed') { play('scam'); scamHit(); }
    else if (modalKind === 'event' || modalKind === 'offer') play('message');
    else if (modalKind === 'safe') play('safe');
  }, [modalKind]);

  const checkCount = Object.values(s.checks).reduce((n, c) => n + c.length, 0);
  // การ์ดที่กางอยู่ต้องเห็นปุ่มจ่ายครบ แม้จอเตี้ย
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (s.open) list.current?.querySelector('.is-open')?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [s.open, checkCount]);
  const cat = text.round1.categories.find((c) => c.id === s.cat)!;
  const shops = s.order.map(text.shop).filter((x) => x.product === s.cat);

  return (
    <main className="screen game">
      <header className="game-top">
        <div className="game-head">
          <Logo kind="mark" className="game-logo" />
          <span className="with-float"><Timer seconds={s.time} />{checkCount > 0 && <span key={checkCount} className="float" aria-hidden="true">−{t('seconds', { n: CONFIG.checkCost })}</span>}</span>
          <MoneyCounter amount={s.money} />
          <MuteButton />
        </div>
        <div className="game-tabs" role="group" aria-label={t('toBuy')}>
          {s.cats.map((id) => text.round1.categories.find((c) => c.id === id)!).map((c) => {
            const done = !!boughtIn(s, c.id);
            const now = c.id === s.cat;
            return (
              <button key={c.id} type="button" className={`game-tab ${now ? 'is-now' : ''} ${done ? 'is-done' : ''}`} aria-pressed={now} disabled={done} onClick={() => dispatch({ type: 'tab', cat: c.id })}>
                {done && <Icon name="check" size={17} />}{c.tab}{done && <span className="sr"> {t('done')}</span>}
              </button>
            );
          })}
        </div>
      </header>
      <div className="game-list" key={s.cat} ref={list}>
        <div><h1>{cat.title}</h1><p className="hint">{t('checkHint', { n: CONFIG.checkCost })}</p></div>
        {shops.map((shop) => {
          const used = s.checks[shop.id] ?? [];
          const state: ProductState = s.status[shop.id] ?? (s.open === shop.id ? 'open' : 'idle');
          return (
            <ProductCard key={shop.id} item={shop} state={state} used={used} affordable={shop.price <= s.money}
              findings={used.map((u) => ({ ...shop.checks[u], icon: u === 'profile' ? 'store' : u }))}
              onSelect={() => dispatch({ type: 'open', shop: shop.id })}
              onTool={(id) => { play('scan'); dispatch({ type: 'check', shop: shop.id, tool: id as ToolId }); }}
              onBuy={() => dispatch({ type: 'buy', shop: shop.id })} />
          );
        })}
      </div>
      {s.modal && <Round1Modal key={s.modal.kind + ('trap' in s.modal ? s.modal.trap : '')} modal={s.modal} dispatch={dispatch} />}
    </main>
  );
}

/** ตัวเลขเงินวิ่งลง ให้เห็นว่าเงินหายไปจริง */
function MoneyCounter({ amount }: { amount: number }) {
  const [shown, setShown] = useState(amount);
  const from = useRef(amount);
  const [diff, setDiff] = useState(0);
  useEffect(() => {
    const start = from.current;
    if (start === amount) return;
    from.current = amount;
    setDiff(amount - start);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(amount); return; }
    const t0 = performance.now();
    const t = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / 600);
      setShown(Math.round(start + (amount - start) * p));
      if (p === 1) clearInterval(t);
    }, 40);
    return () => { clearInterval(t); setShown(amount); };
  }, [amount]);
  return <span className="with-float"><Wallet amount={shown} />{diff !== 0 && <span key={amount} className="float" aria-hidden="true">−฿{Math.abs(diff)}</span>}</span>;
}
