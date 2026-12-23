import { useSyncExternalStore } from 'react';
import cardsBase from '../content/cards.json';
import challengeBase from '../content/challenge.json';
import resultBase from '../content/result.json';
import round1Base from '../content/round1.json';
import round2Base from '../content/round2.json';
import en from '../content/lang/en.json';
import ja from '../content/lang/ja.json';
import th from '../content/lang/th.json';
import type { Shop } from '../game/round1';
import type { Card, CardId, Customer } from '../game/round2';

export type Lang = 'th' | 'en' | 'ja';
export type TextKey = keyof typeof th.ui;
export const LANGS: { id: Lang; label: string }[] = [{ id: 'th', label: 'ไทย' }, { id: 'en', label: 'English' }, { id: 'ja', label: '日本語' }];

type Json = unknown;
const isObj = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** วางคำแปลทับเนื้อหาไทย: รายการที่มี id จับคู่ด้วย id ที่เหลือจับคู่ตามลำดับ ตัวเลขและกติกาจึงมีชุดเดียว */
function overlay<T>(base: T, over: Json): T {
  if (over === undefined) return base;
  if (Array.isArray(base)) {
    return base.map((item, i) => overlay(item, Array.isArray(over) ? over[i] : isObj(over) && isObj(item) ? over[item.id as string] : undefined)) as T;
  }
  if (isObj(base) && isObj(over)) return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, overlay(v, over[k])])) as T;
  return over as T;
}

function build(lang: Lang) {
  const o: { ui: Partial<Record<TextKey, string>>; round1?: Json; round2?: Json; cards?: Json; challenge?: Json; result?: Json } = { th, en, ja }[lang];
  const ui: Record<TextKey, string> = { ...th.ui, ...o.ui };
  const round1 = overlay(round1Base, o.round1);
  const round2 = overlay(round2Base, o.round2);
  const cards = overlay(cardsBase, o.cards).cards as Card[];
  const shops = round1.shops as Shop[];
  const customers = round2.customers as Customer[];
  return {
    lang, ui, round1, round2, cards,
    challenge: overlay(challengeBase, o.challenge),
    result: overlay(resultBase, o.result),
    t: (key: TextKey, vars: Record<string, string | number> = {}) => ui[key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k])),
    shop: (id: string) => shops.find((s) => s.id === id)!,
    card: (id: CardId) => cards.find((c) => c.id === id)!,
    goods: (id: string) => round2.products.find((p) => p.id === id)!,
    customer: (id: string) => customers.find((c) => c.id === id)!,
  };
}
export type Text = ReturnType<typeof build>;

const cache = new Map<Lang, Text>();
export function textFor(lang: Lang) {
  if (!cache.has(lang)) cache.set(lang, build(lang));
  return cache.get(lang)!;
}

const listeners = new Set<() => void>();
let current: Lang = 'th';
export const getLang = () => current;

function apply(lang: Lang) {
  current = lang;
  document.documentElement.lang = lang;
  // ฟอนต์ญี่ปุ่นโหลดเฉพาะตอนใช้
  if (lang === 'ja') void import('./fonts-ja');
}

/** ภาษาอยู่ใน ?lang= จึงส่งลิงก์พร้อมภาษาได้ และไม่ต้องเก็บอะไรในเครื่อง */
export function initLang() {
  const q = new URLSearchParams(location.search).get('lang');
  apply(LANGS.find((l) => l.id === q)?.id ?? 'th');
}
export function setLang(lang: Lang) {
  apply(lang);
  const u = new URL(location.href);
  if (lang === 'th') u.searchParams.delete('lang'); else u.searchParams.set('lang', lang);
  history.replaceState(null, '', u);
  listeners.forEach((l) => l());
}
export function useText() {
  return textFor(useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, getLang));
}
