import { useState } from 'react';
import { Button } from '../components/Button';
import { CurrencyChip, SectionHeader } from '../components/primitives';
import { GachaStage } from '../components/GachaStage';
import { useToast } from '../components/Toast';
import { useGame } from '../state/GameContext';
import { formatNumber } from '../lib/format';
import {
  DUPLICATE_REFUND,
  GACHA_ODDS,
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  oddsPercent,
  type GachaDraw,
} from '../lib/gacha';
import { RARITY_META } from '../lib/market';
import type { ScreenId } from '../types';

export function Gacha({ onNavigate }: { onNavigate: (screen: ScreenId) => void }) {
  const { profile, pullGacha } = useGame();
  const toast = useToast();
  const [draws, setDraws] = useState<GachaDraw[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<GachaDraw[]>([]);

  if (!profile) return null;

  const pull = (count: 1 | 10) => {
    const result = pullGacha(count);
    if (!result.ok || !result.draws) {
      toast.push({ tone: 'error', title: 'สุ่มไม่สำเร็จ', description: result.error });
      return;
    }
    setBusy(true);
    setDraws(result.draws);
    setHistory((previous) => [...result.draws!, ...previous].slice(0, 20));
  };

  return (
    <div className="market-shell mx-auto w-full max-w-5xl px-4 pb-24 pt-5 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">ตลาดมืด · วงล้อลมปราณ</p>
          <h1 className="display-2 mt-1.5 text-text">กาชาไอเทม</h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            สุ่มไอเทมจากตลาดทั้งร้าน ยิ่งหายากยิ่งเปล่งแสงแรง ไอเทมที่ซ้ำจะถูกแปลงเป็นหินวิญญาณคืนให้
          </p>
        </div>
        <CurrencyChip kind="stone" amount={profile.currencies.spiritStones} />
      </div>

      <div className="mt-5">
        <GachaStage draws={draws} avatarId={profile.equipped.avatarId} onSettled={() => setBusy(false)} />
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <Button variant="secondary" className="w-full whitespace-normal leading-tight" disabled={busy} onClick={() => pull(1)}>
          สุ่ม 1 ครั้ง · {formatNumber(GACHA_SINGLE_COST)} หิน
        </Button>
        <Button variant="primary" className="w-full whitespace-normal leading-tight" disabled={busy} onClick={() => pull(10)}>
          สุ่ม 10 ครั้ง · {formatNumber(GACHA_TEN_COST)} หิน
        </Button>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-[1.1fr_1fr]">
        <div className="panel p-4 sm:p-5">
          <SectionHeader eyebrow="โอกาสออก" title="อัตราตามระดับความหายาก" />
          <ul className="mt-3 space-y-2">
            {GACHA_ODDS.map((entry) => {
              const meta = RARITY_META[entry.rarity];
              return (
                <li
                  key={entry.rarity}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-line/70 bg-void/40 px-3 py-2"
                >
                  <span className="flex items-center gap-2 text-sm" style={{ color: meta.text }}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: meta.accent }} />
                    {meta.labelTH}
                  </span>
                  <span className="flex items-center gap-4 text-[0.72rem] text-muted">
                    <span>{oddsPercent(entry.rarity).toFixed(1)}%</span>
                    <span>ซ้ำคืน {formatNumber(DUPLICATE_REFUND[entry.rarity])} หิน</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[0.72rem] text-faint">
            สุ่ม 10 ครั้งรับประกันอย่างน้อย 1 ไอเทมระดับหายากขึ้นไป
          </p>
        </div>

        <div className="panel p-4 sm:p-5">
          <SectionHeader eyebrow="บันทึกรอบนี้" title="ผลล่าสุด" />
          {history.length === 0 ? (
            <p className="mt-3 text-sm text-muted">ยังไม่มีการสุ่มในรอบนี้</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {history.map((draw, index) => {
                const meta = RARITY_META[draw.item.rarity];
                return (
                  <li
                    key={`${draw.item.id}-${index}`}
                    className="rounded-full border px-2.5 py-1 text-[0.7rem]"
                    style={{ borderColor: meta.ring, color: meta.text }}
                  >
                    {draw.item.nameTH}
                  </li>
                );
              })}
            </ul>
          )}
          <Button variant="ghost" className="mt-4 w-full" onClick={() => onNavigate('shop')}>
            ไปดูตลาดทั้งหมด
          </Button>
        </div>
      </section>
    </div>
  );
}
