import { Icon } from '../lib/assets';
import { useText } from '../lib/i18n';
import type { CardId } from '../game/round2';
import { couponPercent, isUpgraded, type PlayerType } from '../game/result';

export function ResultPanel({ type, traps, score }: { type: PlayerType; traps: string; score: number }) {
  const { t, result } = useText();
  const p = result.types[type];
  return (
    <section className="rpanel">
      <span className="rpanel-icon"><Icon name={p.icon} size={56} /></span>
      <p>{t('youAre')}</p>
      <h1>{p.name}</h1>
      <p className="rpanel-traps">{traps}</p>
      <p>{p.line}</p>
      <p className="rpanel-score">{t('points100', { n: score })}</p>
    </section>
  );
}

const BARS = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 2, 4, 1, 2, 1, 3, 1, 2, 1, 1, 4, 2, 1, 3];
export function Coupon({ score }: { score: number }) {
  const { t, result } = useText();
  const up = isUpgraded(score);
  return (
    <section className={`coupon ${up ? 'is-up' : ''}`}>
      <div className="coupon-main">
        <h2><Icon name="coupon" size={22} />{t('couponTitle')}</h2>
        <p className="coupon-off">{t('couponOff', { n: couponPercent(score) })}</p>
        {up ? <p className="coupon-up"><Icon name="check" size={18} />{t('couponUp')}</p>
          : <p className="coupon-note">{t('couponNext', { n: result.upgradeAt, p: result.coupon.upgraded })}</p>}
      </div>
      <div className="coupon-stub" aria-hidden="true">{BARS.map((h, i) => <i key={i} style={{ height: h * 2 }} />)}</div>
      <p className="coupon-demo">{t('couponDemo')}</p>
    </section>
  );
}

export function Spots({ cards, title }: { cards: CardId[]; title: string }) {
  const { card } = useText();
  return (
    <section className="spots"><h2>{title}</h2>
      <ul>{cards.map((id) => { const c = card(id); return <li key={id}><Icon name={c.icon} size={24} /><div><strong>{c.name}</strong><p>{c.spot}</p></div></li>; })}</ul>
    </section>
  );
}
