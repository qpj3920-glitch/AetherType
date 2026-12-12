import { avatarFor } from '../lib/gameData';
import type { ShopItem } from '../types';
import { Avatar } from './Avatar';
import { BannerArt } from './BannerArt';

export function ShopItemPreview({
  item,
  avatarId,
  frameId,
}: {
  item: ShopItem;
  avatarId: string;
  frameId: string;
}) {
  switch (item.category) {
    case 'AVATAR':
      return (
        <div className="relative h-full w-full">
          <img
            src={avatarFor(item.id).src}
            alt=""
            className="h-full w-full object-cover object-[50%_30%]"
            loading="lazy"
            decoding="async"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-[#0b0b13] via-transparent to-transparent" />
          <span className="absolute inset-0 grid place-items-center bg-black/25">
            <Avatar avatarId={item.id} frameId={frameId} size={64} decorative />
          </span>
        </div>
      );
    case 'FRAME':
      return (
        <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_45%,#17251f,#08080f_72%)]">
          <Avatar avatarId={avatarId} frameId={item.id} size={62} decorative />
        </div>
      );
    case 'BANNER':
      return (
        <div className="h-full w-full">
          <BannerArt bannerId={item.id} />
        </div>
      );
    case 'TITLE':
      return (
        <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_50%,#241f12,#08080f_75%)] px-2">
          <span className="title-ribbon text-center text-[0.78rem] leading-tight">{item.nameTH}</span>
        </div>
      );
    case 'VFX':
      return (
        <div className="vfx-swatch h-full w-full" data-vfx={item.id}>
          <span className="absolute bottom-1.5 left-2 text-[0.58rem] tracking-[0.16em] text-white/60">VFX</span>
        </div>
      );
    default:
      return (
        <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_50%,#241d10,#08080f_75%)]">
          <span className="sfx-bars" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
        </div>
      );
  }
}
