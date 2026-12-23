import { Button, MuteButton } from '../components/ui';
import { LangSwitch } from '../components/LangSwitch';
import { Logo, ProductImage } from '../lib/assets';
import { useText } from '../lib/i18n';

export function StartScreen({ onStart, badLink }: { onStart: () => void; badLink?: boolean }) {
  const { t, round1 } = useText();
  return (
    <main className="screen start">
      <div className="start-bar"><LangSwitch /><MuteButton /></div>
      <div className="start-hero">
        <h1><Logo className="start-logo" /></h1>
        <p className="start-line">{badLink ? t('cBad') : t('startLine')}</p>
      </div>
      <div className="start-list">
        <p>{t('goal', { n: round1.seconds })}</p>
        <ul>{round1.categories.map((c) => <li key={c.id}><ProductImage id={c.id} />{c.tab}</li>)}<li className="start-draw"><b aria-hidden="true">?</b>{t('draw')}</li></ul>
        <p className="start-money">{t('gameMoney', { n: round1.money.toLocaleString('en-US') })}</p>
      </div>
      <div className="start-go">
        <Button block onClick={onStart}>{t('play')}</Button>
        <p>{t('fiction')}</p>
      </div>
    </main>
  );
}
