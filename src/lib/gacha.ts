import { PURCHASABLE_ITEMS } from './shop';
import type { Rarity } from './market';
import type { ShopItem } from '../types';

export const GACHA_SINGLE_COST = 400;
export const GACHA_TEN_COST = 3600;

export const GACHA_ODDS: Array<{ rarity: Rarity; weight: number }> = [
  { rarity: 'COMMON', weight: 520 },
  { rarity: 'RARE', weight: 280 },
  { rarity: 'EPIC', weight: 140 },
  { rarity: 'MYTHIC', weight: 50 },
  { rarity: 'LEGENDARY', weight: 10 },
];

export const DUPLICATE_REFUND: Record<Rarity, number> = {
  COMMON: 150,
  RARE: 420,
  EPIC: 1200,
  MYTHIC: 3200,
  LEGENDARY: 9000,
};

const RARITY_ORDER: Rarity[] = ['COMMON', 'RARE', 'EPIC', 'MYTHIC', 'LEGENDARY'];

const TOTAL_WEIGHT = GACHA_ODDS.reduce((sum, entry) => sum + entry.weight, 0);

function poolFor(rarity: Rarity): ShopItem[] {
  return PURCHASABLE_ITEMS.filter((item) => item.rarity === rarity);
}

export function oddsPercent(rarity: Rarity): number {
  const entry = GACHA_ODDS.find((row) => row.rarity === rarity);
  return entry ? (entry.weight / TOTAL_WEIGHT) * 100 : 0;
}

function rollRarity(floor: Rarity = 'COMMON'): Rarity {
  const allowed = GACHA_ODDS.filter(
    (entry) => poolFor(entry.rarity).length > 0 && RARITY_ORDER.indexOf(entry.rarity) >= RARITY_ORDER.indexOf(floor),
  );
  const total = allowed.reduce((sum, entry) => sum + entry.weight, 0);
  let ticket = Math.random() * total;
  for (const entry of allowed) {
    ticket -= entry.weight;
    if (ticket <= 0) return entry.rarity;
  }
  return allowed[allowed.length - 1]?.rarity ?? 'COMMON';
}

function rollItem(rarity: Rarity): ShopItem {
  const pool = poolFor(rarity);
  return pool[Math.floor(Math.random() * pool.length)];
}

export interface GachaDraw {
  item: ShopItem;
  duplicate: boolean;
  refund: number;
}

export function rollGacha(count: number, owned: string[]): GachaDraw[] {
  const draws: GachaDraw[] = [];
  for (let index = 0; index < count; index += 1) {
    draws.push(drawOnce(owned, draws));
  }
  if (count >= 10 && !draws.some((draw) => RARITY_ORDER.indexOf(draw.item.rarity) >= 1)) {
    const replacement = rollItem(rollRarity('RARE'));
    draws[draws.length - 1] = finalise(replacement, owned, draws.slice(0, -1));
  }
  return draws;
}

function drawOnce(owned: string[], previous: GachaDraw[]): GachaDraw {
  return finalise(rollItem(rollRarity()), owned, previous);
}

function finalise(item: ShopItem, owned: string[], previous: GachaDraw[]): GachaDraw {
  const alreadyOwned =
    owned.includes(item.id) || previous.some((draw) => draw.item.id === item.id);
  return {
    item,
    duplicate: alreadyOwned,
    refund: alreadyOwned ? DUPLICATE_REFUND[item.rarity] : 0,
  };
}

export function bestRarity(draws: GachaDraw[]): Rarity {
  return draws.reduce<Rarity>(
    (best, draw) => (RARITY_ORDER.indexOf(draw.item.rarity) > RARITY_ORDER.indexOf(best) ? draw.item.rarity : best),
    'COMMON',
  );
}
