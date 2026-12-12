import { cn } from '../lib/cn';

export type IconName =
  | 'home'
  | 'user'
  | 'shop'
  | 'quest'
  | 'trophy'
  | 'sword'
  | 'mage'
  | 'taoist'
  | 'stone'
  | 'jade'
  | 'download'
  | 'upload'
  | 'close'
  | 'check'
  | 'lock'
  | 'bolt'
  | 'music'
  | 'sparkle'
  | 'flame'
  | 'chevron-right'
  | 'chevron-down'
  | 'arrow-left'
  | 'arrow-right'
  | 'reset'
  | 'shield'
  | 'info'
  | 'alert'
  | 'clock'
  | 'star'
  | 'target'
  | 'scroll'
  | 'settings'
  | 'plus'
  | 'trash'
  | 'eye'
  | 'logout'
  | 'crown'
  | 'heart'
  | 'gift'
  | 'coins';

export function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <img
      src={`/art/icons/${name}.png`}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      decoding="async"
      className={cn('game-icon shrink-0 select-none', className)}
    />
  );
}
