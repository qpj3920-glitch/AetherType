import { cn } from '../lib/cn';
import { formatNumber, levelInfo } from '../lib/format';
import { getRank } from '../lib/rank';
import { SHOP_ITEM_MAP } from '../lib/shop';
import { RARITY_META } from '../lib/market';
import type { PlayerProfile } from '../types';
import { Avatar } from './Avatar';
import { BannerArt } from './BannerArt';
import { ClassBadge, ProgressBar } from './primitives';
import { RankSeal } from './RankSeal';

export function ProfileCard({
  profile,
  size = 'md',
  className,
}: {
  profile: PlayerProfile;
  size?: 'md' | 'lg';
  className?: string;
}) {
  const stats = profile.stats[profile.league];
  const rank = getRank(stats.rp, null);
  const titleItem = SHOP_ITEM_MAP[profile.equipped.titleId];
  const title = titleItem?.nameTH ?? 'ผู้พเนจร';
  const titleMeta = titleItem ? RARITY_META[titleItem.rarity] : null;
  const { level, into, need } = levelInfo(profile.exp);
  const avatarSize = size === 'lg' ? 104 : 84;

  return (
    <article className={cn('profile-card', className)}>
      <div className={cn('relative', size === 'lg' ? 'h-32 sm:h-40' : 'h-24 sm:h-28')}>
        <BannerArt bannerId={profile.equipped.bannerId} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b13] via-[#0b0b1380] to-transparent" />
        <span className="absolute right-3 top-3 rounded-full border border-white/10 bg-black/35 px-2.5 py-1 text-[0.62rem] tracking-[0.14em] text-white/75 backdrop-blur">
          {profile.league === 'TH' ? 'ลีกสยาม' : 'ลีกภพตะวันตก'}
        </span>
      </div>
      <div className={cn('relative px-4', size === 'lg' ? 'pb-5 sm:px-6' : 'pb-4 sm:px-5')}>
        <div className="-mt-11 flex items-end justify-between gap-3">
          <Avatar avatarId={profile.equipped.avatarId} frameId={profile.equipped.frameId} size={avatarSize} />
          <span className="mb-1 rounded-full border border-line bg-void/70 px-2 py-0.5 text-[0.65rem] text-muted">
            Lv.{level}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl leading-tight text-text">{profile.ign}</h3>
          <ClassBadge classType={profile.classType} withName={false} />
        </div>
        <span className="relative mt-1 inline-grid max-w-full place-items-center">
          {titleItem?.plateArt ? (
            <img
              src={titleItem.plateArt}
              alt=""
              className="h-9 w-auto max-w-[240px] object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
              loading="lazy"
              decoding="async"
            />
          ) : null}
          <span
            className={cn('title-ribbon text-[0.82rem]', titleItem?.plateArt && 'absolute px-3 text-center leading-none')}
            style={titleMeta ? { color: titleMeta.text, textShadow: `0 0 12px ${titleMeta.glow}` } : undefined}
          >
            {title}
          </span>
        </span>
        <div className="mt-4 flex items-center gap-3">
          <RankSeal rank={rank} size={size === 'lg' ? 60 : 52} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-[0.72rem] text-muted">{rank.labelTH}</p>
              <p className="num shrink-0 text-xs text-muted">{formatNumber(stats.rp)} RP</p>
            </div>
            <ProgressBar value={rank.progress} className="mt-1.5" height={6} label="ความคืบหน้าแรงค์" />
            <p className="mt-1 text-[0.63rem] leading-snug text-faint">
              {rank.nextRp
                ? `อีก ${formatNumber(Math.max(0, rank.nextRp - stats.rp))} RP ขึ้นขั้น`
                : rank.isEternal
                  ? 'จุดสูงสุดของแรงค์'
                  : 'ต้องติดท็อป 100 เพื่อขึ้นราชันย์นิรันดร์'}
            </p>
          </div>
        </div>
        <div className="mt-3">
          <ProgressBar value={into / need} tone="gold" height={4} label="ประสบการณ์" />
          <p className="mt-1 text-[0.62rem] text-faint">
            ประสบการณ์ {into}/{need}
          </p>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.68rem] text-faint">
          <span>
            Peak <b className="num font-medium text-text">{formatNumber(stats.peakWpm)}</b> WPM
          </span>
          <span>
            ชนะ <b className="num font-medium text-text">{formatNumber(stats.wins)}</b> รอบ
          </span>
        </div>
      </div>
    </article>
  );
}
