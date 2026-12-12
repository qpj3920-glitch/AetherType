import { cn } from '../lib/cn';

export function BrandMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path d="M16 2.5 29.5 16 16 29.5 2.5 16 16 2.5Z" stroke="#5ee3b3" strokeWidth="1.4" />
      <path d="M16 8 24 16 16 24 8 16 16 8Z" fill="rgba(94,227,179,0.12)" stroke="#5ee3b3" strokeWidth="1" />
      <path d="M16 11.5v9M12.5 16h7" stroke="#e9c97f" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="16" cy="16" r="1.6" fill="#5ee3b3" />
      <circle cx="26.4" cy="10.2" r="1.1" fill="#e9c97f" />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark size={compact ? 26 : 30} />
      <span className="flex min-w-0 flex-col items-start gap-1">
        <span className="font-display text-[1.05rem] font-semibold leading-[1.2] tracking-[0.02em] text-text">
          AetherType
        </span>
        {compact ? null : (
          <span className="hidden text-[0.58rem] leading-[1.5] tracking-[0.28em] text-faint lg:block">สลักอักขระจิตวิญญาณ</span>
        )}
      </span>
    </span>
  );
}
