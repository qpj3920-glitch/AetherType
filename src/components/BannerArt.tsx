import { cn } from '../lib/cn';

export function BannerArt({ bannerId, className }: { bannerId: string; className?: string }) {
  return (
    <div className={cn('banner-art', className)} data-banner={bannerId} aria-hidden="true">
      <span className="banner-orb" />
      <span className="banner-isles" />
      <span className="banner-shelves" />
      <span className="banner-spire" />
      <svg className="banner-ridge" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
        <path
          className="banner-ridge-back"
          d="M0 104 L54 88 L92 98 L130 80 L168 100 L206 86 L244 102 L286 84 L322 98 L362 86 L400 98 L400 120 L0 120 Z"
        />
        <path d="M0 96 L40 78 L66 88 L96 60 L124 82 L150 70 L182 94 L210 72 L238 88 L268 58 L300 84 L332 70 L364 90 L400 76 L400 120 L0 120 Z" />
      </svg>
      <span className="banner-haze" />
    </div>
  );
}
