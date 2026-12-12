import { cn } from '../lib/cn';

export function BrandMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/art/icons/sparkle.png"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn('shrink-0 select-none', className)}
    />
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
