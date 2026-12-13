import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ShopItemPreview } from './ShopItemPreview';
import { RARITY_META } from '../lib/market';
import { bestRarity, type GachaDraw } from '../lib/gacha';
import { playRarityCast, playRarityTap } from '../lib/uiSound';
import { formatNumber } from '../lib/format';
import type { Rarity } from '../lib/market';

type Phase = 'idle' | 'charge' | 'strike' | 'reveal';

interface OpeningStyle {
  style: 'ink' | 'jade' | 'storm' | 'flame' | 'void';
  label: string;
  charge: number;
  strike: number;
  particles: number;
  rings: number;
  kicker: string;
}

// Each rarity opens with its own sequence: duration, particle count, ring count and a
// distinct motion style, so a legendary pull never looks like a common one.
const OPENING: Record<Rarity, OpeningStyle> = {
  COMMON: { style: 'ink', label: 'ผนึกหมึก', charge: 700, strike: 460, particles: 8, rings: 1, kicker: 'หมึกจางค่อย ๆ ซึม' },
  RARE: { style: 'jade', label: 'วงหยก', charge: 950, strike: 500, particles: 16, rings: 2, kicker: 'หยกเรืองแสงหมุนวน' },
  EPIC: { style: 'storm', label: 'ฟ้าผ่า', charge: 1200, strike: 540, particles: 24, rings: 3, kicker: 'สายฟ้าฉีกผนึก' },
  MYTHIC: { style: 'flame', label: 'เปลวหงส์', charge: 1450, strike: 580, particles: 32, rings: 4, kicker: 'เปลวหงส์พวยพุ่ง' },
  LEGENDARY: { style: 'void', label: 'ฟ้าแตก', charge: 1750, strike: 640, particles: 44, rings: 5, kicker: 'ท้องฟ้าแตกเป็นเสี่ยง' },
};

// A full-screen scene behind every opening, so each rarity plays like its own clip.
const SCENE: Record<OpeningStyle['style'], string> = {
  ink: 'banner-library',
  jade: 'banner-jade-palace',
  storm: 'banner-snow-peak',
  flame: 'banner-phoenix-temple',
  void: 'banner-star-sea',
};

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

  const top: Rarity = draws && draws.length ? bestRarity(draws) : 'COMMON';
  const meta = RARITY_META[top];
  const opening = OPENING[top];

  const settle = useCallback(() => {
    settledRef.current?.();
  }, []);

  useEffect(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    if (!draws || draws.length === 0) {
      setPhase('idle');
      setRevealed(0);
      return;
    }
    const best = bestRarity(draws);
    const timing = OPENING[best];
    const revealAt = timing.charge + timing.strike;
    const step = draws.length > 1 ? 130 : 0;

    setPhase('charge');
    setRevealed(0);
    timers.current.push(
      window.setTimeout(() => {
        setPhase('strike');
        playRarityCast(best);
      }, timing.charge),
      window.setTimeout(() => {
        setPhase('reveal');
        setRevealed(1);
      }, revealAt),
    );

    for (let index = 1; index < draws.length; index += 1) {
      timers.current.push(
        window.setTimeout(() => {
          setRevealed(index + 1);
          playRarityTap(draws[index].item.rarity);
        }, revealAt + index * step),
      );
    }
    timers.current.push(
      window.setTimeout(() => settledRef.current?.(), revealAt + draws.length * step + 220),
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
    settle();
  };

  const particles = useMemo(
    () =>
      Array.from({ length: opening.particles }, (_, index) => ({
        angle: (360 / opening.particles) * index,
        delay: (index % 8) * 0.06,
        scale: 0.6 + (index % 5) * 0.16,
      })),
    [opening.particles],
  );

  const tokens = useMemo(
    () => Array.from({ length: opening.rings }, (_, index) => index),
    [opening.rings],
  );

  return (
    <div
      className="gacha-stage"
      data-phase={phase}
      data-rarity={top}
      data-style={opening.style}
      style={{ ['--gacha-accent' as string]: meta.accent, ['--gacha-glow' as string]: meta.glow }}
      onClick={phase === 'charge' || phase === 'strike' ? skip : undefined}
    >
      <span className="gacha-wash" aria-hidden="true" />
      <span className="gacha-veil" aria-hidden="true" />

      {phase !== 'idle' ? (
        <div className="gacha-scene" aria-hidden="true">
          <img src={`/art/banners/${SCENE[opening.style]}.jpg`} alt="" />
          <span className="gacha-scene__grade" />
        </div>
      ) : null}

      {phase === 'idle' ? (
        <div className="gacha-idle">
          <span className="gacha-orb" aria-hidden="true" />
          <p className="mt-6 text-sm text-muted">กดสุ่มเพื่อเปิดผนึกไอเทมจากวงล้อลมปราณ</p>
          <p className="mt-1 text-[0.66rem] uppercase tracking-[0.22em] text-faint">
            ทั่วไป · หายาก · มหากาพย์ · ตำนาน · ตำนานสูงสุด
          </p>
        </div>
      ) : null}

      {phase === 'charge' || phase === 'strike' ? (
        <div className="gacha-ritual" role="status" aria-live="polite">
          <div className="gacha-portal" aria-hidden="true">
            {tokens.map((token) => (
              <span key={token} className="gacha-ring" style={{ ['--ring' as string]: token }} />
            ))}
            {particles.map((particle, index) => (
              <span
                key={index}
                className="gacha-shard"
                style={
                  {
                    '--a': `${particle.angle}deg`,
                    '--delay': `${particle.delay}s`,
                    '--scale': particle.scale,
                  } as CSSProperties
                }
              />
            ))}
            <span className="gacha-core" />
          </div>
          <p className="gacha-kicker">{phase === 'strike' ? 'เปิดผนึก!' : opening.kicker}</p>
          <p className="mt-1 text-[0.66rem] uppercase tracking-[0.24em] text-white/55">
            {opening.label}
          </p>
        </div>
      ) : null}

      {phase === 'strike' ? (
        <div className="gacha-burst" aria-hidden="true">
          <span className="gacha-burst__flash" />
          <span className="gacha-burst__shock" />
          <span className="gacha-burst__beam" />
        </div>
      ) : null}

      {phase === 'strike' ? (
        <div className="gacha-word" aria-hidden="true">
          <span>{meta.labelTH}</span>
        </div>
      ) : null}

      {phase === 'reveal' && draws ? (
        <div className="gacha-reveal">
          <p className="gacha-reveal__title" style={{ color: meta.text }}>
            {meta.labelTH} · {opening.label}
          </p>
          <div className={`gacha-grid ${draws.length > 1 ? 'gacha-grid--many' : ''}`}>
            {draws.slice(0, revealed).map((draw, index) => {
              const itemMeta = RARITY_META[draw.item.rarity];
              return (
                <article
                  key={`${draw.item.id}-${index}`}
                  className={`gacha-card ${draws.length === 1 ? 'gacha-card--hero' : ''}`}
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

      {phase === 'charge' || phase === 'strike' ? (
        <button
          type="button"
          className="gacha-skip"
          onClick={(event) => {
            event.stopPropagation();
            skip();
          }}
        >
          ข้ามแอนิเมชัน
        </button>
      ) : null}
    </div>
  );
}
