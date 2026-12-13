import { useEffect, useState } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { useToast } from './Toast';
import {
  BOOST_ITEMS,
  BOOST_MAP,
  boostStatus,
  canBuyBoost,
  formatCooldown,
  type BoostItem,
} from '../lib/boosts';
import { formatNumber } from '../lib/format';
import { playPurchase } from '../lib/uiSound';
import { useGame } from '../state/GameContext';

function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

export function BoostShelf() {
  const { profile, buyBoost } = useGame();
  const toast = useToast();
  const boosts = profile?.boosts;
  const hasCooldown =
    !!profile && BOOST_ITEMS.some((item) => boostStatus(boosts, item, Date.now()).cooldownLeftMs > 0);
  const now = useNow(hasCooldown);

  if (!profile) return null;
  const active = boosts?.active && boosts.active.battlesLeft > 0 ? boosts.active : null;
  const activeItem = active ? BOOST_MAP[active.itemId] : null;

  const handleBuy = (item: BoostItem) => {
    const result = buyBoost(item.id);
    if (result.silent) return;
    if (result.ok) {
      playPurchase('RARE');
      toast.push({
        tone: 'success',
        title: `ใช้ ${item.nameTH} แล้ว`,
        description: `EXP ×${item.multiplier} ในการต่อสู้ ${item.battles} รอบถัดไป`,
      });
    } else {
      toast.push({ tone: 'error', title: 'ซื้อไม่สำเร็จ', description: result.error });
    }
  };

  return (
    <section aria-labelledby="boost-shelf-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">ไอเทมสิ้นเปลือง · ซื้อซ้ำได้แบบจำกัด</p>
          <h2 id="boost-shelf-title" className="h-section mt-1">
            ยาบูสต์ EXP
          </h2>
        </div>
        {active && activeItem ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-jade/40 bg-jade/10 px-3 py-1 text-[0.72rem] text-jade">
            <Icon name="bolt" size={13} />
            {activeItem.nameTH} ทำงานอยู่ · EXP ×{active.multiplier} · เหลือ {active.battlesLeft} รอบ
          </span>
        ) : (
          <span className="text-[0.72rem] text-faint">ยังไม่มีบูสต์ที่ทำงานอยู่</span>
        )}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {BOOST_ITEMS.map((item) => {
          const status = boostStatus(boosts, item, now);
          const check = canBuyBoost(profile, item, now);
          const blockedByQuota = status.remainingToday <= 0;
          const label = blockedByQuota
            ? 'ครบโควตาวันนี้'
            : status.cooldownLeftMs > 0
              ? `คูลดาวน์ ${formatCooldown(status.cooldownLeftMs)}`
              : `ซื้อ ${formatNumber(item.price)} ${item.currency === 'JADE' ? 'หยก' : 'หิน'}`;
          return (
            <article
              key={item.id}
              className="flex flex-col gap-3 rounded-[20px] border bg-surface p-4"
              style={{ borderColor: `${item.accent}66`, boxShadow: `0 14px 36px -24px ${item.accent}` }}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2 text-[0.95rem] text-text">
                    <Icon name="flame" size={16} />
                    {item.nameTH}
                  </h3>
                  <p className="mt-1 text-[0.76rem] leading-relaxed text-muted">{item.descTH}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-[0.8rem]" style={{ color: item.accent }}>
                  <Icon name={item.currency === 'JADE' ? 'jade' : 'stone'} size={14} />
                  {formatNumber(item.price)}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-2 gap-y-3 text-[0.68rem] text-faint sm:grid-cols-3">
                <div className="flex flex-col gap-2.5 leading-normal">
                  <dt>วันนี้</dt>
                  <dd className="text-[0.8rem] text-text">
                    {status.usedToday}/{item.dailyLimit}
                  </dd>
                </div>
                <div className="flex flex-col gap-2.5 leading-normal">
                  <dt>คูลดาวน์</dt>
                  <dd className="text-[0.8rem] text-text">{Math.round(item.cooldownMs / 60_000)} นาที</dd>
                </div>
                <div className="flex flex-col gap-2.5 leading-normal">
                  <dt>สะสมสูงสุด</dt>
                  <dd className="text-[0.8rem] text-text">{item.maxStack} รอบ</dd>
                </div>
              </dl>
              <Button size="sm" disabled={!check.ok && (blockedByQuota || status.cooldownLeftMs > 0)} onClick={() => handleBuy(item)}>
                {label}
              </Button>
              {!check.ok && !blockedByQuota && status.cooldownLeftMs <= 0 ? (
                <p className="text-[0.7rem] text-coral">{check.error}</p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
