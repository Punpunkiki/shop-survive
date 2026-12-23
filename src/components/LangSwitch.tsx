import { LANGS, setLang, useText } from '../lib/i18n';

export function LangSwitch() {
  const { lang, t } = useText();
  return (
    <div className="langs" role="group" aria-label={t('language')}>
      {LANGS.map((l) => <button key={l.id} type="button" lang={l.id} aria-pressed={l.id === lang} onClick={() => setLang(l.id)}>{l.label}</button>)}
    </div>
  );
}
