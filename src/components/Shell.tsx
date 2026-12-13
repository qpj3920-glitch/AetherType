import { useEffect, useState, type ReactNode } from 'react';
import { Avatar } from './Avatar';
import { AnnouncementBar } from './AnnouncementBar';
import { Brand } from './Brand';
import { Icon, type IconName } from './Icon';
import { CurrencyChip } from './primitives';
import { cn } from '../lib/cn';
import { useAuth } from '../state/AuthContext';
import { useGame } from '../state/GameContext';
import type { ScreenId } from '../types';

const NAV: Array<{ id: ScreenId; label: string; icon: IconName }> = [
  { id: 'lobby', label: 'หอคอย', icon: 'home' },
  { id: 'profile', label: 'โปรไฟล์', icon: 'user' },
  { id: 'shop', label: 'ตลาด', icon: 'shop' },
  { id: 'gacha', label: 'กาชา', icon: 'star' },
  { id: 'quests', label: 'ภารกิจ', icon: 'quest' },
  { id: 'leaderboard', label: 'อันดับ', icon: 'trophy' },
];

const DESKTOP_QUERY = '(min-width: 1024px)';

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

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
  const { status: authStatus, user, signIn, playMode } = useAuth();
  const nav = user?.role === 'admin' ? [...NAV, { id: 'admin' as ScreenId, label: 'แอดมิน', icon: 'crown' as IconName }] : NAV;
  const isDesktop = useIsDesktop();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.querySelector('main')?.scrollTo({ top: 0 });
  }, [screen]);

  if (!profile) return null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden sm:block sm:h-auto sm:min-h-dvh sm:overflow-visible">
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

          {isDesktop ? (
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
              {nav.slice(NAV.length).map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="nav-link text-gold"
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
          ) : null}

          <div className="flex items-center gap-1.5 sm:gap-2">
            <CurrencyChip kind="stone" amount={profile.currencies.spiritStones} />
            <CurrencyChip kind="jade" amount={profile.currencies.imperialJade} />
            {!user && (authStatus === 'online' || playMode === 'guest') ? (
              <button
                type="button"
                onClick={signIn}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-jade/40 bg-jade/10 px-2.5 text-[0.72rem] text-jade transition hover:bg-jade/15 sm:px-3"
              >
                <Icon name="user" size={14} />
                <span className="hidden sm:inline">
                  {playMode === 'guest' ? 'ผู้เยี่ยมชม · เข้าสู่ระบบ' : 'เข้าสู่ระบบ'}
                </span>
                <span className="sm:hidden">{playMode === 'guest' ? 'เข้าสู่ระบบ' : 'ล็อกอิน'}</span>
              </button>
            ) : null}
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
        <AnnouncementBar variant="strip" />
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto sm:flex-none sm:overflow-visible">
        <div className="mx-auto w-full max-w-[1180px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:pb-14">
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
        </div>
      </main>

      <footer className="mx-auto hidden w-full max-w-[1180px] items-center justify-between gap-4 border-t border-line/60 px-6 py-5 text-[0.66rem] text-faint lg:flex">
        <span>
          AetherType v1.0 ·{' '}
          {user
            ? `ซิงก์กับฐานข้อมูลจริง · ${user.email}`
            : playMode === 'guest'
              ? 'โหมดผู้เยี่ยมชม · เซฟอยู่ในเบราว์เซอร์นี้เท่านั้น'
              : 'โหมดออฟไลน์ · เซฟอยู่ในเบราว์เซอร์นี้'}
        </span>
        <span className="flex items-center gap-1.5">
          <span className={cn('h-1.5 w-1.5 rounded-full', user ? 'bg-jade' : 'bg-gold')} />
          {user
            ? 'ซิงก์เซฟอัตโนมัติ'
            : authStatus === 'offline'
              ? 'เซิร์ฟเวอร์ออฟไลน์'
              : playMode === 'guest'
                ? 'ผู้เยี่ยมชม · ไม่ซิงก์เซิร์ฟเวอร์'
                : 'ยังไม่ได้เข้าสู่ระบบ'}
        </span>
      </footer>

      {isDesktop ? null : (
        <nav className="bottom-nav" aria-label="เมนูหลักบนมือถือ">
          {nav.map((item) => (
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
      )}
    </div>
  );
}
