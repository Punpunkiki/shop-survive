import { getLang } from './i18n';

export function gameUrl(challenge?: string) {
  const u = new URL(location.pathname, location.origin);
  if (getLang() !== 'th') u.searchParams.set('lang', getLang());
  if (challenge) u.hash = `c=${challenge}`;
  return u.href;
}

export type ShareOutcome = 'shared' | 'copied' | 'manual' | 'cancelled';
/** มือถือเปิดแผงแชร์ของเครื่อง คอมพิวเตอร์คัดลอกให้ ถ้าไม่ได้ทั้งคู่ให้แสดงข้อความไว้คัดลอกเอง */
export async function share(text: string, url: string): Promise<ShareOutcome> {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text, url }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); return 'copied'; } catch { return 'manual'; }
}
