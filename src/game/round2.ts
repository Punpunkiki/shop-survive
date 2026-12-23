import cardsData from '../content/cards.json';
import data from '../content/round2.json';

export type CardId = 'price' | 'reviews' | 'badge' | 'countdown' | 'offapp';
export interface Card { id: CardId; icon: string; cost: number; name: string; desc: string; spot: string }
export interface Customer { id: string; name: string; type: string; weights: Record<CardId, number>; fell: Partial<Record<CardId, string>>; escaped: string }

export const ROUND2 = data;
export const BUDGET = cardsData.budget;
export const CARDS = cardsData.cards as Card[];
export const CUSTOMERS = data.customers as Customer[];
export const cardById = (id: CardId) => CARDS.find((c) => c.id === id)!;
export const pointsLeft = (picked: CardId[]) => BUDGET - picked.reduce((n, id) => n + cardById(id).cost, 0);

export function toggleCard(picked: CardId[], id: CardId): CardId[] {
  if (picked.includes(id)) return picked.filter((x) => x !== id);
  return cardById(id).cost <= pointsLeft(picked) ? [...picked, id] : picked;
}

export type ProductId = (typeof data.products)[number]['id'];
export const PRODUCTS = data.products;
/** สินค้าและลูกค้าที่สุ่มได้ในเกมนี้ แต่งร้านใหม่กี่ครั้งก็ยังเป็นชุดเดิม */
export interface Stage { product: ProductId; customers: string[] }

/** ชุดการ์ดทั้งหมดที่ใส่ได้ในแต้มที่มี */
export const DECKS: CardId[][] = Array.from({ length: 1 << CARDS.length }, (_, m) => CARDS.filter((_, i) => m & (1 << i)).map((c) => c.id)).filter((d) => pointsLeft(d) >= 0);
export const winningDecks = (customers: string[]) => DECKS.filter((d) => judge(d, customers).every((v) => v.fell));
/** ต้องมีทางหลอกได้ครบ แต่ไม่ง่ายจนใส่อะไรก็ชนะ */
export function isFairTrio(customers: string[]) {
  const n = winningDecks(customers).length;
  return n >= 1 && n <= 3;
}
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const TRIOS = CUSTOMERS.flatMap((a, i) => CUSTOMERS.slice(i + 1).flatMap((b, j) => CUSTOMERS.slice(i + j + 2).map((c) => [a.id, b.id, c.id])));
let fairTrios: string[][] | undefined;
export function drawStage(): Stage {
  fairTrios ??= TRIOS.filter(isFairTrio);
  return { product: pick(PRODUCTS).id, customers: [...pick(fairTrios)].sort(() => Math.random() - 0.5) };
}

export interface Verdict { customer: Customer; fell: boolean; /** การ์ดที่ทำให้หลงมากที่สุด */ hook: CardId | null }
export function judge(picked: CardId[], customers: string[]): Verdict[] {
  return customers.map((id) => {
    const customer = CUSTOMERS.find((c) => c.id === id)!;
    const pull = picked.reduce((n, id) => n + customer.weights[id], 0);
    const fell = pull >= data.threshold;
    const hook = fell ? [...picked].sort((a, b) => customer.weights[b] - customer.weights[a])[0] : null;
    return { customer, fell, hook };
  });
}
