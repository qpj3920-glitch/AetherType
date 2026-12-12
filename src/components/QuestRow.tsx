import { formatNumber } from '../lib/format';
import type { QuestDefinition } from '../types';
import { Icon, type IconName } from './Icon';
import { ProgressBar } from './primitives';

const QUEST_ICONS: Record<string, IconName> = {
  'q-bosses': 'flame',
  'q-combo': 'bolt',
  'q-accuracy': 'target',
};

const QUEST_TONES: Record<string, 'jade' | 'gold' | 'violet' | 'coral'> = {
  'q-bosses': 'coral',
  'q-combo': 'jade',
  'q-accuracy': 'violet',
};

export function QuestRow({
  quest,
  value,
  claimed,
  onClaim,
  compact = false,
}: {
  quest: QuestDefinition;
  value: number;
  claimed: boolean;
  onClaim: () => void;
  compact?: boolean;
}) {
  const ratio = Math.max(0, Math.min(1, value / quest.target));
  const complete = value >= quest.target;
  const tone = QUEST_TONES[quest.id] ?? 'jade';
  const displayValue = quest.metric === 'accuracy' ? Math.min(quest.target, Math.round(value)) : Math.min(quest.target, Math.floor(value));

  if (compact) {
    return (
      <div className="rounded-xl border border-line bg-void/40 px-3.5 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-surface text-jade">
              <Icon name={QUEST_ICONS[quest.id] ?? 'quest'} size={15} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[0.8rem] text-text">{quest.nameTH}</p>
              <p className="num text-[0.65rem] text-faint">
                {displayValue}/{quest.target} {quest.unit}
              </p>
            </div>
          </div>
          {claimed ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-[0.68rem] text-faint">
              <Icon name="check" size={13} />
              รับแล้ว
            </span>
          ) : complete ? (
            <button
              type="button"
              onClick={onClaim}
              className="shrink-0 rounded-full border border-jade/40 px-2.5 py-1 text-[0.68rem] text-jade transition hover:bg-jade/10"
            >
              รับรางวัล
            </button>
          ) : (
            <span className="shrink-0 text-[0.65rem] text-faint">{quest.rewardStones} หิน</span>
          )}
        </div>
        <ProgressBar value={ratio} tone={tone} height={4} className="mt-2.5" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-void/40 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
      <div className="flex min-w-0 flex-1 gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-jade">
          <Icon name={QUEST_ICONS[quest.id] ?? 'quest'} size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-[1.02rem] text-text">{quest.nameTH}</p>
            {claimed ? (
              <span className="rounded-full border border-line px-2 py-0.5 text-[0.62rem] text-faint">รับรางวัลแล้ว</span>
            ) : complete ? (
              <span className="rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 text-[0.62rem] text-gold">พร้อมรับ</span>
            ) : null}
          </div>
          <p className="mt-1 text-[0.8rem] leading-relaxed text-muted">{quest.descTH}</p>
          <div className="mt-3 max-w-md">
            <div className="flex items-center justify-between text-[0.68rem] text-faint">
              <span>ความคืบหน้า</span>
              <span className="num">
                {displayValue}/{quest.target} {quest.unit}
              </span>
            </div>
            <ProgressBar value={ratio} tone={tone} height={6} className="mt-1.5" />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:w-36 sm:flex-col sm:items-stretch">
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-jade/25 bg-jade/5 px-2 py-1 text-[0.68rem] text-jade">
            <Icon name="stone" size={12} />
            {formatNumber(quest.rewardStones)}
          </span>
          {quest.rewardJade > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-gold/5 px-2 py-1 text-[0.68rem] text-gold">
              <Icon name="jade" size={12} />
              {formatNumber(quest.rewardJade)}
            </span>
          ) : null}
        </div>
        {claimed ? (
          <span className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-line px-3 text-[0.72rem] text-faint">
            <Icon name="check" size={14} />
            รับแล้ว
          </span>
        ) : (
          <button
            type="button"
            onClick={onClaim}
            disabled={!complete}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-jade/40 px-3 text-[0.72rem] text-jade transition hover:bg-jade/10 disabled:border-line disabled:text-faint disabled:hover:bg-transparent"
          >
            <Icon name={complete ? 'check' : 'lock'} size={14} />
            {complete ? 'รับรางวัล' : 'ยังไม่ครบ'}
          </button>
        )}
      </div>
    </div>
  );
}
