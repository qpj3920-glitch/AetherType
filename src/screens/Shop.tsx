import { useMemo, useState } from 'react';
import { Button } from '../components/Button';
import { CurrencyChip, EmptyState, SectionHeader, Segmented } from '../components/primitives';
import { Icon } from '../components/Icon';
import { ShopItemPreview } from '../components/ShopItemPreview';
import { useToast } from '../components/Toast';
import { cn } from '../lib/cn';
import { equippedValueFor, SLOT_FOR_CATEGORY } from '../lib/equipped';
import { formatNumber } from '../lib/format';
import { PURCHASABLE_ITEMS, RARITY_LABELS, SHOP_CATEGORIES, SHOP_ITEMS } from '../lib/shop';
import { useGame } from '../state/GameContext';
import type { ScreenId, ShopCategory, ShopItem } from '../types';

type Filter = ShopCategory | 'ALL';

const CATEGORY_LABEL: Record<ShopCategory, string> = {
  AVATAR: 'อวาตาร์',
  FRAME: 'กรอบ',
  BANNER: 'แบนเนอร์',
  TITLE: 'ฉายา',
  VFX: 'เอฟเฟกต์',
  SFX: 'เสียง',
};

const RARITY_STYLE: Record<ShopItem['rarity'], string> = {
  COMMON: 'border-line-2/70 text-faint',
  RARE: 'border-[#4f8cff]/35 text-[#8fb6ff]',
  EPIC: 'border-violet/35 text-violet',
  MYTHIC: 'border-gold/40 text-gold',
};

