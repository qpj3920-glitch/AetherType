import type { BoostState, PlayerProfile } from '../types';

/**
 * Consumables. Unlike cosmetics (bought once, kept forever) these can be bought again,
 * but only within a per-day limit and after a cooldown since the previous purchase.
 */
export interface BoostItem {
  id: string;
  nameTH: string;
  descTH: string;
  price: number;
  currency: 'STONE' | 'JADE';
  /** EXP multiplier applied to each battle while the boost is active. */
  multiplier: number;
  /** Battles added to the boost per purchase. */
  battles: number;
  /** Most battles that can be stored at once (stacking the same boost). */
  maxStack: number;
  /** Purchases allowed per local day. */
  dailyLimit: number;
  /** Minimum wait between two purchases of this item. */
  cooldownMs: number;
  accent: string;
}

export const BOOST_ITEMS: BoostItem[] = [
  {
    id: 'boost-exp-lesser',
    nameTH: 'ยาปราณเบิกทาง',
    descTH: 'EXP จากการต่อสู้ ×1.5 นาน 3 รอบ',
    price: 300,
    currency: 'STONE',
    multiplier: 1.5,
    battles: 3,
    maxStack: 6,
    dailyLimit: 5,
    cooldownMs: 10 * 60_000,
    accent: '#7fdc9b',
  },
  {
    id: 'boost-exp-greater',
    nameTH: 'โอสถมังกรฟ้า',
    descTH: 'EXP จากการต่อสู้ ×2 นาน 5 รอบ',
    price: 18,
    currency: 'JADE',
    multiplier: 2,
    battles: 5,
    maxStack: 10,
    dailyLimit: 3,
    cooldownMs: 60 * 60_000,
    accent: '#c58bff',
  },
];

export const BOOST_MAP: Record<string, BoostItem> = Object.fromEntries(BOOST_ITEMS.map((item) => [item.id, item]));

export function emptyBoosts(): BoostState {
  return { active: null, purchases: {} };
}

