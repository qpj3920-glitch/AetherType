import { avatarFor } from '../lib/gameData';
import { cn } from '../lib/cn';
import type { ShopItem } from '../types';
import { Avatar } from './Avatar';
import { BannerArt } from './BannerArt';

export function ShopItemPreview({
  item,
  avatarId,
  size = 'card',
}: {
  item: ShopItem;
  avatarId: string;
  size?: 'card' | 'modal';
}) {
  const big = size === 'modal';
  switch (item.category) {
    case 'AVATAR':
      return (
        <div className="relative h-full w-full">
          <img
            src={item.art ?? avatarFor(item.id).src}
            alt=""
            className={cn('h-full w-full object-cover', big ? 'object-[50%_22%]' : 'object-[50%_30%]')}
            loading="eager"
            decoding="async"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-[#0b0b13] via-transparent to-transparent" />
        </div>
      );
    case 'FRAME':
      return (
        <div className="relative grid h-full w-full place-items-center bg-[radial-gradient(circle_at_50%_45%,#17251f,#08080f_72%)]">
          <Avatar avatarId={avatarId} frameId={item.id} size={big ? 132 : 72} decorative />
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
        <div className="relative grid h-full w-full place-items-center overflow-hidden bg-[radial-gradient(circle_at_50%_50%,#241f12,#08080f_75%)] px-2">
          <span className="relative grid w-full place-items-center">
            {item.plateArt ? (
              <img
                src={item.plateArt}
                alt=""
                className={cn('w-full object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.55)]', big ? 'max-h-[190px]' : 'max-h-[92%]')}
                loading="eager"
                decoding="async"
              />
            ) : null}
            <span
              className={cn(
                'title-ribbon absolute text-center leading-tight',
                big ? 'text-[1.15rem]' : 'text-[0.78rem]',
              )}
            >
              {item.nameTH}
            </span>
          </span>
        </div>
      );
    case 'VFX':
      return item.art ? (
        <div className="sigil-preview" data-rarity={item.rarity}>
          <img src={item.art} alt="" className="sigil-art" loading="eager" decoding="async" />
          <span className="sigil-tag">VFX</span>
        </div>
      ) : (
        <div className="vfx-swatch h-full w-full" data-vfx={item.id}>
          <span className="absolute bottom-1.5 left-2 rounded bg-black/85 px-1.5 py-0.5 text-[0.65rem] tracking-[0.16em] text-white">VFX</span>
        </div>
      );
    case 'SFX':
      return item.art ? (
        <div className="sigil-preview" data-rarity={item.rarity}>
          <img src={item.art} alt="" className="sigil-art" loading="eager" decoding="async" />
          <span className="sigil-tag">SFX</span>
        </div>
      ) : (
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
