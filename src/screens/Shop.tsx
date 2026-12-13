import { useEffect, useMemo, useState } from 'react';
import { BoostShelf } from '../components/BoostShelf';
import { Button } from '../components/Button';
import { CurrencyChip, EmptyState, SectionHeader, Segmented } from '../components/primitives';
import { Icon } from '../components/Icon';
import { ShopItemPreview } from '../components/ShopItemPreview';
import { useToast } from '../components/Toast';
import { cn } from '../lib/cn';
import { equippedValueFor, SLOT_FOR_CATEGORY } from '../lib/equipped';
import { formatNumber } from '../lib/format';
import { MARKET_HERO, RARITY_META, RARITY_ORDER } from '../lib/market';
import { marketOffers, marketWindow, nextMarketRefresh, soldCount } from '../lib/marketRotation';
import { SHOP_CATEGORIES, SHOP_ITEMS } from '../lib/shop';
import { isMarketMuted, playPurchase, playRarityCast, playRaritySlash, playRarityTap, setMarketMuted } from '../lib/uiSound';
import { useGame } from '../state/GameContext';
import type { ScreenId, ShopCategory, ShopItem } from '../types';

type CategoryFilter = ShopCategory | 'ALL';
type RarityFilter = ShopItem['rarity'] | 'ALL';

const CATEGORY_LABEL: Record<ShopCategory, string> = {
  AVATAR: 'ตัวละคร',
  FRAME: 'กรอบ',
  BANNER: 'ฉากหลัง',
  TITLE: 'ฉายา',
  VFX: 'เอฟเฟกต์',
  SFX: 'เสียง',
};

function priceLabel(item: ShopItem): string {
  return formatNumber(item.price);
}

