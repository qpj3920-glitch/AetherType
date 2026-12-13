import { PURCHASABLE_ITEMS } from './shop';
import type { ShopCategory, ShopItem } from '../types';

export const MARKET_WINDOW_MS = 2 * 60 * 60 * 1000;
export const MARKET_SLOTS_PER_CATEGORY = 6;

const STOCK_RANGE: Record<ShopItem['rarity'], [number, number]> = {
  COMMON: [4, 7],
  RARE: [3, 6],
  EPIC: [2, 4],
  MYTHIC: [1, 3],
  LEGENDARY: [1, 2],
};

const ROTATION_CATEGORIES: ShopCategory[] = ['AVATAR', 'FRAME', 'BANNER', 'TITLE', 'VFX', 'SFX'];

export interface MarketOffer {
  item: ShopItem;
  stock: number;
}

export function marketWindow(now: number = Date.now()): number {
  return Math.floor(now / MARKET_WINDOW_MS);
}

export function nextMarketRefresh(now: number = Date.now()): number {
  return (marketWindow(now) + 1) * MARKET_WINDOW_MS;
}

export function marketStockKey(window: number, itemId: string): string {
  return `${window}:${itemId}`;
}

export function soldCount(
  marketSold: Record<string, number> | undefined,
  window: number,
  itemId: string,
): number {
  if (!marketSold) return 0;
  return marketSold[marketStockKey(window, itemId)] ?? 0;
}

export function pruneMarketSold(marketSold: Record<string, number>, window: number): Record<string, number> {
  const prefix = `${window}:`;
  const next: Record<string, number> = {};
  for (const [key, value] of Object.entries(marketSold)) {
    if (key.startsWith(prefix)) next[key] = value;
  }
  return next;
}

function seedFor(window: number, salt: string): number {
  let hash = (2166136261 ^ (window & 0xffffffff)) >>> 0;
  for (let index = 0; index < salt.length; index += 1) {
    hash ^= salt.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function marketOffers(window: number = marketWindow()): MarketOffer[] {
  const offers: MarketOffer[] = [];
  for (const category of ROTATION_CATEGORIES) {
    const pool = PURCHASABLE_ITEMS.filter((item) => item.category === category);
    const random = mulberry32(seedFor(window, category));
    const shuffled = [...pool];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }
    for (const item of shuffled.slice(0, MARKET_SLOTS_PER_CATEGORY)) {
      const [min, max] = STOCK_RANGE[item.rarity];
      offers.push({ item, stock: min + Math.floor(random() * (max - min + 1)) });
    }
  }
  return offers;
}
