import data from '../content/round1.json';

export type Tone = 'safe' | 'danger' | 'neutral';
export type TrapId = keyof typeof data.traps;
export type ToolId = 'profile' | 'review' | 'chat' | 'link';
export type EventId = keyof typeof data.events;
export type QuizId = keyof typeof data.quizzes;
export interface Offer { loss: number; say: string; account?: string; bad: string; good: string }
export interface Shop {
  id: string; product: string; name: string; shop: string; price: number; was?: number; rating: number; sold: string;
  /** ของแท้ที่ลดแรง ให้รู้ว่าถูกไม่ได้แปลว่าปลอม */
  deal?: boolean;
  trap?: TrapId; checks: Record<ToolId, { tone: Tone; text: string }>; offer?: Offer;
}

export const CONFIG = data;
export const SHOPS = data.shops as Shop[];
export const CATEGORIES = data.categories;
export const shopById = (id: string) => SHOPS.find((s) => s.id === id)!;

export type Modal =
  | { kind: 'offer'; shop: string }
  | { kind: 'event'; id: EventId }
  | { kind: 'scammed'; trap: TrapId; loss: number }
  | { kind: 'quiz'; trap: TrapId }
  | { kind: 'lesson'; trap: TrapId; correct: boolean }
  | { kind: 'safe'; trap: TrapId };
export type ShopStatus = 'bought' | 'gone' | 'left';

export interface Round1State {
  time: number; money: number; cats: string[]; cat: string; open: string | null;
  order: string[];
  checks: Record<string, ToolId[]>;
  status: Record<string, ShopStatus>;
  /** กับดักที่ผู้เล่นเจอ และผลล่าสุด */
  traps: Partial<Record<TrapId, 'survived' | 'fell'>>;
  incidents: number;
  shown: EventId[];
  modal: Modal | null;
  justBought: boolean;
  done: boolean;
}
export type Action =
  | { type: 'tick' } | { type: 'tab'; cat: string } | { type: 'open'; shop: string } | { type: 'check'; shop: string; tool: ToolId }
  | { type: 'buy'; shop: string } | { type: 'choose'; safe: boolean } | { type: 'answer'; correct: boolean } | { type: 'next' } | { type: 'step' };

function shuffle<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** จำนวนหมวดต่อเกม คะแนนของแท้คิดชิ้นละ 20 จึงต้องเป็น 3 */
export const PER_GAME = 3;
/** จำนวนร้านที่สุ่มมาให้เห็นในแต่ละหมวด */
export const PER_CATEGORY = 3;
/** ซื้อของแท้ที่ถูกสุดครบทุกหมวดแล้วต้องเหลือเงินเท่านี้ พลาดแล้วจึงยังแก้ตัวได้ */
const MIN_SLACK = 450;
const SHOP_TRAPS = [...new Set(SHOPS.flatMap((s) => s.trap ?? []))];

/** ทุกเกมต้องมีกับดักหน้าร้านครบทุกแบบ มีดีลถูกที่เป็นของจริง และทุกหมวดมีร้านจริงที่ซื้อไหว */
export function isFairDraw(ids: string[]) {
  const shops = ids.map(shopById);
  const cheapest = [...new Set(shops.map((s) => s.product))].map((cat) => Math.min(...shops.filter((s) => s.product === cat && !s.trap).map((s) => s.price)));
  return SHOP_TRAPS.every((t) => shops.some((s) => s.trap === t)) && shops.some((s) => s.deal)
    && cheapest.reduce((a, b) => a + b, 0) <= data.money - MIN_SLACK;
}
export function drawShops(): string[] {
  for (;;) {
    const cats = shuffle(CATEGORIES.map((c) => c.id)).slice(0, PER_GAME);
    const ids = cats.flatMap((cat) => shuffle(SHOPS.filter((s) => s.product === cat)).slice(0, PER_CATEGORY).map((s) => s.id));
    if (isFairDraw(ids)) return ids;
  }
}

export function initRound1(order: string[] = drawShops()): Round1State {
  const cats = [...new Set(order.map((id) => shopById(id).product))];
  return {
    time: data.seconds, money: data.money, cats, cat: cats[0], open: null, order,
    checks: {}, status: {}, traps: {}, incidents: 0, shown: [], modal: null, justBought: false, done: false,
  };
}

export const boughtIn = (s: Round1State, cat: string) => SHOPS.find((x) => x.product === cat && s.status[x.id] === 'bought');
const boughtCount = (s: Round1State) => s.cats.filter((c) => boughtIn(s, c)).length;
const canBuyIn = (s: Round1State, cat: string) => !boughtIn(s, cat) && s.order.map(shopById).some((x) => x.product === cat && !s.status[x.id] && x.price <= s.money);
const isOver = (s: Round1State) => s.time <= 0 || !s.cats.some((c) => canBuyIn(s, c));