export function dayKey(now: number): string {
  const date = new Date(now);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export interface BoostStatus {
  usedToday: number;
  remainingToday: number;
  cooldownLeftMs: number;
}

export function boostStatus(boosts: BoostState | undefined, item: BoostItem, now: number): BoostStatus {
  const record = boosts?.purchases[item.id];
  const usedToday = record && record.day === dayKey(now) ? record.count : 0;
  const elapsed = record ? now - record.lastAt : Number.POSITIVE_INFINITY;
  // A clock that jumped backwards must not lock the player out for longer than one cooldown.
  const cooldownLeftMs = record ? Math.min(item.cooldownMs, Math.max(0, item.cooldownMs - elapsed)) : 0;
  return { usedToday, remainingToday: Math.max(0, item.dailyLimit - usedToday), cooldownLeftMs };
}

export function formatCooldown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export type BoostCheck = { ok: true } | { ok: false; error: string };

export function canBuyBoost(profile: PlayerProfile, item: BoostItem, now: number): BoostCheck {
  const balance = item.currency === 'JADE' ? profile.currencies.imperialJade : profile.currencies.spiritStones;
  if (balance < item.price) {
    return { ok: false, error: item.currency === 'JADE' ? 'หยกจักรพรรดิไม่เพียงพอ' : 'หินวิญญาณไม่เพียงพอ' };
  }
  const status = boostStatus(profile.boosts, item, now);
  if (status.remainingToday <= 0) {
    return { ok: false, error: `ซื้อครบโควตาวันนี้แล้ว (${item.dailyLimit}/${item.dailyLimit}) รีเซ็ตตอนเที่ยงคืน` };
  }
  if (status.cooldownLeftMs > 0) {
    return { ok: false, error: `ยังอยู่ในคูลดาวน์ รออีก ${formatCooldown(status.cooldownLeftMs)}` };
  }
  const active = profile.boosts?.active;
  if (active && active.battlesLeft > 0) {
    if (active.itemId !== item.id) {
      const other = BOOST_MAP[active.itemId];
      return { ok: false, error: `มี ${other?.nameTH ?? 'บูสต์อื่น'} ทำงานอยู่ ใช้ให้หมดก่อนจึงจะซื้อตัวอื่นได้` };
    }
    if (active.battlesLeft + item.battles > item.maxStack) {
      return { ok: false, error: `สะสมได้สูงสุด ${item.maxStack} รอบ ใช้สักรอบก่อนแล้วค่อยซื้อเพิ่ม` };
    }
  }
  return { ok: true };
}

export function purchaseBoost(profile: PlayerProfile, item: BoostItem, now: number): PlayerProfile | null {
  if (!canBuyBoost(profile, item, now).ok) return null;
  const boosts = profile.boosts ?? emptyBoosts();
  const today = dayKey(now);
  const record = boosts.purchases[item.id];
  const count = (record && record.day === today ? record.count : 0) + 1;
  const active = boosts.active && boosts.active.itemId === item.id && boosts.active.battlesLeft > 0 ? boosts.active : null;
  return {
    ...profile,
    currencies:
      item.currency === 'JADE'
        ? { ...profile.currencies, imperialJade: profile.currencies.imperialJade - item.price }
        : { ...profile.currencies, spiritStones: profile.currencies.spiritStones - item.price },
    boosts: {
      active: {
        itemId: item.id,
        multiplier: item.multiplier,
        battlesLeft: (active?.battlesLeft ?? 0) + item.battles,
      },
      purchases: { ...boosts.purchases, [item.id]: { day: today, count, lastAt: now } },
    },
  };
}

/** Applies the active boost to one battle's EXP and spends one of its battles. */
export function applyBoostToExp(
  baseExp: number,
  boosts: BoostState | undefined,
): { exp: number; bonus: number; multiplier: number; boosts: BoostState } {
  const current = boosts ?? emptyBoosts();
  const active = current.active;
  if (!active || active.battlesLeft <= 0) return { exp: baseExp, bonus: 0, multiplier: 1, boosts: current };
  const exp = Math.round(baseExp * active.multiplier);
  const battlesLeft = active.battlesLeft - 1;
  return {
    exp,
    bonus: exp - baseExp,
    multiplier: active.multiplier,
    boosts: { ...current, active: battlesLeft > 0 ? { ...active, battlesLeft } : null },
  };
}

export function sanitizeBoosts(input: unknown): BoostState {
  const result = emptyBoosts();
  if (typeof input !== 'object' || input === null) return result;
  const raw = input as { active?: unknown; purchases?: unknown };
  if (typeof raw.active === 'object' && raw.active !== null) {
    const active = raw.active as { itemId?: unknown; battlesLeft?: unknown };
    const item = typeof active.itemId === 'string' ? BOOST_MAP[active.itemId] : undefined;
    const battlesLeft = Math.floor(Number(active.battlesLeft));
    if (item && Number.isFinite(battlesLeft) && battlesLeft > 0) {
      // The multiplier always comes from the catalogue, never from the save file.
      result.active = { itemId: item.id, multiplier: item.multiplier, battlesLeft: Math.min(battlesLeft, item.maxStack) };
    }
  }
  if (typeof raw.purchases === 'object' && raw.purchases !== null) {
    for (const [id, value] of Object.entries(raw.purchases as Record<string, unknown>)) {
      if (!BOOST_MAP[id] || typeof value !== 'object' || value === null) continue;
      const record = value as { day?: unknown; count?: unknown; lastAt?: unknown };
      const count = Math.floor(Number(record.count));
      const lastAt = Number(record.lastAt);
      if (typeof record.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(record.day)) continue;
      if (!Number.isFinite(count) || count < 0 || !Number.isFinite(lastAt)) continue;
      result.purchases[id] = { day: record.day, count: Math.min(count, 99), lastAt };
    }
  }
  return result;
}
