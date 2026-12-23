import { useCallback, useEffect, useState } from 'react';
import { ChallengeIntro, ChallengePlay, ChallengeResult } from './screens/Challenge';
import { FinalScreen } from './screens/FinalScreen';
import { Guide } from './screens/Guide';
import { StartScreen } from './screens/StartScreen';
import { Round1 } from './screens/Round1';
import { Round1Summary } from './screens/Round1Summary';
import { Round2, Round2Intro } from './screens/Round2';
import { Round2Result } from './screens/Round2Result';
import { challengeFromHash, type Challenge, type ChallengeState } from './game/challenge';
import { useText } from './lib/i18n';
import type { Round1State } from './game/round1';
import { drawStage, type CardId, type Stage } from './game/round2';

type Screen =
  | { name: 'start'; badLink?: boolean } | { name: 'guide' } | { name: 'round1' } | { name: 'summary1'; result: Round1State }
  | { name: 'intro2' } | { name: 'round2' } | { name: 'result2'; cards: CardId[] } | { name: 'final'; cards: CardId[] }
  | { name: 'dare'; challenge: Challenge } | { name: 'darePlay'; challenge: Challenge } | { name: 'dareResult'; challenge: Challenge; state: ChallengeState };

function fromLink(): Screen {
  if (!location.hash.startsWith('#c=')) return { name: 'start' };
  const challenge = challengeFromHash(location.hash);
  return challenge ? { name: 'dare', challenge } : { name: 'start', badLink: true };
}
const clearLink = () => history.replaceState(null, '', location.pathname + location.search);

export function App() {
  const [screen, setScreen] = useState<Screen>(fromLink);
  const [result1, setResult1] = useState<Round1State | null>(null);
  const [stage, setStage] = useState<Stage>(drawStage);
  const { t } = useText();
  const toRound2 = () => { setStage(drawStage()); setScreen({ name: 'intro2' }); };
  useEffect(() => { document.title = t('title'); }, [t]);
  useEffect(() => { window.scrollTo(0, 0); }, [screen.name]);
  // เปิดลิงก์ท้าในแท็บที่เล่นอยู่แล้ว
  useEffect(() => {
    const onHash = () => { if (location.hash.startsWith('#c=')) { setResult1(null); setScreen(fromLink()); } };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  const dareDone = useCallback((state: ChallengeState) => setScreen((s) => (s.name === 'darePlay' ? { name: 'dareResult', challenge: s.challenge, state } : s)), []);
  const restart = () => { clearLink(); setResult1(null); setScreen({ name: 'start' }); };

  switch (screen.name) {
    case 'start': return <StartScreen badLink={screen.badLink} onStart={() => { clearLink(); setScreen({ name: 'guide' }); }} />;
    case 'guide': return <Guide onBack={() => setScreen({ name: 'start' })} onStart={() => setScreen({ name: 'round1' })} />;
    case 'round1': return <Round1 onDone={(result) => { setResult1(result); setScreen({ name: 'summary1', result }); }} />;
    case 'summary1': return <Round1Summary result={screen.result} onReplay={() => setScreen({ name: 'round1' })} onNext={toRound2} />;
    case 'intro2': return <Round2Intro stage={stage} onStart={() => setScreen({ name: 'round2' })} />;
    case 'round2': return <Round2 stage={stage} onOpen={(cards) => setScreen({ name: 'result2', cards })} />;
    case 'result2': return <Round2Result stage={stage} cards={screen.cards} nextLabel={result1 ? t('toFinal') : t('toChallenge')} onNext={() => setScreen({ name: 'final', cards: screen.cards })} onRetry={() => setScreen({ name: 'round2' })} />;
    case 'final': return <FinalScreen product={stage.product} result={result1} cards={screen.cards} onBuild={() => setScreen({ name: 'round2' })} onRestart={restart} />;
    case 'dare': return <ChallengeIntro onStart={() => setScreen({ name: 'darePlay', challenge: screen.challenge })} />;
    case 'darePlay': return <ChallengePlay challenge={screen.challenge} onDone={dareDone} />;
    case 'dareResult': return <ChallengeResult challenge={screen.challenge} state={screen.state} onBack={() => { clearLink(); toRound2(); }} onFull={restart} />;
  }
}
