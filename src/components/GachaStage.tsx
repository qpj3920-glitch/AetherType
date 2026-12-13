import { useEffect, useRef, useState } from 'react';
import { ShopItemPreview } from './ShopItemPreview';
import { RARITY_META } from '../lib/market';
import { bestRarity, type GachaDraw } from '../lib/gacha';
import { playRarityCast, playRarityTap } from '../lib/uiSound';
import { formatNumber } from '../lib/format';

type Phase = 'idle' | 'charge' | 'burst' | 'reveal';

export function GachaStage({
  draws,
  avatarId = '',
  onSettled,
}: {
  draws: GachaDraw[] | null;
  avatarId?: string;
  onSettled?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [revealed, setRevealed] = useState(0);
  const timers = useRef<number[]>([]);
  const settledRef = useRef(onSettled);

  useEffect(() => {
    settledRef.current = onSettled;
  }, [onSettled]);

  useEffect(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    if (!draws || draws.length === 0) {
      setPhase('idle');
      setRevealed(0);
      return;
    }
    const best = bestRarity(draws);
    setPhase('charge');
    setRevealed(0);

    timers.current.push(
      window.setTimeout(() => {
        setPhase('burst');
        playRarityCast(best);
      }, 850),
      window.setTimeout(() => {
        setPhase('reveal');
        setRevealed(1);
      }, 1500),
    );

    for (let index = 1; index < draws.length; index += 1) {
      timers.current.push(
        window.setTimeout(() => {
          setRevealed(index + 1);
          playRarityTap(draws[index].item.rarity);
        }, 1500 + index * 170),
      );
    }
    timers.current.push(
      window.setTimeout(() => settledRef.current?.(), 1500 + draws.length * 170 + 200),
    );

    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
  }, [draws]);

  const skip = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setPhase('reveal');
    setRevealed(draws?.length ?? 0);
    if (draws) playRarityCast(bestRarity(draws));
    onSettled?.();
  };

  const top = draws ? bestRarity(draws) : 'COMMON';
  const meta = RARITY_META[top];

  return (
    <div
      className="gacha-stage"
      data-phase={phase}
      data-rarity={top}
      style={{ ['--gacha-accent' as string]: meta.accent, ['--gacha-glow' as string]: meta.glow }}
    >
      <span className="gacha-wash" aria-hidden="true" />

      {phase === 'idle' ? (
        <div className="gacha-idle">
          <span className="gacha-orb" aria-hidden="true" />
          <p className="mt-6 text-sm text-muted">กดสุ่มเพื่อเปิดผนึกไอเทมจากวงล้อลมปราณ</p>
        </div>
      ) : null}

      {phase === 'charge' ? (
        <div className="gacha-charge" role="status" aria-live="polite">
          <span className="gacha-orb" aria-hidden="true" />
          <span className="gacha-ring" aria-hidden="true" />
          <span className="gacha-ring gacha-ring--late" aria-hidden="true" />
          <p className="mt-8 text-sm tracking-[0.3em] text-white/80">กำลังเปิดผนึก…</p>
        </div>
      ) : null}

      {phase === 'burst' ? (
        <div className="gacha-burst" aria-hidden="true">
          <span className="gacha-burst__flash" />
          <span className="gacha-burst__shock" />
        </div>
      ) : null}

      {phase === 'reveal' && draws ? (
        <div className="gacha-reveal">
          <p className="gacha-reveal__title" style={{ color: meta.text }}>
            {meta.labelTH}
          </p>
          <div className={`gacha-grid ${draws.length > 1 ? 'gacha-grid--many' : ''}`}>
            {draws.slice(0, revealed).map((draw, index) => {
              const itemMeta = RARITY_META[draw.item.rarity];
              return (
                <article
                  key={`${draw.item.id}-${index}`}
                  className="gacha-card"
                  data-rarity={draw.item.rarity}
                  style={{ borderColor: itemMeta.ring, boxShadow: `0 18px 46px -22px ${itemMeta.glow}` }}
                >
                  <div className="gacha-card__art">
                    <ShopItemPreview item={draw.item} avatarId={avatarId} />
                  </div>
                  <div className="gacha-card__body">
                    <p className="truncate text-[0.78rem] text-text">{draw.item.nameTH}</p>
                    <p className="text-[0.65rem] uppercase tracking-[0.14em]" style={{ color: itemMeta.accent }}>
                      {itemMeta.labelTH}
                    </p>
                    {draw.duplicate ? (
                      <p className="text-[0.65rem] text-muted">ซ้ำ · คืน {formatNumber(draw.refund)} หิน</p>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : null}

      {(phase === 'charge' || phase === 'burst') && draws ? (
        <button type="button" className="gacha-skip" onClick={skip}>
          ข้ามแอนิเมชัน
        </button>
      ) : null}
    </div>
  );
}
