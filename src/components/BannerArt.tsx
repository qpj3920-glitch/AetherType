import { cn } from '../lib/cn';
import { SHOP_ITEM_MAP } from '../lib/shop';

export function BannerArt({ bannerId, className }: { bannerId: string; className?: string }) {
  const rarity = SHOP_ITEM_MAP[bannerId]?.rarity ?? 'COMMON';
  const living = rarity === 'EPIC' || rarity === 'MYTHIC' || rarity === 'LEGENDARY';
  return (
    <div
      className={cn('banner-art', className)}
      data-banner={bannerId}
      data-rarity={rarity}
      data-living={living ? 'true' : undefined}
      aria-hidden="true"
    >
      <img
        src={`/art/banners/${bannerId}.jpg`}
        alt=""
        draggable={false}
        loading="lazy"
        decoding="async"
        className="banner-img"
      />
      <span className="banner-haze" />
      {living ? (
        <>
          <span className="banner-sheen" />
          <span className="banner-embers">
            {Array.from({ length: 14 }, (_, index) => (
              <span
                key={index}
                className="banner-ember"
                style={{
                  left: `${(index * 37) % 100}%`,
                  animationDelay: `${(index % 7) * 0.9}s`,
                  animationDuration: `${6 + (index % 5) * 1.4}s`,
                }}
              />
            ))}
          </span>
        </>
      ) : null}
    </div>
  );
}
