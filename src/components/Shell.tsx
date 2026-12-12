import { useEffect, type ReactNode } from 'react';
import { Avatar } from './Avatar';
import { Brand } from './Brand';
import { Icon, type IconName } from './Icon';
import { CurrencyChip } from './primitives';
import { cn } from '../lib/cn';
import { useGame } from '../state/GameContext';
import type { ScreenId } from '../types';

const NAV: Array<{ id: ScreenId; label: string; icon: IconName }> = [
  { id: 'lobby', label: 'หอคอย', icon: 'home' },
  { id: 'profile', label: 'โปรไฟล์', icon: 'user' },
  { id: 'shop', label: 'ร้านค้า', icon: 'shop' },
  { id: 'quests', label: 'ภารกิจ', icon: 'quest' },
  { id: 'leaderboard', label: 'อันดับ', icon: 'trophy' },
];

export function Shell({
  screen,
  onNavigate,
  children,
}: {
  screen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  children: ReactNode;
}) {
  const { profile, storageError } = useGame();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen]);

  if (!profile) return null;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-[#07070c]">
        <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('lobby')}
            className="rounded-lg"
            aria-label="AetherType · กลับหน้าหลัก"
          >
            <Brand />
          </button>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="เมนูหลัก">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="nav-link"
                data-active={screen === item.id}
                aria-current={screen === item.id ? 'page' : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate(item.id);
                }}
              >
                <Icon name={item.icon} size={16} />
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <CurrencyChip kind="stone" amount={profile.currencies.spiritStones} />
            <CurrencyChip kind="jade" amount={profile.currencies.imperialJade} />
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="ml-0.5 hidden rounded-full transition hover:opacity-90 sm:block"
              aria-label="เปิดโปรไฟล์"
            >
              <Avatar avatarId={profile.equipped.avatarId} frameId={profile.equipped.frameId} size={38} decorative />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1180px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:pb-14">
        {storageError ? (
          <div
            role="alert"
            className="mb-5 flex flex-col gap-2 rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex items-start gap-2">
              <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
              บันทึกอัตโนมัติไม่สำเร็จ — เบราว์เซอร์อาจไม่ให้พื้นที่เก็บข้อมูล ลอง Export เซฟไว้กันข้อมูลหาย
            </span>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="shrink-0 self-start rounded-full border border-coral/40 px-3 py-1 text-xs transition hover:bg-coral/10 sm:self-auto"
            >
              ไปที่ข้อมูลเซฟ
            </button>
          </div>
        ) : null}
        {children}
      </main>

      <footer className="mx-auto hidden w-full max-w-[1180px] items-center justify-between gap-4 border-t border-line/60 px-6 py-5 text-[0.66rem] text-faint lg:flex">
        <span>AetherType v1.0 · ข้อมูลผู้เล่นเก็บอยู่ในเบราว์เซอร์นี้เท่านั้น</span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-jade" />
          ระบบบันทึกอัตโนมัติทำงาน
        </span>
      </footer>

      <nav className="bottom-nav lg:hidden" aria-label="เมนูหลักบนมือถือ">
        {NAV.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            data-active={screen === item.id}
            aria-current={screen === item.id ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault();
              onNavigate(item.id);
            }}
            className={cn(screen === item.id && 'bg-white/[0.03]')}
          >
            <Icon name={item.icon} size={21} />
            <span>{item.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