export function Shop({ onNavigate }: { onNavigate: (screen: ScreenId) => void }) {
  const { profile, buy, equip } = useGame();
  const toast = useToast();
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [rarity, setRarity] = useState<RarityFilter>('ALL');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [muted, setMuted] = useState(isMarketMuted);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const rotationWindow = marketWindow(now);
  const offers = useMemo(() => marketOffers(rotationWindow), [rotationWindow]);
  const offerStock = useMemo(() => {
    const map = new Map<string, number>();
    for (const offer of offers) map.set(offer.item.id, offer.stock);
    return map;
  }, [offers]);

  const needle = query.trim().toLowerCase();

  const items = useMemo(() => {
    const list = offers
      .map((offer) => offer.item)
      .filter((item) => category === 'ALL' || item.category === category)
      .filter((item) => rarity === 'ALL' || item.rarity === rarity)
      .filter(
        (item) =>
          !needle ||
          item.nameTH.toLowerCase().includes(needle) ||
          item.descTH.toLowerCase().includes(needle) ||
          item.id.toLowerCase().includes(needle),
      );
    return [...list].sort(
      (a, b) => RARITY_META[a.rarity].order - RARITY_META[b.rarity].order || a.price - b.price,
    );
  }, [offers, category, rarity, needle]);

  const counts = useMemo(() => {
    const base: Record<RarityFilter, number> = { ALL: 0, COMMON: 0, RARE: 0, EPIC: 0, MYTHIC: 0, LEGENDARY: 0 };
    for (const offer of offers) {
      const item = offer.item;
      if (category !== 'ALL' && item.category !== category) continue;
      if (
        needle &&
        !item.nameTH.toLowerCase().includes(needle) &&
        !item.descTH.toLowerCase().includes(needle) &&
        !item.id.toLowerCase().includes(needle)
      )
        continue;
      base.ALL += 1;
      base[item.rarity] += 1;
    }
    return base;
  }, [offers, category, needle]);

  const spotlight = useMemo(
    () =>
      [...offers]
        .map((offer) => offer.item)
        .sort((a, b) => RARITY_META[b.rarity].order - RARITY_META[a.rarity].order || b.price - a.price)
        .slice(0, 3),
    [offers],
  );

  if (!profile) return null;

  const ownedSet = new Set(profile.owned);
  const ownedCount = SHOP_ITEMS.filter((item) => item.price === 0 || ownedSet.has(item.id)).length;
  const active = activeId ? SHOP_ITEMS.find((item) => item.id === activeId) ?? null : null;
  const isOwned = (item: ShopItem) => item.price === 0 || ownedSet.has(item.id);
  const isEquipped = (item: ShopItem) => equippedValueFor(profile, item.category) === item.id;

  const stockLeft = (item: ShopItem): number | null => {
    const stock = offerStock.get(item.id);
    if (stock === undefined) return null;
    return Math.max(0, stock - soldCount(profile.marketSold, rotationWindow, item.id));
  };

  const remainingMs = nextMarketRefresh(now) - now;
  const remainingHours = Math.floor(remainingMs / 3_600_000);
  const remainingMinutes = Math.max(0, Math.floor((remainingMs % 3_600_000) / 60_000));
  const refreshLabel =
    remainingHours > 0 ? `${remainingHours} ชม. ${remainingMinutes} น.` : `${Math.max(1, remainingMinutes)} น.`;
  const activeLeft = active ? stockLeft(active) : null;
  const activeSoldOut = activeLeft !== null && activeLeft <= 0;

  const handleBuy = (item: ShopItem) => {
    if ((stockLeft(item) ?? 1) <= 0) {
      toast.push({ tone: 'error', title: 'ซื้อไม่สำเร็จ', description: 'ตลาดรอบนี้ขายของชิ้นนี้หมดแล้ว' });
      return;
    }
    const result = buy(item.id, offerStock.get(item.id));
    if (result.silent) return;
    if (result.ok) {
      playPurchase(item.rarity);
      toast.push({
        tone: 'success',
        title: `ซื้อ ${item.nameTH} สำเร็จ`,
        description: `${RARITY_META[item.rarity].labelTH} · อยู่ในคลังแล้ว กด “สวมใส่” เพื่อใช้ทันที`,
      });
    } else {
      toast.push({ tone: 'error', title: 'ซื้อไม่สำเร็จ', description: result.error });
    }
  };

  const handleEquip = (item: ShopItem) => {
    const result = equip(SLOT_FOR_CATEGORY[item.category], item.id);
    if (result.ok) {
      playRaritySlash(item.rarity);
      toast.push({ tone: 'success', title: `สวมใส่ ${item.nameTH} แล้ว` });
      setActiveId(null);
    } else {
      toast.push({ tone: 'error', title: 'สวมใส่ไม่สำเร็จ', description: result.error });
    }
  };

  const openDetail = (item: ShopItem) => {
    playRarityTap(item.rarity);
    playRarityCast(item.rarity);
    setActiveId(item.id);
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setMarketMuted(next);
    if (!next) playRarityTap('RARE');
  };

  return (
    <div className="market-shell space-y-6" data-dialog-open={active ? 'true' : undefined}>
      <section className="relative overflow-hidden rounded-[26px] border border-line bg-surface">
        <img
          src={MARKET_HERO}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-55"
          loading="eager"
          decoding="async"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(100deg,rgba(8,8,15,0.94),rgba(8,8,15,0.55)_52%,rgba(8,8,15,0.2)),radial-gradient(circle_at_85%_15%,rgba(240,192,74,0.22),transparent_46%)]" />
        <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div className="min-w-0">
            <p className="eyebrow">ตลาดวิญญาณ · ของหมุนเวียนทุกรอบ</p>
            <h1 className="display-2 mt-2 text-text">ยิ่งหายาก ยิ่งเจิดจ้า</h1>
            <p className="lede mt-2 max-w-[54ch]">
              ทุกรอบตลาดจะสุ่มของและจำนวนสต็อกขึ้นใหม่ ตัวละคร กรอบ ฉากหลัง ฉายา เอฟเฟกต์ และชุดเสียง
              ราคาสูงตามระดับความหายาก ของยิ่งหายาก จำนวนยิ่งน้อย
            </p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-void/60 px-2.5 py-1 text-[0.68rem] text-muted">
              <Icon name="clock" size={12} />
              ตลาดเปลี่ยนของในอีก {refreshLabel} · รอบนี้ {offers.length} ชิ้น
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CurrencyChip kind="stone" amount={profile.currencies.spiritStones} />
            <CurrencyChip kind="jade" amount={profile.currencies.imperialJade} />
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={!muted}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-void/60 px-3 py-1.5 text-[0.7rem] text-muted transition hover:text-text"
            >
              {muted ? 'เสียงปิด' : 'เสียงเปิด'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-void/60 px-3 py-1.5 text-[0.7rem] text-muted transition hover:text-text"
            >
              ไปจัดโปรไฟล์
            </button>
          </div>
        </div>
      </section>

      <BoostShelf />

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">ไฮไลต์ประจำร้าน</p>
            <h2 className="h-section mt-1">ของหายากที่ใครก็หมายตา</h2>
          </div>
          <p className="text-[0.72rem] text-faint">
            สะสมแล้ว {formatNumber(ownedCount)} จาก {formatNumber(SHOP_ITEMS.length)} ชิ้น
          </p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {spotlight.map((item) => {
            const meta = RARITY_META[item.rarity];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openDetail(item)}
                className="group relative overflow-hidden rounded-[20px] border bg-surface text-left transition hover:-translate-y-0.5"
                style={{ borderColor: meta.ring, boxShadow: `0 14px 36px -22px ${meta.glow}` }}
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <ShopItemPreview item={item} avatarId={profile.equipped.avatarId} />
                  <span className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
                  <span
                    className="absolute left-2 top-2 rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em]"
                    style={{ background: 'rgba(8,8,15,0.72)', color: meta.accent, border: `1px solid ${meta.ring}` }}
                  >
                    {meta.labelTH}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-2">
                  <span className="min-w-0 truncate text-[0.82rem] text-text">{item.nameTH}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[0.76rem]" style={{ color: meta.text }}>
                    <Icon name={item.currency === 'JADE' ? 'jade' : 'stone'} size={13} />
                    {priceLabel(item)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <SectionHeader
          eyebrow="ตลาดรวม"
          title="เลือกของให้เข้ากับสำนักของคุณ"
          description="กรองตามหมวดและระดับความหายาก ทุกชิ้นมีภาพ เอฟเฟกต์ และเสียงตามระดับของมัน"
          action={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-void/60 px-3 py-1 text-[0.7rem] text-muted">
              <Icon name="lock" size={12} />
              {formatNumber(items.length)} รายการ
            </span>
          }
        />

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="pointer-events-none absolute left-3 top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-faint"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.6-3.6" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ค้นหาชื่อไอเทมหรือคำอธิบาย…"
              aria-label="ค้นหาไอเทมในตลาด"
              className="w-full rounded-full border border-line bg-void/60 py-2 pl-9 pr-9 text-[0.8rem] text-text placeholder:text-faint focus:border-[color:var(--gold)]/60 focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="ล้างคำค้นหา"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-faint hover:text-text"
              >
                <Icon name="close" size={13} />
              </button>
            ) : null}
          </div>
        </div>

        <div className="scroll-thin -mx-4 mt-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <Segmented
            ariaLabel="หมวดไอเทมในตลาด"
            value={category}
            onChange={setCategory}
            options={SHOP_CATEGORIES.map((entry) => ({
              value: entry.id,
              label: entry.id === 'ALL' ? 'ทั้งหมด' : CATEGORY_LABEL[entry.id],
            }))}
            className="w-max min-w-full sm:min-w-0"
          />
        </div>

        <div className="scroll-thin -mx-4 mt-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <div className="flex w-max gap-2">
            {(['ALL', ...RARITY_ORDER] as RarityFilter[]).map((key) => {
              const meta = key === 'ALL' ? null : RARITY_META[key];
              const selected = rarity === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setRarity(key);
                    if (key !== 'ALL') playRarityTap(key);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.72rem] transition',
                    selected ? 'bg-white/10 text-text' : 'border-line bg-void/50 text-muted hover:text-text',
                  )}
                  style={
                    meta
                      ? {
                          borderColor: selected ? meta.ring : 'rgba(255,255,255,0.10)',
                          color: selected ? meta.text : undefined,
                        }
                      : undefined
                  }
                >
                  {meta ? <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.accent }} /> : null}
                  {key === 'ALL' ? 'ทุกระดับ' : meta?.labelTH}
                  <span className="text-[0.64rem] text-faint">{counts[key]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="panel mt-4">
            <EmptyState title="ยังไม่มีของในหมวดนี้" description="ลองเลือกหมวดหรือระดับความหายากอื่นดู" />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => {
              const meta = RARITY_META[item.rarity];
              const owned = isOwned(item);
              const equipped = isEquipped(item);
              const left = stockLeft(item);
              const soldOut = left !== null && left <= 0;
              return (
                <article
                  key={item.id}
                  data-rarity={item.rarity}
                  className="market-card group relative flex flex-col overflow-hidden rounded-[18px] border bg-surface"
                  style={{ borderColor: owned ? 'rgba(255,255,255,0.12)' : meta.ring, boxShadow: `0 12px 30px -24px ${meta.glow}` }}
                >
                  <button type="button" onClick={() => openDetail(item)} className="relative aspect-square w-full overflow-hidden" aria-label={`ดูรายละเอียด ${item.nameTH}`}>
                    <ShopItemPreview item={item} avatarId={profile.equipped.avatarId} />
                    <span className="absolute inset-0 bg-gradient-to-t from-[#0b0b13]/85 via-transparent to-transparent" />
                    <span
                      className="absolute left-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-[0.1em]"
                      style={{ background: 'rgba(8,8,15,0.7)', color: meta.accent, border: `1px solid ${meta.ring}` }}
                    >
                      {meta.labelTH}
                    </span>
                    {equipped ? (
                      <span className="absolute right-1.5 top-1.5 rounded-full border border-jade/40 bg-jade/15 px-1.5 py-0.5 text-[0.55rem] text-jade">
                        ใช้อยู่
                      </span>
                    ) : owned ? (
                      <span className="absolute right-1.5 top-1.5 rounded-full border border-line bg-void/70 px-1.5 py-0.5 text-[0.55rem] text-muted">
                        มีแล้ว
                      </span>
                    ) : null}
                  </button>
                  <div className="flex flex-1 flex-col gap-2 p-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[0.8rem] text-text">{item.nameTH}</p>
                      <p className="mt-0.5 line-clamp-2 text-[0.62rem] leading-snug text-faint">{item.descTH}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2">
                      <span className="inline-flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 text-[0.72rem]" style={{ color: meta.text }}>
                          <Icon name={item.currency === 'JADE' ? 'jade' : 'stone'} size={12} />
                          {priceLabel(item)}
                        </span>
                        {left !== null ? (
                          <span className={cn('text-[0.6rem]', soldOut ? 'text-danger' : 'text-faint')}>
                            {soldOut ? 'หมดแล้ว' : `เหลือ ${left}`}
                          </span>
                        ) : null}
                      </span>
                      {owned ? (
                        <Button size="sm" variant={equipped ? 'ghost' : 'secondary'} disabled={equipped} onClick={() => handleEquip(item)}>
                          {equipped ? 'ใช้อยู่' : 'สวมใส่'}
                        </Button>
                      ) : (
                        <Button size="sm" disabled={soldOut} onClick={() => handleBuy(item)}>
                          {soldOut ? 'หมดแล้ว' : 'ซื้อ'}
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-center text-[0.68rem] text-faint">
        ราคาเรียงตามระดับ: ทั่วไป 320–900 หิน · หายาก 1,400–2,900 หิน · มหากาพย์ 3,600–6,800 หิน · ในตำนาน 9–15 หยก · ตำนานสูงสุด 24–36 หยก
      </p>

      {active ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#05050b]/80 p-4" role="dialog" aria-modal="true" aria-label={active.nameTH}>
          <button type="button" aria-label="ปิด" className="absolute inset-0 cursor-default" onClick={() => setActiveId(null)} />
          <div
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-[24px] border bg-surface shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]"
            style={{ borderColor: RARITY_META[active.rarity].ring }}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <ShopItemPreview item={active} avatarId={profile.equipped.avatarId} size="modal" />
              <span className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />
              <span
                className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em]"
                style={{
                  background: 'rgba(8,8,15,0.78)',
                  color: RARITY_META[active.rarity].accent,
                  border: `1px solid ${RARITY_META[active.rarity].ring}`,
                }}
              >
                {RARITY_META[active.rarity].labelTH} · {CATEGORY_LABEL[active.category]}
              </span>
              <button
                type="button"
                onClick={() => setActiveId(null)}
                className="absolute right-3 top-3 rounded-full border border-line bg-void/70 px-2.5 py-1 text-[0.68rem] text-muted hover:text-text"
              >
                ปิด
              </button>
            </div>
            <div className="space-y-3 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="h-section text-text">{active.nameTH}</h3>
                  <p className="mt-1 text-[0.76rem] leading-relaxed text-muted">{active.descTH}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-void/60 px-2.5 py-1 text-[0.78rem] text-text">
                  <Icon name={active.currency === 'JADE' ? 'jade' : 'stone'} size={14} />
                  {priceLabel(active)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => (active.category === 'SFX' ? playRarityCast(active.rarity) : playRaritySlash(active.rarity))}
                >
                  ลองเอฟเฟกต์ / เสียง
                </Button>
                {isOwned(active) ? (
                  <Button size="sm" disabled={isEquipped(active)} onClick={() => handleEquip(active)}>
                    {isEquipped(active) ? 'กำลังใช้อยู่' : 'สวมใส่ทันที'}
                  </Button>
                ) : (
                  <Button size="sm" disabled={activeSoldOut} onClick={() => handleBuy(active)}>
                    {activeSoldOut
                      ? 'หมดแล้วในรอบนี้'
                      : `ซื้อในราคา ${priceLabel(active)} ${active.currency === 'JADE' ? 'หยก' : 'หิน'}`}
                  </Button>
                )}
              </div>
              {activeLeft !== null ? (
                <p className="text-[0.66rem] text-faint">
                  {activeSoldOut ? 'ตลาดรอบนี้ขายของชิ้นนี้หมดแล้ว' : `เหลืออีก ${activeLeft} ชิ้นในรอบนี้`}
                </p>
              ) : null}
              <p className="text-[0.66rem] text-faint">ระดับ {RARITY_META[active.rarity].labelTH} · {RARITY_META[active.rarity].priceHint}</p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
