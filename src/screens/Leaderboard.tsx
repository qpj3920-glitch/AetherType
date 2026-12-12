import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { RankSeal } from '../components/RankSeal';
import { ClassBadge, ProgressBar, SectionHeader, Segmented } from '../components/primitives';
import { cn } from '../lib/cn';
import { formatDecimal, formatNumber } from '../lib/format';
import { CLASS_INFO, LEAGUE_INFO } from '../lib/gameData';
import { useLeaderboard } from '../lib/useLeaderboard';
import type { BoardMetric } from '../lib/leaderboard';
import { getRank, TOP_CUTOFF, ETERNAL_RP } from '../lib/rank';
import { useGame } from '../state/GameContext';
import type { LanguageMode, LeaderboardEntry, ScreenId } from '../types';

const LEAGUES: LanguageMode[] = ['TH', 'EN'];

const MEDALS = ['#e9c97f', '#c8cdd8', '#c58a55'];

function metricValue(entry: LeaderboardEntry, metric: BoardMetric): string {
  return metric === 'wpm' ? formatDecimal(entry.peakWpm, 0) : formatNumber(entry.rp);
}

export function Leaderboard({ onNavigate }: { onNavigate: (screen: ScreenId) => void }) {
  const { profile } = useGame();
  const [league, setLeague] = useState<LanguageMode>(profile?.league ?? 'TH');
  const [metric, setMetric] = useState<BoardMetric>('rp');

  const { entries: board, online } = useLeaderboard(league, metric, profile);

  if (!profile) return null;

  const playerEntry = board.find((entry) => entry.isPlayer);
  const playerRank = getRank(profile.stats[league].rp, playerEntry?.rankPosition);
  const podium = board.slice(0, 3);
  const leagueCopy = LEAGUE_INFO[league];

  return (
    <div className="space-y-6">
      <section className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-stretch">
        <div className="min-w-0">
          <p className="eyebrow">ทำเนียบจอมยุทธ์ · อัปเดตทุกครั้งที่จบรอบ</p>
          <h1 className="display-2 mt-2 text-text">อันดับของสำนัก</h1>
          <p className="lede mt-2 max-w-[54ch]">
            แต่ละลีกนับคะแนนลมปราณแยกกันโดยสิ้นเชิง — เก่งไทยไม่ได้ทำให้อันดับอังกฤษขยับ
            และราชันย์นิรันดร์ต้องมีทั้ง {formatNumber(ETERNAL_RP)} RP และติด {TOP_CUTOFF} อันดับแรกของลีก
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Segmented
              ariaLabel="เลือกลีกจัดอันดับ"
              value={league}
              onChange={setLeague}
              options={LEAGUES.map((id) => ({
                value: id,
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name={id === 'TH' ? 'scroll' : 'star'} size={14} />
                    {LEAGUE_INFO[id].label}
                  </span>
                ),
              }))}
            />
            <Segmented
              ariaLabel="เลือกตัวชี้วัดอันดับ"
              value={metric}
              onChange={setMetric}
              options={[
                { value: 'rp', label: 'คะแนนลมปราณ' },
                { value: 'wpm', label: 'Peak WPM' },
              ]}
            />
          </div>

          <p className="mt-3 text-[0.72rem] leading-relaxed text-faint">
            {metric === 'rp'
              ? 'เรียงตาม RP เป็นหลัก ใช้ Peak WPM ตัดสินเมื่อคะแนนเท่ากัน'
              : 'เรียงตาม Peak WPM สูงสุด ส่วนอันดับแรงค์ยังคิดจาก RP ตามปกติ'}
          </p>
        </div>

        <div className="panel relative overflow-hidden p-4 sm:p-5">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_88%_12%,rgba(94,227,179,0.14),transparent_50%)]"
          />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">สถานะของคุณ · {leagueCopy.label}</p>
                <p className="mt-1 font-display text-[1.15rem] text-text">{playerRank.labelTH}</p>
              </div>
              <RankSeal rank={playerRank} size={56} />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-line bg-void/50 px-2 py-2.5">
                <p className="text-[0.62rem] text-faint">อันดับลีก</p>
                <p className="num mt-1 font-display text-lg text-text">
                  {playerEntry ? `#${playerEntry.rankPosition}` : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-void/50 px-2 py-2.5">
                <p className="text-[0.62rem] text-faint">RP</p>
                <p className="num mt-1 font-display text-lg text-jade">{formatNumber(profile.stats[league].rp)}</p>
              </div>
              <div className="rounded-xl border border-line bg-void/50 px-2 py-2.5">
                <p className="text-[0.62rem] text-faint">Peak WPM</p>
                <p className="num mt-1 font-display text-lg text-text">
                  {formatDecimal(profile.stats[league].peakWpm, 0)}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-[0.68rem] text-faint">
                <span>ความคืบหน้าขั้นถัดไป</span>
                <span className="num">
                  {playerRank.isEternal
                    ? 'สูงสุดแล้ว'
                    : `${formatNumber(Math.max(0, (playerRank.nextRp ?? playerRank.bandEnd) - profile.stats[league].rp))} RP`}
                </span>
              </div>
              <ProgressBar value={playerRank.progress} height={6} className="mt-1.5" tone="gold" />
              <p className="mt-1.5 text-[0.66rem] text-faint">
                {playerRank.isEternal
                  ? 'คุณอยู่ในขั้นสูงสุดของระบบแรงค์'
                  : `ช่วง ${formatNumber(playerRank.bandStart)}–${formatNumber(playerRank.bandEnd)} RP`}
              </p>
            </div>

            <Button variant="primary" size="sm" className="mt-4 w-full" onClick={() => onNavigate('lobby')}>
              <Icon name="sword" size={15} />
              ขึ้นแท่นด้วยการต่อสู้
            </Button>
          </div>
        </div>
      </section>

      <section>
        <SectionHeader
          eyebrow={`${leagueCopy.label} · ${formatNumber(board.length)} ที่นั่ง`}
          title="สามยอดฝีมือประจำลีก"
          description={metric === 'rp' ? 'ตำแหน่งคิดจากคะแนนลมปราณ' : 'ตำแหน่งคิดจากความเร็วสูงสุดที่เคยทำได้'}
        />
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {podium.map((entry, index) => {
            const entryRank = getRank(entry.rp, entry.rankPosition);
            return (
              <article
                key={entry.id}
                className={cn(
                  'relative flex flex-col items-center overflow-hidden rounded-2xl border px-2 py-4 text-center sm:px-4',
                  entry.isPlayer ? 'border-jade/45 bg-jade/5' : 'border-line bg-surface/70',
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-0.5"
                  style={{ background: MEDALS[index] }}
                />
                <span className="num absolute left-2 top-2 font-display text-[0.72rem]" style={{ color: MEDALS[index] }}>
                  #{index + 1}
                </span>
                <Avatar avatarId={entry.avatarId} frameId={entry.frameId} size={index === 0 ? 66 : 54} />
                <p className="mt-2 line-clamp-2 w-full break-words font-display text-[0.78rem] leading-snug text-text sm:text-[0.95rem]">{entry.ign}</p>
                <p className="mt-0.5 line-clamp-1 text-[0.62rem] text-faint">{entry.guild}</p>
                <p className={cn('num mt-3 pb-0.5 font-display text-[0.9rem] leading-snug', metric === 'rp' ? 'text-jade' : 'text-gold')}>
                  {metricValue(entry, metric)}
                </p>
                <p className="mt-2 w-full truncate text-center text-[0.6rem] leading-relaxed text-faint">{entryRank.labelTH}</p>
                {entry.isPlayer ? (
                  <span className="mt-1.5 rounded-full bg-jade px-2 py-0.5 text-[0.58rem] font-medium text-void">คุณ</span>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div>
            <p className="eyebrow">ตารางเต็ม</p>
            <h2 className="h-sub mt-0.5">ทุกที่นั่งใน{leagueCopy.label}</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-void/60 px-3 py-1 text-[0.68rem] text-muted">
            <Icon name="trophy" size={13} className="text-gold" />
            {metric === 'rp' ? 'เรียงตาม RP' : 'เรียงตาม Peak WPM'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <caption className="sr-only">
              ตารางอันดับ{leagueCopy.label} เรียงตาม{metric === 'rp' ? 'คะแนนลมปราณ' : 'ความเร็วสูงสุด'}
            </caption>
            <thead>
              <tr className="border-b border-line text-[0.66rem] uppercase tracking-[0.12em] text-faint">
                <th scope="col" className="w-14 px-3 py-2.5 text-center font-normal sm:px-4">
                  อันดับ
                </th>
                <th scope="col" className="px-2 py-2.5 font-normal">
                  นักพิมพ์
                </th>
                <th scope="col" className="hidden px-2 py-2.5 font-normal md:table-cell">
                  สายวิชา
                </th>
                <th scope="col" className="hidden px-2 py-2.5 font-normal lg:table-cell">
                  แรงค์
                </th>
                <th scope="col" className="px-2 py-2.5 text-right font-normal">
                  RP
                </th>
                <th scope="col" className="px-2 py-2.5 text-right font-normal">
                  WPM
                </th>
                <th scope="col" className="hidden px-3 py-2.5 text-right font-normal sm:table-cell sm:px-4">
                  แม่นยำ
                </th>
              </tr>
            </thead>
            <tbody>
              {board.map((entry) => {
                const entryRank = getRank(entry.rp, entry.rankPosition);
                return (
                  <tr
                    key={entry.id}
                    className={cn(
                      'border-b border-line/60 transition-colors last:border-b-0',
                      entry.isPlayer ? 'rank-row-player bg-jade/[0.07]' : 'row-hover',
                    )}
                  >
                    <td className="px-3 py-2.5 text-center sm:px-4">
                      <span
                        className={cn(
                          'num inline-grid h-7 w-7 place-items-center rounded-full text-[0.72rem]',
                          entry.position <= 3
                            ? 'border font-medium'
                            : 'border border-line text-faint',
                        )}
                        style={
                          entry.position <= 3
                            ? { color: MEDALS[entry.position - 1], borderColor: `${MEDALS[entry.position - 1]}66` }
                            : undefined
                        }
                      >
                        {entry.position}
                      </span>
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar avatarId={entry.avatarId} frameId={entry.frameId} size={32} decorative />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate text-[0.8rem] text-text">
                            {entry.ign}
                            {entry.isPlayer ? (
                              <span className="shrink-0 rounded-full bg-jade px-1.5 py-0.5 text-[0.55rem] font-medium text-void">
                                คุณ
                              </span>
                            ) : null}
                          </p>
                          <p className="truncate text-[0.62rem] text-faint">{entry.guild}</p>
                          <p className="text-[0.62rem] text-faint md:hidden">{CLASS_INFO[entry.classType].nameTH}</p>
                          <p className="text-[0.6rem] text-faint lg:hidden">{entryRank.labelTH}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-2 py-2.5 md:table-cell">
                      <ClassBadge classType={entry.classType} />
                    </td>
                    <td className="hidden px-2 py-2.5 text-[0.7rem] text-muted lg:table-cell">
                      {entryRank.tierTH}
                      <span className="text-faint"> · {entryRank.subTH}</span>
                    </td>
                    <td className="num px-2 py-2.5 text-right text-[0.8rem]">
                      <span className={entry.isPlayer ? 'text-jade' : 'text-text'}>{formatNumber(entry.rp)}</span>
                    </td>
                    <td className="num px-2 py-2.5 text-right text-[0.8rem] text-text">{formatDecimal(entry.peakWpm, 0)}</td>
                    <td className="num hidden px-3 py-2.5 text-right text-[0.8rem] text-muted sm:table-cell sm:px-4">
                      {formatDecimal(entry.accuracy, 1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <p className="flex items-start gap-2 px-1 text-[0.66rem] leading-relaxed text-faint">
        <Icon name="info" size={13} className="mt-0.5 shrink-0" />
        {online
          ? 'อันดับนี้คำนวณจากบัญชีจริงที่ลงทะเบียนบนเซิร์ฟเวอร์ ไม่มีคู่แข่งจำลองในตาราง'
          : 'ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์ — แสดงเฉพาะอันดับจากเซฟของคุณเอง เข้าสู่ระบบเพื่อเทียบกับผู้เล่นจริง'}
      </p>
    </div>
  );
}
