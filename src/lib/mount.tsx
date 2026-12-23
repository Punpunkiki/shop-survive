import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/chakra-petch/thai-600.css';
import '@fontsource/chakra-petch/latin-600.css';
import '@fontsource/chakra-petch/thai-700.css';
import '@fontsource/chakra-petch/latin-700.css';
import '@fontsource/ibm-plex-sans-thai-looped/thai-400.css';
import '@fontsource/ibm-plex-sans-thai-looped/latin-400.css';
import '@fontsource/ibm-plex-sans-thai-looped/thai-600.css';
import '@fontsource/ibm-plex-sans-thai-looped/latin-600.css';
import '../theme/tokens.css';
import '../components/components.css';
import { initLang, textFor, getLang } from './i18n';
import { installPressFx } from './fx';
import { AssetProvider, loadManifest } from './assets';

export async function mount(app: ReactNode) {
  const root = createRoot(document.getElementById('root')!);
  initLang();
  installPressFx();
  try {
    const manifest = await loadManifest();
    root.render(<StrictMode><AssetProvider manifest={manifest}>{app}</AssetProvider></StrictMode>);
  } catch (e) {
    console.error(e);
    root.render(<p style={{ padding: 24 }}>{textFor(getLang()).t('loadError')}</p>);
  }
}