export function Shop({ onNavigate }: { onNavigate: (screen: ScreenId) => void }) {
  const { profile, buy, equip } = useGame();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>('ALL');

  const items = useMemo(() => {
    const list = filter === 'ALL' ? PURCHASABLE_ITEMS : PURCHASABLE_ITEMS.filter((item) => item.category === filter);
    return [...list].sort((a, b) => {
      const rating = ['COMMON', 'RARE', 'EPIC', 'MYTHIC'];
      return rating.indexOf(a.rarity) - rating.indexOf(b.rarity) || a.price - b.price;
    });
  }, [filter]);

  if (!profile) return null;

  const ownedSet = new Set(profile.owned);
  const ownedCount = SHOP_ITEMS.filter((item) => item.price === 0 || ownedSet.has(item.id)).length;

  const handleBuy = (item: ShopItem) => {
    const result = buy(item.id);
    if (result.ok) {
      toast.push({
        tone: 'success',
        title: `ซื้อ ${item.nameTH} สำเร็จ`,
        description: 'ไอเทมอยู่ในคลังแล้ว กด “สวมใส่” เพื่อใช้ทันที',
      });
    } else {
      toast.push({ tone: 'error', title: 'ซื้อไม่สำเร็จ', description: result.error });
    }
  };

  const handleEquip = (item: ShopItem) => {
    const slot = SLOT_FOR_CATEGORY[item.category];
    const result = equip(slot, item.id);
    if (result.ok) {
      toast.push({ tone: 'success', title: `สวมใส่ ${item.nameTH} แล้ว` });
    } else {
      toast.push({ tone: 'error', title: 'สวมใส่ไม่สำเร็จ', description: result.error });
    }
  };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[26px] border border-line bg-surface">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(233,201,127,0.16),transparent_46%),radial-gradient(circle_at_8%_90%,rgba(94,227,179,0.12),transparent_44%)]"
        />
        <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <div className="min-w-0">
            <p className="eyebrow">ตลาดวิญญาณ · รอบใหม่ทุกเที่ยงคืน</p>
            <h1 className="display-2 mt-2 text-text">ของดีมีไว้ครอบครอง</h1>
            <p className="lede mt-2 max-w-[52ch]">
              หินวิญญาณได้จากทุกการต่อสู้ หยกจักรพรรดิได้จากภารกิจรายวันเท่านั้น
              ซื้อแล้วสวมใส่ได้ทันทีโดยไม่ต้องออกจากร้าน
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CurrencyChip kind="stone" amount={profile.currencies.spiritStones} />
            <CurrencyChip kind="jade" amount={profile.currencies.imperialJade} />
          </div>
        </div>
      </section>

      <section>
        <SectionHeader
          eyebrow="คลังสะสม"
          title="ไอเทมทั้งหมดในร้าน"
          description={`สะสมแล้ว ${formatNumber(ownedCount)} จาก ${formatNumber(SHOP_ITEMS.length)} ชิ้น · แสดงเฉพาะไอเทมที่ต้องปลดล็อก`}
          action={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-void/60 px-3 py-1 text-[0.7rem] text-muted">
              <Icon name="lock" size={12} />
              {formatNumber(items.length)} รายการ
            </span>
          }
        />

        <div className="scroll-thin -mx-4 mt-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <Segmented
            ariaLabel="หมวดไอเทมในร้าน"
            value={filter}
            onChange={setFilter}
            options={SHOP_CATEGORIES.map((category) => ({ value: category.id, label: category.label }))}
            className="w-max min-w-full sm:min-w-0"
          />
        </div>

        {items.length === 0 ? (
          <div className="panel mt-4">
            <EmptyState
              icon="shop"
              title="หมวดนี้ยังว่างอยู่"
              description="ยังไม่มีไอเทมในหมวดที่เลือก ลองดูหมวดอื่นหรือกลับไปเลือกทั้งหมด"
              action={
                <Button variant="secondary" size="sm" onClick={() => setFilter('ALL')}>
                  ดูไอเทมทั้งหมด
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => {
              const owned = ownedSet.has(item.id);
              const current = owned && equippedValueFor(profile, item.category) === item.id;
              const balance =
                item.currency === 'JADE' ? profile.currencies.imperialJade : profile.currencies.spiritStones;
              const affordable = balance >= item.price;
              const missing = Math.max(0, item.price - balance);

              return (
                <article
                  key={item.id}
                  className={cn(
                    'group flex flex-col overflow-hidden rounded-2xl border bg-surface/70 transition duration-200',
                    current ? 'border-jade/50' : 'border-line hover:border-line-2',
                  )}
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ShopItemPreview
                      item={item}
                      avatarId={profile.equipped.avatarId}
                      frameId={profile.equipped.frameId}
                    />
                    <span
                      className={cn(
                        'absolute left-2 top-2 rounded-full border bg-black/55 px-2 py-0.5 text-[0.58rem] tracking-[0.1em] backdrop-blur',
                        RARITY_STYLE[item.rarity],
                      )}
                    >
                      {RARITY_LABELS[item.rarity]}
                    </span>
                    {current ? (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-jade px-2 py-0.5 text-[0.58rem] font-medium text-void">
                        <Icon name="check" size={10} strokeWidth={2.6} />
                        ใช้อยู่
                      </span>
                    ) : owned ? (
                      <span className="absolute right-2 top-2 rounded-full border border-jade/40 bg-black/60 px-2 py-0.5 text-[0.58rem] text-jade backdrop-blur">
                        มีแล้ว
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-1 flex-col p-3">
                    <h3 className="truncate text-[0.82rem] text-text">{item.nameTH}</h3>
                    <p className="mt-1 text-[0.66rem] leading-relaxed text-faint">{item.descTH}</p>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.68rem]',
                          item.currency === 'JADE'
                            ? 'border-gold/30 bg-gold/5 text-gold'
                            : 'border-jade/25 bg-jade/5 text-jade',
                        )}
                      >
                        <Icon name={item.currency === 'JADE' ? 'jade' : 'stone'} size={12} />
                        <span className="num">{formatNumber(item.price)}</span>
                      </span>
                      <span className="text-[0.6rem] text-faint">{CATEGORY_LABEL[item.category]}</span>
                    </div>

                    <div className="mt-2.5">
                      {current ? (
                        <span className="inline-flex min-h-10 w-full items-center justify-center rounded-full border border-jade/30 text-[0.72rem] text-jade">
                          สวมใส่อยู่
                        </span>
                      ) : owned ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full rounded-full"
                          onClick={() => handleEquip(item)}
                          disabled={!SLOT_FOR_CATEGORY[item.category]}
                        >
                          สวมใส่
                        </Button>
                      ) : (
                        <Button
                          variant={affordable ? 'primary' : 'secondary'}
                          size="sm"
                          className="w-full rounded-full"
                          onClick={() => handleBuy(item)}
                          disabled={!affordable}
                          title={affordable ? undefined : `ขาดอีก ${formatNumber(missing)}`}
                        >
                          {affordable
                            ? 'ซื้อ'
                            : `ขาดอีก ${formatNumber(missing)} ${item.currency === 'JADE' ? 'หยก' : 'หิน'}`}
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

      <section className="panel grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <div>
          <p className="eyebrow">ทางได้มาซึ่งหยก</p>
          <h2 className="h-sub mt-1">ทำภารกิจรายวันให้ครบ 3 ข้อ</h2>
          <p className="mt-1.5 text-[0.78rem] leading-relaxed text-muted">
            หยกจักรพรรดิไม่ได้ดรอปจากการต่อสู้ — มีเพียงภารกิจรายวันเท่านั้นที่มอบให้
            และรีเซ็ตทุกเที่ยงคืนตามเวลาท้องถิ่นของคุณ
          </p>
        </div>
        <div className="flex flex-col items-start justify-center gap-2 sm:items-end">
          <Button variant="gold" size="sm" onClick={() => onNavigate('quests')}>
            <Icon name="quest" size={15} />
            ไปที่ภารกิจรายวัน
          </Button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-[0.72rem] text-jade transition hover:text-[#8ff2d1]"
          >
            จัดการไอเทมที่สะสมไว้ →
          </button>
        </div>
      </section>
    </div>
  );
}
