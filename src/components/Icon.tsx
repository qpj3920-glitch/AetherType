import type { ReactNode } from 'react';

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
  | 'scroll';

const PATHS: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5V20H4v-9.5Z" />
      <path d="M9.5 20v-5.5h5V20" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5" />
    </>
  ),
  shop: (
    <>
      <path d="M6 8h12l1.2 12H4.8L6 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  quest: (
    <>
      <path d="M6 4h12v16H6z" />
      <path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v3a4 4 0 0 1-8 0V4Z" />
      <path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3" />
      <path d="M12 11v4M8.5 20h7M10 16h4v4h-4z" />
    </>
  ),
  sword: (
    <>
      <path d="M14 3.5 20.5 10M4 20l1.2-4.2L16 5l3 3L8.2 18.8 4 20Z" />
      <path d="M6.6 15.4 8.6 17.4" />
    </>
  ),
  mage: (
    <>
      <path d="M12 3.2l1.9 4.8 4.9 1.9-4.9 1.9L12 16.7l-1.9-4.9L5.2 9.9l4.9-1.9L12 3.2Z" />
      <path d="M18.2 16.4l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" />
    </>
  ),
  taoist: (
    <>
      <path d="M8 3.5h8V21l-4-3-4 3V3.5Z" />
      <path d="M10.5 8h3M10.5 11.5h3M10.5 15h3" />
    </>
  ),
  stone: (
    <>
      <path d="M12 3l7 9-7 9-7-9 7-9Z" />
      <path d="M5 12h14M12 3v18" opacity="0.5" />
    </>
  ),
  jade: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11M7 10.5 12 15.5l5-5" />
      <path d="M5 19h14" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15.5V4.5M7 9.5 12 4.5l5 5" />
      <path d="M5 19h14" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="M5 12.5 10 17.5 19 7" />,
  lock: (
    <>
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  bolt: <path d="M13 2 5 13h6l-1 9 8-11h-6l1-9Z" />,
  music: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  sparkle: <path d="M12 3.5l2 5.3 5.3 2-5.3 2-2 5.3-2-5.3-5.3-2 5.3-2 2-5.3Z" />,
  flame: (
    <path d="M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2.5-5.5.4 1.6 1.2 2.5 2.5 3 .6-2.4.5-4.6 0-6.5Z" />
  ),
  'chevron-right': <path d="M9 5l7 7-7 7" />,
  'chevron-down': <path d="M5 9l7 7 7-7" />,
  'arrow-left': <path d="M19 12H5M11 6l-6 6 6 6" />,
  'arrow-right': <path d="M5 12h14M13 6l6 6-6 6" />,
  reset: (
    <>
      <path d="M4 10a8 8 0 1 1 2.3 6.7" />
      <path d="M4 5v5h5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3Z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5 21 20H3L12 3.5Z" />
      <path d="M12 9.5v4M12 17h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
  star: <path d="M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.4l6.1-.8L12 3Z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 11.5v1" />
    </>
  ),
  scroll: (
    <>
      <path d="M6 4h9a3 3 0 0 1 3 3v13H9a3 3 0 0 1-3-3V4Z" />
      <path d="M6 4a2 2 0 0 0-2 2v1h4M9 9h5M9 12.5h5" />
    </>
  ),
};

export function Icon({
  name,
  size = 18,
  className,
  strokeWidth = 1.6,
}: {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
