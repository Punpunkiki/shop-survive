import { useEffect, useRef, useState, type Dispatch } from 'react';
import { Button, Glitch, Popup, PopupFrom } from '../components/ui';
import { Icon } from '../lib/assets';
import { useText } from '../lib/i18n';
import { play } from '../lib/sound';
import type { Action, Modal, QuizId } from '../game/round1';

export function Round1Modal({ modal, dispatch }: { modal: Modal; dispatch: Dispatch<Action> }) {
  const { t } = useText();
  const ref = useRef<HTMLDialogElement>(null);
  const reopen = () => { if (ref.current?.isConnected && !ref.current.open) ref.current.showModal(); };
  useEffect(reopen, []);
  // ต้องเลือกคำตอบก่อน จึงไม่ให้กด Esc หรือปุ่มย้อนกลับปิดป๊อปอัป
  return (
    <dialog ref={ref} className="sheet" aria-label={t('dialog')} onCancel={(e) => e.preventDefault()} onClose={reopen}>
      <ModalBody modal={modal} dispatch={dispatch} />
    </dialog>
  );
}

/** still ใช้ในหน้า /design: นาฬิกาคำถามไม่เดิน */
export function ModalBody({ modal: m, dispatch, still }: { modal: Modal; dispatch: (a: Action) => void; still?: boolean }) {
  const text = useText();
  const { t, round1: CONFIG } = text;
  const [flip] = useState(() => Math.random() < 0.5);
  const next = () => dispatch({ type: 'next' });
  const choose = (safe: boolean) => dispatch({ type: 'choose', safe });
  const pair = (bad: { icon: string; text: string }, good: { icon: string; text: string }) => {
    const both = [
      <Button key="bad" kind="choice" icon={bad.icon} onClick={() => choose(false)}>{bad.text}</Button>,
      <Button key="good" kind="choice" icon={good.icon} onClick={() => choose(true)}>{good.text}</Button>,
    ];
    return <div className="popup-actions">{flip ? both.reverse() : both}</div>;
  };

  switch (m.kind) {
    case 'offer': {
      const shop = text.shop(m.shop);
      const o = shop.offer!;
      const isQr = !!o.account;
      return (
        <Popup>
          <PopupFrom icon="store" name={shop.shop} via={t('offerVia')} />
          <p className="bubble">{o.say}</p>
          {isQr && <div className="qr"><Icon name="qr" size={72} /><p><small>{t('qrAccount')}</small><strong>{o.account}</strong></p></div>}
          {pair({ icon: isQr ? 'qr' : 'transfer', text: o.bad }, { icon: isQr ? 'cross' : 'wallet', text: o.good })}
        </Popup>
      );
    }
    case 'event': {
      const e = CONFIG.events[m.id];
      return (
        <Popup>
          <PopupFrom icon={e.icon} name={e.from} via={e.via} />
          <p className="bubble">{e.say}{'link' in e && <> <span className="fake-link">{e.link}</span></>}</p>
          {pair(e.bad, e.good)}
        </Popup>
      );
    }
    case 'scammed':
      return (
        <Popup tone="danger">
          <p className="verdict"><Icon name="cross" />{t('lost', { n: m.loss })}</p>
          <Glitch text={CONFIG.traps[m.trap].fell} live />
          <Button block onClick={next}>{t('fix')}</Button>
        </Popup>
      );
    case 'quiz':
      return <Quiz still={still} id={CONFIG.traps[m.trap].quiz as QuizId} onAnswer={(correct) => { if (correct) play('safe'); dispatch({ type: 'answer', correct }); }} />;
    case 'lesson': {
      const trap = CONFIG.traps[m.trap];
      return (
        <Popup tone={m.correct ? 'safe' : 'plain'}>
          <p className="verdict"><Icon name={m.correct ? 'check' : 'cross'} />{m.correct ? t('quizGood') : t('quizBad')}</p>
          <p>{CONFIG.quizzes[trap.quiz as QuizId].why}</p>
          <p className="miss"><strong>{t('miss')}</strong> {trap.miss}</p>
          <Button block onClick={next}>{t('shopOn')}</Button>
        </Popup>
      );
    }
    case 'safe': {
      const trap = CONFIG.traps[m.trap];
      return (
        <Popup tone="safe">
          <p className="verdict"><Icon name="check" />{t('dodged')}</p>
          <h3>{trap.safe}</h3>
          <p>{trap.tip}</p>
          <Button block onClick={next}>{t('shopOn')}</Button>
        </Popup>
      );
    }
  }
}

function Quiz({ id, still, onAnswer }: { id: QuizId; still?: boolean; onAnswer: (correct: boolean) => void }) {
  const { t, round1: CONFIG } = useText();
  const quiz = CONFIG.quizzes[id];
  const total = CONFIG.quizSeconds;
  const [left, setLeft] = useState(total);
  const [options] = useState(() => quiz.options.map((_, i) => i).sort(() => Math.random() - 0.5));
  const answer = useRef(onAnswer);
  answer.current = onAnswer;
  useEffect(() => {
    if (still) return;
    if (left <= 0) { answer.current(false); return; }
    const timer = setTimeout(() => { if (left <= 4) play('tick'); setLeft(left - 1); }, 1000);
    return () => clearTimeout(timer);
  }, [left, still]);
  return (
    <Popup>
      <div className="quiz-top"><div className="quiz-time"><span style={{ width: `${(left / total) * 100}%` }} /></div><b role="timer">{t('seconds', { n: left })}</b></div>
      <h3>{quiz.q}</h3>
      <div className="popup-actions">{options.map((i) => quiz.options[i]).map((o) => <Button key={o.icon} kind="choice" icon={o.icon} onClick={() => onAnswer('ok' in o)}>{o.text}</Button>)}</div>
    </Popup>
  );
}
