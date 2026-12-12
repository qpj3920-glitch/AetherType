import { cn } from '../lib/cn';
import { formatDecimal, formatNumber } from '../lib/format';
import type { BattleHistoryEntry } from '../types';

function formatBattleTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('th-TH', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function HistoryTable({
  entries,
  limit = 6,
  emptyText,
}: {
  entries: BattleHistoryEntry[];
  limit?: number;
  emptyText: string;
}) {
  if (entries.length === 0) {
    return (
      <p className="mt-3 rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
        {emptyText}
      </p>
    );
  }

  return (
    <div className="mt-3 overflow-x-auto scroll-thin">
      <table className="w-full text-left text-[0.78rem]">
        <thead>
          <tr className="text-[0.64rem] text-faint">
            <th className="pb-2 pr-3 font-normal">ผล</th>
            <th className="pb-2 pr-3 font-normal">ลีก</th>
            <th className="pb-2 pr-3 font-normal">WPM</th>
            <th className="pb-2 pr-3 font-normal">แม่นยำ</th>
            <th className="pb-2 pr-3 font-normal">คอมโบ</th>
            <th className="pb-2 pr-3 font-normal">RP</th>
            <th className="pb-2 font-normal">เวลา</th>
          </tr>
        </thead>
        <tbody>
          {entries.slice(0, limit).map((entry) => (
            <tr key={entry.id} className="border-t border-line/70">
              <td className="py-2 pr-3">
                <span className={entry.isWin ? 'text-jade' : 'text-coral'}>{entry.isWin ? 'ชนะ' : 'แพ้'}</span>
              </td>
              <td className="py-2 pr-3 text-muted">{entry.language}</td>
              <td className="num py-2 pr-3 text-text">{formatNumber(entry.wpm)}</td>
              <td className="num py-2 pr-3 text-muted">{formatDecimal(entry.accuracy)}%</td>
              <td className="num py-2 pr-3 text-muted">{formatNumber(entry.maxCombo)}</td>
              <td className={cn('num py-2 pr-3', entry.earnedRP >= 0 ? 'text-gold' : 'text-coral')}>
                {entry.earnedRP > 0 ? '+' : ''}
                {entry.earnedRP}
              </td>
              <td className="py-2 text-faint">{formatBattleTime(entry.at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
