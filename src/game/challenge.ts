import data from '../content/challenge.json';
import { CARDS, pointsLeft, PRODUCTS, type CardId, type ProductId } from './round2';
import type { ToolId } from './round1';

export const CHALLENGE = data;
export type RealId = 'official' | 'clearance' | 'plain' | 'loved';
export type FakeCheck = keyof typeof data.fake.checks;

// ลิงก์เก็บแค่การ์ดที่ใส่ สินค้า และเลขสุ่มลำดับร้าน ไม่มีข้อมูลของผู้เล่น
const SEEDS = 1296;
/** จำนวนเฉพาะที่มากสุดที่ยังเขียนด้วยเลขฐาน 36 ได้ 4 ตัว */
const MOD = 1679609;
const MUL = 7919;
const ADD = 10473;
const INV = (() => { let r = 1, b = MUL, e = MOD - 2; while (e) { if (e & 1) r = (r * b) % MOD; b = (b * b) % MOD; e >>= 1; } return r; })();
const checkChar = (s: string) => ([...s].reduce((n, c, i) => n + parseInt(c, 36) * (i + 3), 0) % 36).toString(36);

export const newSeed = () => Math.floor(Math.random() * SEEDS);
export interface Challenge { cards: CardId[]; product: ProductId; seed: number }
export function encodeChallenge({ cards, product, seed }: Challenge) {
  const mask = CARDS.reduce((m, c, i) => (cards.includes(c.id) ? m | (1 << i) : m), 0);
  const body = ((((seed * PRODUCTS.length + PRODUCTS.findIndex((p) => p.id === product)) * 32 + mask) * MUL + ADD) % MOD).toString(36).padStart(4, '0');
  return `2${body}${checkChar(body)}`;
}
/** คืน null ถ้าลิงก์พิมพ์ผิด ถูกแก้ หรือใช้การ์ดเกินแต้ม */
export function decodeChallenge(code: string): Challenge | null {
  if (!/^2[0-9a-z]{5}$/.test(code)) return null;
  const body = code.slice(1, 5);
  if (checkChar(body) !== code[5]) return null;
  const raw = parseInt(body, 36);
  if (raw >= MOD) return null;
  const n = (((raw - ADD + MOD) % MOD) * INV) % MOD;
  const rest = Math.floor(n / 32);
  const seed = Math.floor(rest / PRODUCTS.length);
  const product = PRODUCTS[rest % PRODUCTS.length].id;
  const cards = CARDS.filter((_, i) => n & (1 << i)).map((c) => c.id);
  return seed < SEEDS && cards.length && pointsLeft(cards) >= 0 ? { cards, product, seed } : null;
}
export const challengeFromHash = (hash: string) => decodeChallenge(new URLSearchParams(hash.replace(/^#/, '')).get('c') ?? '');

export interface Stall { name: number; real: RealId | null }
/** 3 ร้าน: ร้านลวงของเพื่อน 1 ร้านจริง 2 เลขสุ่มเดียวกันได้ลำดับเดียวกันเสมอ */
export function stallsFor({ seed }: Pick<Challenge, 'seed'>): Stall[] {
  let a = seed + 0x6d2b79f5;
  const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = <T,>(list: T[]) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const names = shuffle(data.names.map((_, i) => i));
  const reals = shuffle(data.real.map((r) => r.id as RealId)).slice(0, 2);
  return shuffle<RealId | null>([null, ...reals]).map((real, i) => ({ name: names[i], real }));
}

/** การ์ดทุกใบทิ้งร่องรอยให้ตรวจเจอได้อย่างน้อยหนึ่งจุด */
export function fakeCheck(cards: CardId[], tool: ToolId): FakeCheck {
  const has = (c: CardId) => cards.includes(c);
  if (tool === 'profile') return has('badge') ? 'profileBadge' : has('price') ? 'profilePrice' : 'profile';
  if (tool === 'review') return has('reviews') ? 'reviewFarm' : 'review';
  if (tool === 'chat') return has('offapp') ? 'chatOffapp' : has('countdown') ? 'chatRush' : 'chat';
  return 'link';
}

export type Outcome = 'won' | 'lost' | 'timeout';
export interface ChallengeState { time: number; open: number | null; checks: Record<number, ToolId[]>; status: Record<number, 'bought' | 'gone'>; outcome: Outcome | null }
export type ChallengeAction = { type: 'tick' } | { type: 'open'; i: number } | { type: 'check'; i: number; tool: ToolId } | { type: 'buy'; i: number; real: boolean };
export const initChallenge = (): ChallengeState => ({ time: data.seconds, open: null, checks: {}, status: {}, outcome: null });

const spend = (s: ChallengeState, n: number): ChallengeState => { const time = Math.max(0, s.time - n); return { ...s, time, outcome: time === 0 ? 'timeout' : null }; };
export function challengeReducer(s: ChallengeState, a: ChallengeAction): ChallengeState {
  if (s.outcome) return s;
  switch (a.type) {
    case 'tick': return spend(s, 1);
    case 'open': return s.status[a.i] ? s : { ...s, open: s.open === a.i ? null : a.i };
    case 'check': {
      const used = s.checks[a.i] ?? [];
      return used.includes(a.tool) ? s : { ...spend(s, data.checkCost), checks: { ...s.checks, [a.i]: [...used, a.tool] } };
    }
    case 'buy': {
      if (s.status[a.i]) return s;
      const status = { ...s.status, [a.i]: a.real ? 'bought' as const : 'gone' as const };
      return { ...s, open: null, status, outcome: !a.real ? 'lost' : Object.keys(status).length === 2 ? 'won' : null };
    }
  }
}
