import { cn } from '../lib/cn';

export function BannerArt({ bannerId, className }: { bannerId: string; className?: string }) {
  return (
    <div className={cn('banner-art', className)} data-banner={bannerId} aria-hidden="true">
      <img
        src={`/art/banners/${bannerId}.jpg`}
        alt=""
        draggable={false}
        loading="lazy"
        decoding="async"
        className="banner-img"
      />
      <span className="banner-haze" />
    </div>
  );
}
