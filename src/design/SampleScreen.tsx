import { useState } from 'react';
import { ProductCard, Timer, Wallet } from '../components/ui';
import { Icon, Logo, type LogoId } from '../lib/assets';
import { useText } from '../lib/i18n';

/** ภาพนิ่งของรอบ 1 สำหรับตรวจหน้าตา ยังไม่มีกติกาเกม */
export function SampleScreen({ logo }: { logo: LogoId }) {
  const { t, shop, round1 } = useText();
  const items = ['h1', 'h2', 'h3'].map(shop);
  const tabs = round1.categories.slice(0, 3).map((c, i) => ({ label: c.tab, done: i === 1 }));
  const [open, setOpen] = useState(0);
  return (
    <div className="phone">
      <header className="phone-head">
        <Logo id={logo} kind="mark" className="phone-logo" />
        <Timer seconds={72} />
        <Wallet amount={1301} />
      </header>
      <div className="phone-tabs">
        {tabs.map((tab, i) => (
          <span key={tab.label} className={`phone-tab ${i === 0 ? 'is-now' : ''}`}>
            {tab.done && <Icon name="check" size={16} />}{tab.label}{tab.done && <span className="sr"> {t('done')}</span>}
          </span>
        ))}
      </div>
      <div className="phone-list">
        <h3>{round1.categories[0].title}</h3>
        {items.map((it, i) => (
          <ProductCard key={it.shop} item={it} state={open === i ? 'open' : 'idle'} onSelect={() => setOpen(open === i ? -1 : i)}
            used={i === 0 ? ['profile'] : []} findings={i === 0 ? [it.checks.profile] : []} />
        ))}
      </div>
    </div>
  );
}
