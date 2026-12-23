import { useState } from 'react';
import { useText } from '../lib/i18n';
import { share, type ShareOutcome } from '../lib/share';
import { Button } from './ui';

export function ShareButton({ label, icon = 'share', kind = 'primary', text, url }: { label: string; icon?: string; kind?: 'primary' | 'secondary'; text: string; url: string }) {
  const { t } = useText();
  const [state, setState] = useState<ShareOutcome | null>(null);
  return (
    <div className="share">
      <Button block kind={kind} icon={icon} onClick={async () => { setState(null); setState(await share(text, url)); }}>{label}</Button>
      <div aria-live="polite">
        {state === 'copied' && <p className="share-note">{t('copied')}</p>}
        {state === 'shared' && <p className="share-note">{t('shared')}</p>}
        {state === 'manual' && <><p className="share-note">{t('copyManual')}</p><p className="share-manual">{text}<br />{url}</p></>}
      </div>
    </div>
  );
}
