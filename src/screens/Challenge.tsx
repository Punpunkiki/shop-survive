import { useEffect, useReducer, useRef, useState } from 'react';
import { LangSwitch } from '../components/LangSwitch';
import { Spots } from '../components/ResultCards';
import { ShareButton } from '../components/ShareButton';
import { Button, MuteButton, ProductCard, Timer, type Product } from '../components/ui';
import { CHALLENGE, challengeReducer, fakeCheck, initChallenge, stallsFor, type Challenge, type ChallengeState, type Stall } from '../game/challenge';
import type { ToolId } from '../game/round1';
import { Logo } from '../lib/assets';
import { burstAt, scamHit } from '../lib/fx';
import { useText, type Text } from '../lib/i18n';
import { gameUrl } from '../lib/share';
import { play } from '../lib/sound';

export function ChallengeIntro({ onStart }: { onStart: () => void }) {
  const { t } = useText();
  return (
    <main className="screen start">
      <div className="start-bar"><LangSwitch /><MuteButton /></div>
      <Logo className="start-logo" />
      <div className="start-hero"><h1 className="dare-title">{t('cTitle')}</h1><p className="start-line">{t('cLine', { n: CHALLENGE.seconds })}</p></div>
      <div className="start-go"><Button block icon="sword" onClick={onStart}>{t('cStart')}</Button><p>{t('fiction')}</p></div>
    </main>
  );
}

function stallView(text: Text, stall: Stall, { cards, product }: Challenge): { item: Product; check: (tool: ToolId) => { tone: string; text: string } } {
  const c = text.challenge;
  const goods = text.goods(product);
  const base = { product, name: goods.item, shop: c.names[stall.name] };
  if (stall.real) {
    const r = c.real.find((x) => x.id === stall.real)!;
    return { item: { ...base, price: Math.round((goods.price * r.rate) / 10) * 10, was: r.sale ? goods.price : undefined, rating: r.rating, sold: r.sold, badge: r.badge, rush: r.rush }, check: (tool) => r.checks[tool] };
  }
  const f = c.fake;
  const has = (id: Challenge['cards'][number]) => cards.includes(id);
  return {
    item: {
      ...base, price: has('price') ? goods.shockPrice : goods.price, was: has('price') ? goods.price : undefined,
      rating: has('reviews') ? f.farmRating : f.rating, sold: has('reviews') ? f.farmSold : f.sold, badge: has('badge'), rush: has('countdown') ? f.rush : undefined,
    },
    check: (tool) => f.checks[fakeCheck(cards, tool)],
  };
}

export function ChallengePlay({ challenge, onDone }: { challenge: Challenge; onDone: (s: ChallengeState) => void }) {
  const text = useText();
  const { t } = text;
  const [s, dispatch] = useReducer(challengeReducer, null, initChallenge);
  const [stalls] = useState(() => stallsFor(challenge));
  const list = useRef<HTMLDivElement>(null);
  const over = s.outcome !== null;
  const bought = Object.values(s.status).filter((x) => x === 'bought').length;

  useEffect(() => {
    if (over) return;
    const timer = setInterval(() => { if (!document.hidden) dispatch({ type: 'tick' }); }, 1000);
    return () => clearInterval(timer);
  }, [over]);
  useEffect(() => { if (s.time > 0 && s.time <= 10 && !over) play('tick'); }, [s.time, over]);
  useEffect(() => { if (bought) { play('buy'); [...(list.current?.querySelectorAll('.stamp') ?? [])].forEach((el) => burstAt(el, { count: 14, spread: 80 })); } }, [bought]);
  useEffect(() => {
    if (!s.outcome) return;
    if (s.outcome === 'lost') { play('scam'); scamHit(); }
    const timer = setTimeout(() => onDone(s), s.outcome === 'timeout' ? 500 : 1700);
    return () => clearTimeout(timer);
  }, [s, onDone]);

  const checkCount = Object.values(s.checks).reduce((n, c) => n + c.length, 0);
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (s.open !== null) list.current?.querySelector('.is-open')?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [s.open, checkCount]);

  return (
    <main className="screen game">
      <header className="game-top game-head"><Logo kind="mark" className="game-logo" />
        <span className="with-float"><Timer seconds={s.time} />{checkCount > 0 && <span key={checkCount} className="float" aria-hidden="true">−{t('seconds', { n: CHALLENGE.checkCost })}</span>}</span><MuteButton /></header>
      <div className="game-list" ref={list}>
        <div><h1>{t('cHead')}</h1><p className="hint" aria-live="polite">{t('cProgress', { n: bought })}</p><p className="hint">{t('checkHint', { n: CHALLENGE.checkCost })}</p></div>
        {stalls.map((stall, i) => {
          const view = stallView(text, stall, challenge);
          const used = s.checks[i] ?? [];
          return (
            <ProductCard key={i} item={view.item} state={s.status[i] ?? (s.open === i ? 'open' : 'idle')} used={used}
              findings={used.map((u) => ({ ...view.check(u), icon: u === 'profile' ? 'store' : u }))}
              onSelect={() => dispatch({ type: 'open', i })}
              onTool={(id) => { play('scan'); dispatch({ type: 'check', i, tool: id as ToolId }); }}
              onBuy={() => dispatch({ type: 'buy', i, real: stall.real !== null })} />
          );
        })}
      </div>
    </main>
  );
}

export function ChallengeResult({ challenge, state, onBack, onFull }: { challenge: Challenge; state: ChallengeState; onBack: () => void; onFull: () => void }) {
  const { t, challenge: c } = useText();
  useEffect(() => { if (state.outcome === 'won') play('finish'); }, [state.outcome]);
  const n = CHALLENGE.seconds - state.time;
  const shop = c.names[stallsFor(challenge).find((s) => !s.real)!.name];
  const won = state.outcome === 'won';
  const message = won ? t('cShareWon', { n }) : state.outcome === 'lost' ? t('cShareLost') : t('cShareTimeout');
  return (
    <main className="screen summary">
      <header><h1>{won ? t('cWon') : state.outcome === 'lost' ? t('cLost') : t('cTimeout')}</h1><MuteButton /></header>
      <div>{won && <p>{t('cWonLine', { n })}</p>}<p>{t('cLostLine', { shop })}</p></div>
      <Spots cards={challenge.cards} title={t('cUsed')} />
      <ShareButton label={t('cShare')} text={message} url={gameUrl()} />
      <Button block kind="secondary" icon="sword" onClick={onBack}>{t('cBack')}</Button>
      <Button block kind="secondary" onClick={onFull}>{t('cFull')}</Button>
    </main>
  );
}
