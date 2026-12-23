import { registerSound, SOUND_IDS, type SoundId } from './sound';
import { useText, type Lang } from './i18n';
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';

export type LogoId = 'a' | 'b' | 'c';
interface Manifest {
  activeLogo: LogoId;
  logos: Record<LogoId, { full: string; mark: string; fullByLang?: Partial<Record<Lang, string>> }>;
  icons: Record<string, { src: string; tint: boolean }>;
  products: Record<string, string>;
  customers: Record<string, string>;
  sounds?: Partial<Record<SoundId, string | null>>;
}

const root = new URL(document.documentElement.dataset.root ?? './', location.href);
const url = (file: string) => new URL(`assets/${file}`, root).href;

export async function loadManifest(): Promise<Manifest> {
  const res = await fetch(url('manifest.json'));
  if (!res.ok) throw new Error(`โหลด manifest.json ไม่ได้ (${res.status})`);
  const manifest: Manifest = await res.json();
  for (const id of SOUND_IDS) { const file = manifest.sounds?.[id]; if (file) registerSound(id, url(file)); }
  return manifest;
}

const Ctx = createContext<Manifest | null>(null);
export const AssetProvider = ({ manifest, children }: { manifest: Manifest; children: ReactNode }) => (
  <Ctx.Provider value={manifest}>{children}</Ctx.Provider>
);
export function useAssets() {
  const m = useContext(Ctx);
  if (!m) throw new Error('ต้องอยู่ใน AssetProvider');
  return m;
}

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const icon = useAssets().icons[name];
  if (!icon) return null;
  const src = url(icon.src);
  if (!icon.tint) return <img className="icon" src={src} width={size} height={size} alt="" />;
  return <span className="icon icon-tint" aria-hidden="true" style={{ width: size, height: size, '--src': `url("${src}")` } as CSSProperties} />;
}

export function Logo({ id, kind = 'full', className }: { id?: LogoId; kind?: 'full' | 'mark'; className?: string }) {
  const m = useAssets();
  const { lang, t } = useText();
  const logo = m.logos[id ?? m.activeLogo];
  const file = kind === 'full' ? logo.fullByLang?.[lang] ?? logo.full : logo.mark;
  return <img className={className} src={url(file)} alt={t('title')} />;
}

export function ProductImage({ id }: { id: string }) {
  return <img src={url(useAssets().products[id])} alt="" />;
}

export function CustomerImage({ id }: { id: string }) {
  return <img src={url(useAssets().customers[id])} alt="" />;
}
