import data from '../content/result.json';
import { scoreRound1, type Round1State, type TrapId } from './round1';

export type PlayerType = keyof typeof data.types;
export function playerType(s: Round1State): PlayerType {
  const checks = Object.values(s.checks).reduce((n, c) => n + c.length, 0);
  const fell = (...ids: TrapId[]) => ids.some((id) => s.traps[id] === 'fell');
  if (!s.incidents) return scoreRound1(s).bought === 0 ? 'window' : checks >= 3 ? 'detective' : 'lucky';
  if (checks < 3) return 'rush';
  if (fell('price', 'offapp')) return 'bargain';
  return fell('reviews') ? 'reviews' : 'trusting';
}
export const isUpgraded = (score: number) => score >= data.upgradeAt;
export const couponPercent = (score: number) => (isUpgraded(score) ? data.coupon.upgraded : data.coupon.normal);