/** สิ่งที่ต้องเกิดต่อโดยอัตโนมัติ ระหว่างนี้นาฬิกาหยุดและกดอะไรไม่ได้ */
export function nextStep(s: Round1State): EventId | 'finish' | 'switch' | null {
  if (s.modal || s.done) return null;
  const n = boughtCount(s);
  const over = isOver(s);
  if (n >= 1 && !s.shown.includes('parcel')) return 'parcel';
  if ((n >= 2 || (over && n >= 1)) && !s.shown.includes('otp')) return 'otp';
  if (over) return 'finish';
  if (!canBuyIn(s, s.cat)) return 'switch';
  return null;
}

const survive = (s: Round1State, trap: TrapId): Round1State['traps'] => (s.traps[trap] === 'fell' ? s.traps : { ...s.traps, [trap]: 'survived' });
const purchase = (s: Round1State, shop: Shop): Round1State => ({ ...s, money: s.money - shop.price, status: { ...s.status, [shop.id]: 'bought' }, open: null, justBought: true });
function fall(s: Round1State, trap: TrapId, amount: number, shop?: string): Round1State {
  const loss = Math.min(amount, s.money);
  return {
    ...s, money: s.money - loss, incidents: s.incidents + 1, traps: { ...s.traps, [trap]: 'fell' }, open: null,
    status: shop ? { ...s.status, [shop]: 'gone' } : s.status, modal: { kind: 'scammed', trap, loss },
  };
}

export function round1Reducer(s: Round1State, a: Action): Round1State {
  if (s.done) return s;
  const busy = s.modal !== null || nextStep(s) !== null;
  switch (a.type) {
    case 'tick': return busy ? s : { ...s, time: Math.max(0, s.time - 1) };
    case 'tab': return busy || !s.cats.includes(a.cat) || boughtIn(s, a.cat) ? s : { ...s, cat: a.cat, open: null };
    case 'open': {
      if (busy || !s.order.includes(a.shop) || s.status[a.shop]) return s;
      const { trap } = shopById(a.shop);
      return { ...s, open: s.open === a.shop ? null : a.shop, traps: trap ? survive(s, trap) : s.traps };
    }
    case 'check': {
      const used = s.checks[a.shop] ?? [];
      if (busy || used.includes(a.tool)) return s;
      return { ...s, time: Math.max(0, s.time - data.checkCost), checks: { ...s.checks, [a.shop]: [...used, a.tool] } };
    }
    case 'buy': {
      const shop = shopById(a.shop);
      if (busy || s.status[shop.id] || shop.price > s.money) return s;
      if (shop.offer) return { ...s, modal: { kind: 'offer', shop: shop.id } };
      return shop.trap ? fall(s, shop.trap, shop.price, shop.id) : purchase(s, shop);
    }
    case 'choose': {
      const m = s.modal;
      if (m?.kind === 'offer') {
        const shop = shopById(m.shop);
        const trap = shop.trap!;
        if (!a.safe) return fall(s, trap, shop.offer!.loss, shop.id);
        const base: Round1State = { ...s, traps: survive(s, trap), modal: { kind: 'safe', trap }, open: null };
        return trap === 'offapp' ? { ...purchase(base, shop), justBought: false } : { ...base, status: { ...s.status, [shop.id]: 'left' } };
      }
      if (m?.kind === 'event') {
        return a.safe ? { ...s, traps: survive(s, m.id), modal: { kind: 'safe', trap: m.id } } : fall(s, m.id, data.events[m.id].loss);
      }
      return s;
    }
    case 'answer': return s.modal?.kind === 'quiz' ? { ...s, modal: { kind: 'lesson', trap: s.modal.trap, correct: a.correct } } : s;
    case 'next':
      if (s.modal?.kind === 'scammed') return { ...s, modal: { kind: 'quiz', trap: s.modal.trap } };
      return s.modal?.kind === 'safe' || s.modal?.kind === 'lesson' ? { ...s, modal: null } : s;
    case 'step': {
      const step = nextStep(s);
      const base = { ...s, justBought: false };
      if (step === 'finish') return { ...base, done: true, open: null };
      if (step === 'switch') return { ...base, cat: s.cats.find((c) => canBuyIn(s, c))!, open: null };
      if (step) return { ...base, shown: [...s.shown, step], modal: { kind: 'event', id: step } };
      return s;
    }
  }
}

export interface Round1Score { items: number; safety: number; tools: number; total: number; bought: number; met: TrapId[]; survived: number }
export function scoreRound1(s: Round1State): Round1Score {
  const bought = boughtCount(s);
  const checkedAll = s.cats.every((c) => { const b = boughtIn(s, c); return b && (s.checks[b.id]?.length ?? 0) > 0; });
  const items = bought * 20;
  const safety = Math.max(0, 30 - s.incidents * 10);
  const tools = checkedAll ? 10 : 0;
  const met = (Object.keys(data.traps) as TrapId[]).filter((t) => s.traps[t]);
  return { items, safety, tools, total: items + safety + tools, bought, met, survived: met.filter((t) => s.traps[t] === 'survived').length };
}
