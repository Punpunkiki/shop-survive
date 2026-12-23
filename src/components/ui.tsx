import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { useSyncExternalStore } from 'react';
import { isMuted, onMuteChange, setMuted } from '../lib/sound';
import { useText, type TextKey } from '../lib/i18n';
import { Icon, ProductImage } from '../lib/assets';

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' | 'choice'; icon?: string; block?: boolean };
export function Button({ kind = 'primary', icon, block, className = '', children, ...rest }: BtnProps) {
  return (
    <button type="button" className={`btn btn-${kind} ${block ? 'btn-block' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}{children}
    </button>
  );
}

export interface Product { product: string; name: string; shop: string; price: number; was?: number; rating: number; sold: string; badge?: boolean; rush?: string }
export interface Finding { tone: string; text: string; icon?: string }
export type ProductState = 'idle' | 'open' | 'bought' | 'gone' | 'left';

export const TOOLS: { id: string; icon: string; label: TextKey }[] = [
  { id: 'profile', icon: 'store', label: 'toolProfile' },
  { id: 'review', icon: 'review', label: 'toolReview' },
  { id: 'chat', icon: 'chat', label: 'toolChat' },
  { id: 'link', icon: 'link', label: 'toolLink' },
];

export function ProductCard({ item, state = 'idle', findings = [], used = [], affordable = true, onSelect, onTool, onBuy }: {
  item: Product; state?: ProductState; findings?: Finding[]; used?: string[]; affordable?: boolean;
  onSelect?: () => void; onTool?: (id: string) => void; onBuy?: () => void;
}) {
  const { t } = useText();
  const closed = state === 'bought' || state === 'gone' || state === 'left';
  return (
    <article className={`pcard is-${state}`}>
      <button type="button" className="pcard-main" onClick={onSelect} disabled={closed} aria-expanded={closed ? undefined : state === 'open'}>
        <ProductImage id={item.product} />
        <span>
          <span className="pcard-name">{item.name}</span>
          <span className="pcard-shop">{item.shop}{item.badge && <span className="fshop-badge"><Icon name="badge" size={14} />{t('fakeBadge')}</span>}</span>
          <span className="pcard-shop">{t('stars', { rating: item.rating.toFixed(1), sold: item.sold })}</span>
          <span className="pcard-price"><span className="tag">฿{item.price}</span>{item.was && <s><span className="sr">{t('wasPrice')} </span>฿{item.was}</s>}</span>
        </span>
      </button>
      {item.rush && !closed && <p className="fshop-rush"><Icon name="countdown" size={16} />{item.rush}</p>}
      {state === 'bought' && <span className="stamp" aria-hidden="true">{t('stamp')}</span>}
      {state === 'left' && <p className="pcard-status pcard-extra-line"><Icon name="shield" size={18} />{t('left')}</p>}
      {state === 'bought' && <p className="pcard-status pcard-extra-line"><Icon name="check" size={18} />{t('bought')}</p>}
      {state === 'gone' && <p className="pcard-status pcard-extra-line"><Icon name="cross" size={18} />{t('gone')}</p>}
      {state === 'open' && (
        <div className="pcard-extra">
          {findings.length > 0 && <ul className="finds">{findings.map((f) => <li key={f.text}><Find {...f} /></li>)}</ul>}
          <div className="tools">
            {TOOLS.map((tool) => {
              const done = used.includes(tool.id);
              return (
                <button key={tool.id} type="button" className={`tool ${done ? 'is-used' : ''}`} data-quiet disabled={done} onClick={() => onTool?.(tool.id)}>
                  <Icon name={done ? 'check' : tool.icon} />{t(tool.label)}{done && <span className="sr"> {t('checked')}</span>}
                </button>
              );
            })}
          </div>
          <Button block onClick={onBuy} disabled={!affordable}>{affordable ? t('pay', { n: item.price }) : t('noMoney')}</Button>
        </div>
      )}
    </article>
  );
}

export function Find({ tone, text, icon }: Finding) {
  return <span className={`find find-${tone}`}><Icon name={tone === 'danger' ? 'warn' : tone === 'safe' ? 'check' : icon ?? 'chat'} size={15} />{text}</span>;
}

export interface Scam { id: string; icon: string; cost: number; name: string; desc: string }
export function ScamCard({ card, on = false, disabled = false, onToggle }: { card: Scam; on?: boolean; disabled?: boolean; onToggle?: () => void }) {
  const { t } = useText();
  return (
    <button type="button" className={`scard ${on ? 'is-on' : ''}`} aria-pressed={on} disabled={disabled} onClick={onToggle}>
      <span className="scard-art"><Icon name={card.icon} size={30} /></span>
      <span><span className="scard-name">{card.name}</span><span className="scard-desc">{card.desc}</span></span>
      <span className="scard-side">
        <span className="pips" aria-hidden="true">{Array.from({ length: card.cost }, (_, i) => <span key={i} className="pip" />)}</span>
        <span>{on ? t('equipped') : disabled ? t('noPoints') : t('points', { n: card.cost })}</span>
      </span>
    </button>
  );
}

const WIDTHS = [4, 2, 7, 3, 2, 5, 2, 8, 3, 4, 2, 6];
const BARS = 50;
export function ScoreBar({ score }: { score: number }) {
  const { t } = useText();
  const label = t('score');
  return (
    <div>
      <div className="score-top"><span>{label}</span><span className="score-num">{score}<small> / 100</small></span></div>
      <div className="barcode" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
        {Array.from({ length: BARS }, (_, i) => (
          <i key={i} className={i < (score / 100) * BARS ? 'on' : ''} style={{ '--w': WIDTHS[i % WIDTHS.length], '--n': i } as CSSProperties} />
        ))}
      </div>
      <div className="score-goal"><span>{score >= 80 ? t('upgradeGot') : t('upgradeAt')}</span></div>
    </div>
  );
}

export function Timer({ seconds }: { seconds: number }) {
  const { t } = useText();
  const low = seconds <= 10;
  const two = (n: number) => String(n).padStart(2, '0');
  return (
    <span className={`timer ${low ? 'is-low' : ''}`}>
      <Icon name={low ? 'warn' : 'clock'} size={20} /><b>{two(Math.floor(seconds / 60))}</b>:<b>{two(seconds % 60)}</b>
      {low && <span className="timer-note">{t('low')}</span>}
    </span>
  );
}

export const Wallet = ({ amount }: { amount: number }) => {
  const { t } = useText();
  return <span className="wallet"><Icon name="wallet" size={20} /><span className="sr">{t('moneyLeft')} </span>฿{amount.toLocaleString('en-US')}</span>;
};

export function Popup({ tone = 'plain', children }: { tone?: 'plain' | 'danger' | 'safe'; children: ReactNode }) {
  return <div className={`popup is-${tone}`}>{children}</div>;
}
export const PopupFrom = ({ icon, name, via }: { icon: string; name: string; via: string }) => (
  <div className="popup-from"><span className="popup-ava"><Icon name={icon} /></span><span><strong>{name}</strong>{via}</span></div>
);
export const Glitch = ({ text, live }: { text: string; live?: boolean }) => (
  <h3 className={`glitch ${live ? 'is-live' : ''}`} data-text={text}>{text}</h3>
);

export function MuteButton() {
  const { t } = useText();
  const muted = useSyncExternalStore(onMuteChange, isMuted);
  return (
    <button type="button" className="mute" aria-pressed={muted} aria-label={t('mute')} onClick={() => setMuted(!muted)}>
      <Icon name={muted ? 'soundoff' : 'soundon'} size={24} />
    </button>
  );
}
