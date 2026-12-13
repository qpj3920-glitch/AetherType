import { useEffect, useState } from 'react';
import { cn } from '../lib/cn';
import { avatarFor } from '../lib/gameData';
import { RARITY_META } from '../lib/market';
import { SHOP_ITEM_MAP } from '../lib/shop';

export function Avatar({
  avatarId,
  frameId = 'frame-bamboo',
  size = 64,
  className,
  decorative = false,
}: {
  avatarId: string;
  frameId?: string;
  size?: number;
  className?: string;
  decorative?: boolean;
}) {
  const avatar = avatarFor(avatarId);
  const frameItem = SHOP_ITEM_MAP[frameId];
  const frameGlow = frameItem ? RARITY_META[frameItem.rarity].glow : null;
  const frameRarity = frameItem?.rarity ?? 'COMMON';
  const living = frameRarity === 'EPIC' || frameRarity === 'MYTHIC' || frameRarity === 'LEGENDARY';
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [avatarId]);

  return (
    <span
      className={cn('avatar-frame', className)}
      data-frame={frameId}
      data-rarity={frameRarity}
      data-living={living ? 'true' : undefined}
      data-size={size < 44 ? 'xs' : size < 64 ? 'sm' : 'md'}
      style={{ width: size, height: size }}
    >
      {living ? <span className="avatar-aura" aria-hidden="true" /> : null}
      <span className="avatar-inner">
        {!loaded && !failed ? <span className="avatar-skeleton" aria-hidden="true" /> : null}
        {failed ? (
          <span className="avatar-fallback" aria-hidden="true">
            {avatar.nameTH.charAt(0)}
          </span>
        ) : (
          <img
            src={avatar.src}
            alt={decorative ? '' : `อวาตาร์ ${avatar.nameTH}`}
            width={size}
            height={size}
            loading={size <= 96 ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn('avatar-img', loaded && 'is-loaded')}
          />
        )}
      </span>
      <img
        src={`/art/frames/${frameId}.png`}
        alt=""
        aria-hidden="true"
        draggable={false}
        loading={size <= 96 ? 'eager' : 'lazy'}
        decoding="async"
        className="avatar-frame-img"
        style={frameGlow ? { filter: `drop-shadow(0 0 7px ${frameGlow})` } : undefined}
      />
    </span>
  );
}
