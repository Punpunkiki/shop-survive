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

export interface Verdict { customer: Customer; fell: boolean; /** การ์ดที่ทำให้หลงมากที่สุด */ hook: CardId | null }
export function judge(picked: CardId[]): Verdict[] {
  return CUSTOMERS.map((customer) => {
    const pull = picked.reduce((n, id) => n + customer.weights[id], 0);
    const fell = pull >= data.threshold;
    const hook = fell ? [...picked].sort((a, b) => customer.weights[b] - customer.weights[a])[0] : null;
    return { customer, fell, hook };
  });
}
