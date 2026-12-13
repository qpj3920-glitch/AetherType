import { cn } from '../lib/cn';
import { useAuth } from '../state/AuthContext';
import { Icon } from './Icon';

export function AnnouncementBar({ variant = 'card', className }: { variant?: 'card' | 'strip'; className?: string }) {
  const { config } = useAuth();
  const text = config.announcement.trim();
  if (!text) return null;

  if (variant === 'strip') {
    return (
      <div className="border-t border-jade/20 bg-jade/[0.06]">
        <div className="mx-auto flex w-full max-w-[1180px] items-center gap-2 px-4 py-1.5 text-[0.72rem] text-jade sm:px-6">
          <Icon name="sparkle" size={14} />
          <span className="min-w-0 truncate">{text}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex items-start gap-2 rounded-xl border border-jade/25 bg-jade/[0.06] px-3.5 py-2.5 text-[0.76rem] leading-relaxed text-jade',
        className,
      )}
      role="status"
    >
      <Icon name="sparkle" size={14} className="mt-0.5 shrink-0" />
      <span className="min-w-0">{text}</span>
    </div>
  );
}
