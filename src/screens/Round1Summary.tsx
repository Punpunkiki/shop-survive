import { useEffect, useState } from 'react';
import { Button, MuteButton, ScoreBar } from '../components/ui';
import { Icon } from '../lib/assets';
import { useText } from '../lib/i18n';
import { play } from '../lib/sound';
import { scoreRound1, type Round1State } from '../game/round1';

export function Round1Summary({ result, onReplay, onNext }: { result: Round1State; onReplay: () => void; onNext: () => void }) {
  const { t, round1: CONFIG } = useText();
  const score = scoreRound1(result);
  const [shown, setShown] = useState(0);
  useEffect(() => { play('finish'); const timer = setTimeout(() => setShown(score.total), 250); return () => clearTimeout(timer); }, [score.total]);
  const parts = [
    [t('partItems'), score.items, 60, t('partItemsWhy', { n: score.bought })],
    [t('partSafe'), score.safety, 30, result.incidents ? t('partSafeBad', { n: result.incidents }) : t('partSafeOk')],
    [t('partTools'), score.tools, 10, score.tools ? t('partToolsOk') : t('partToolsBad')],
  ] as const;
  return (
    <main className="screen summary">
      <header><h1>{score.met.length ? t('survived', { a: score.survived, b: score.met.length }) : t('noTraps')}</h1><MuteButton /></header>
      <ScoreBar score={shown} />
      <dl className="parts">{parts.map(([n, v, max, why]) => <div key={n}><dt>{n}<small>{why}</small></dt><dd>{v}<small>/{max}</small></dd></div>)}</dl>
      {score.met.length > 0 && (
        <ul className="traps">
          {score.met.map((id) => {
            const ok = result.traps[id] === 'survived';
            const trap = CONFIG.traps[id];
            return <li key={id} className={ok ? 'is-ok' : 'is-bad'}><Icon name={ok ? 'check' : 'cross'} /><div><strong>{trap.name} <span>{ok ? t('ok') : t('hit')}</span></strong><p>{ok ? trap.tip : trap.miss}</p></div></li>;
          })}
        </ul>
      )}
      <Button block onClick={onNext}>{t('toRound2')}</Button>
      <Button block kind="secondary" onClick={onReplay}>{t('replay1')}</Button>
    </main>
  );
}
