import { Button, MuteButton, TOOLS } from '../components/ui';
import { LangSwitch } from '../components/LangSwitch';
import { BUDGET } from '../game/round2';
import { Icon } from '../lib/assets';
import { useText } from '../lib/i18n';

/** คู่มือการเล่น 1 หน้า แสดงก่อนเข้ารอบ 1 ตัวเลขทั้งหมดดึงจากไฟล์เนื้อหา */
export function Guide({ onStart, onBack }: { onStart: () => void; onBack: () => void }) {
  const { t, round1, round2, result } = useText();
  return (
    <main className="screen guide">
      <div className="guide-bar"><button type="button" className="mute" aria-label={t('back')} onClick={onBack}><Icon name="back" size={24} /></button><LangSwitch /><MuteButton /></div>
      <h1>{t('guide')}</h1>
      <ol>
        <li>
          <h2>{t('guide1')}<span><Icon name="clock" size={18} />{t('seconds', { n: round1.seconds })}</span></h2>
          <p>{t('guide1Goal', { n: round1.money.toLocaleString('en-US') })}</p>
          <ul className="guide-tools">{TOOLS.map((tool) => <li key={tool.id}><Icon name={tool.icon} size={26} />{t(tool.label)}</li>)}</ul>
          <p>{t('guide1Check', { n: round1.checkCost })}</p>
          <p>{t('guide1Pause')}</p>
        </li>
        <li>
          <h2>{t('guide2')}<span><Icon name="clock" size={18} />{t('seconds', { n: round2.seconds })}</span></h2>
          <p>{t('guide2Line', { n: BUDGET })}</p>
        </li>
      </ol>
      <section>
        <h2>{t('guideScore')}</h2>
        <dl>
          <div><dt>{t('partItems')}</dt><dd>60</dd></div>
          <div><dt>{t('partSafe')}</dt><dd>30</dd></div>
          <div><dt>{t('partTools')}</dt><dd>10</dd></div>
        </dl>
        <p className="guide-coupon"><Icon name="coupon" size={20} />{t('couponNext', { n: result.upgradeAt, p: result.coupon.upgraded })}</p>
      </section>
      <div className="guide-go"><Button block onClick={onStart}>{t('start')}</Button></div>
    </main>
  );
}
