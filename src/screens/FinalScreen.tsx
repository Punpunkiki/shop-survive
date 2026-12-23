import { useEffect, useState } from 'react';
import { FakeShopCard } from '../components/FakeShopCard';
import { Coupon, ResultPanel } from '../components/ResultCards';
import { ShareButton } from '../components/ShareButton';
import { Button, MuteButton } from '../components/ui';
import { CHALLENGE, encodeChallenge, newSeed } from '../game/challenge';
import { playerType } from '../game/result';
import { scoreRound1, type Round1State } from '../game/round1';
import type { CardId, ProductId } from '../game/round2';
import { Icon, Logo } from '../lib/assets';
import { useText } from '../lib/i18n';
import { gameUrl } from '../lib/share';
import { play } from '../lib/sound';

/** result เป็น null เมื่อมาจากการแต่งร้านท้ากลับ ซึ่งไม่ได้เล่นรอบ 1 */
export function FinalScreen({ result, cards, product, onBuild, onRestart }: { result: Round1State | null; cards: CardId[]; product: ProductId; onBuild: () => void; onRestart: () => void }) {
  const { t, result: R } = useText();
  const [seed] = useState(newSeed);
  useEffect(() => play('finish'), []);

  let summary = null;
  if (result) {
    const s = scoreRound1(result);
    const type = playerType(result);
    const traps = s.met.length ? t('survived', { a: s.survived, b: s.met.length }) : t('noTraps');
    summary = (
      <>
        <ResultPanel type={type} traps={traps} score={s.total} />
        <ShareButton kind="secondary" label={t('shareResult')} url={gameUrl()} text={t('shareResultText', { type: R.types[type].name, traps, n: s.total, title: t('title') })} />
        <Coupon score={s.total} />
      </>
    );
  }
  const dareVars = { n: CHALLENGE.seconds };
  return (
    <main className="screen summary final">
      <header><Logo className="final-logo" /><MuteButton /></header>
      {summary}
      <section className="dare">
        <h2><Icon name="sword" size={26} />{t('dareTitle')}</h2>
        <p>{cards.length ? t('dareLine', dareVars) : t('dareEmpty')}</p>
        <FakeShopCard product={product} cards={cards} />
        {cards.length > 0
          ? <><ShareButton label={t('dareSend')} text={t('dareText', dareVars)} url={gameUrl(encodeChallenge({ cards, product, seed }))} /><Button block kind="secondary" onClick={onBuild}>{t('again')}</Button></>
          : <Button block onClick={onBuild}>{t('again')}</Button>}
      </section>
      <section className="friends">
        <h2>{t('friends')}</h2>
        <p>{t('friendsLine', { n: R.coupon.perFriend, m: R.coupon.maxFriends })}</p>
        <ul>{Array.from({ length: R.coupon.maxFriends }, (_, i) => <li key={i}><b>+{R.coupon.perFriend}%</b>{t('friendSlot', { n: i + 1 })}</li>)}</ul>
        <p className="hint">{t('friendsDemo')}</p>
      </section>
      <Button block kind="secondary" onClick={onRestart}>{t('playAgain')}</Button>
    </main>
  );
}
