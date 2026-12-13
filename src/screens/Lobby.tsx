import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { ProfileCard } from '../components/ProfileCard';
import { ClassBadge, CurrencyChip, ProgressBar, SectionHeader, StatTile } from '../components/primitives';
import { QuestRow } from '../components/QuestRow';
import { RankSeal } from '../components/RankSeal';
import { RedeemPanel } from '../components/RedeemPanel';
import { useToast } from '../components/Toast';
import { useDayReset } from '../hooks/useDayReset';
import { cn } from '../lib/cn';
import { formatNumber } from '../lib/format';
import { CLASS_LIST, CLASS_INFO, LEAGUE_INFO } from '../lib/gameData';
import { playerRankPosition } from '../lib/leaderboard';
import { useLeaderboard } from '../lib/useLeaderboard';
import { questProgressValue, QUEST_DEFINITIONS } from '../lib/quests';
import { getRank } from '../lib/rank';
import { useGame } from '../state/GameContext';
import type { LanguageMode, ScreenId } from '../types';

const LEAGUES: LanguageMode[] = ['TH', 'EN'];

export function Lobby({
  onStartBattle,
  onNavigate,
}: {
  onStartBattle: () => void;
  onNavigate: (screen: ScreenId) => void;
}) {
  const { profile, setLeague, setClass, claimQuest } = useGame();
  const toast = useToast();
  const reset = useDayReset();

  const { entries: leaderboard } = useLeaderboard(profile?.league ?? 'TH', 'rp', profile);

  if (!profile) return null;

  const stats = profile.stats[profile.league];
  const rankPosition = playerRankPosition(profile.league, profile);
  const rank = getRank(stats.rp, rankPosition);
  const info = LEAGUE_INFO[profile.league];
  const classInfo = CLASS_INFO[profile.classType];
  const topThree = leaderboard.slice(0, 3);
  const peakStats = profile.stats;
  const totalWins = peakStats.TH.wins + peakStats.EN.wins;
  const activeAccuracy = stats.games > 0 ? stats.accuracySum / stats.games : 0;

  const handleClaim = (questId: string) => {
    const result = claimQuest(questId);
    if (result.ok) {
      toast.push({ tone: 'success', title: 'รับรางวัลภารกิจแล้ว', description: 'รางวัลเข้ากระเป๋าของคุณทันที' });
    } else {
      toast.push({ tone: 'error', title: 'รับรางวัลไม่สำเร็จ', description: result.error });
    }
  };

  return (
    <div className="screen-enter space-y-7">
      <section className="relative overflow-hidden rounded-[26px] border border-line">
        <img
          src="/generated/lobby-backdrop.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#06060b] via-[#06060b]/85 to-[#06060b]/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06060b] via-transparent to-[#06060b]/40" />
        <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_320px] lg:items-end">
          <div className="max-w-xl py-4 sm:py-8">
            <p className="eyebrow">ฤดูกาลที่ 1 · ลีกคู่</p>
            <h1 className="display-2 mt-3 text-text">
              ประตูเขายังเปิดอยู่
              <br />
              <span className="text-jade">วันนี้คุณจะสลักกี่อักขระ</span>
            </h1>
            <p className="lede mt-4 max-w-[48ch] text-[#c9c5d8]">
              กลับเข้าลานประลอง ฝ่าคลื่นศัตรู ปราบบอส แล้วเก็บแต้มแรงค์ของลีก
              {profile.league === 'TH' ? 'ไทย' : 'อังกฤษ'} ให้สูงกว่าเดิม
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-3 py-1.5 text-[0.75rem] text-white backdrop-blur">
                <Icon name="trophy" size={14} className="text-gold" />
                แรงค์ {rank.labelTH}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-3 py-1.5 text-[0.75rem] text-white backdrop-blur">
                <Icon name="user" size={14} className="text-jade" />
                อันดับ {rankPosition ?? '—'} จาก {leaderboard.length} คน
              </span>
              <button
                type="button"
                onClick={() => onNavigate('leaderboard')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[0.72rem] text-jade transition hover:bg-jade/10"
              >
                ดูตารางอันดับ
                <Icon name="arrow-right" size={14} />
              </button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[320px] lg:mx-0">
            <ProfileCard profile={profile} />
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-black/45 py-2 text-[0.72rem] text-white transition hover:bg-black/60"
            >
              <Icon name="user" size={14} />
              ปรับแต่งโปรไฟล์
            </button>
          </div>
        </div>
      </section>

      <section aria-label="สถิติภาพรวม" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <StatTile
          label="Peak WPM · ลีกสยาม"
          value={formatNumber(peakStats.TH.peakWpm)}
          hint={`${formatNumber(peakStats.TH.games)} รอบที่เล่น`}
          icon="bolt"
        />
        <StatTile
          label="Peak WPM · ลีกตะวันตก"
          value={formatNumber(peakStats.EN.peakWpm)}
          hint={`${formatNumber(peakStats.EN.games)} รอบที่เล่น`}
          icon="bolt"
          tone="violet"
        />
        <StatTile label="ชนะรวมทุกลีก" value={formatNumber(totalWins)} hint="นับเฉพาะรอบที่ปราบบอสสำเร็จ" icon="trophy" tone="gold" />
        <StatTile
          label={`แม่นยำเฉลี่ย · ${info.script}`}
          value={stats.games > 0 ? `${activeAccuracy.toFixed(1)}%` : '—'}
          hint={stats.games > 0 ? 'เฉลี่ยจากทุกรอบในลีกนี้' : 'ยังไม่มีข้อมูลในลีกนี้'}
          icon="target"
          tone="jade"
        />
      </section>

      <RedeemPanel />

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-7">
        <div className="space-y-8 lg:col-span-7">
          <section>
            <SectionHeader
              eyebrow="สนามประลอง"
              title="เลือกสมรภูมิ"
              description="แรงค์และสถิติแยกกันคนละลีก เลือกภาษาที่ต้องการไต่ขั้นในรอบถัดไป"
            />
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {LEAGUES.map((league) => {
                const leagueInfo = LEAGUE_INFO[league];
                const leagueStats = profile.stats[league];
                const leagueRank = getRank(leagueStats.rp, playerRankPosition(league, profile));
                const selected = profile.league === league;
                return (
                  <button
                    key={league}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setLeague(league)}
                    className={cn(
                      'group relative overflow-hidden rounded-[20px] border p-4 text-left transition duration-150',
                      selected
                        ? 'border-jade/55 bg-jade/[0.055]'
                        : 'border-line bg-surface/70 hover:border-line-2 hover:bg-elevated/70',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-1 -top-4 font-display text-[5.5rem] leading-none text-white/[0.045]"
                    >
                      {leagueInfo.glyph}
                    </span>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[0.62rem] tracking-[0.2em] text-faint">
                          {league === 'TH' ? 'ภาษาไทย' : 'ENGLISH'}
                        </p>
                        <p className="mt-1 font-display text-lg text-text">{leagueInfo.label}</p>
                        <p className="mt-1 text-[0.68rem] leading-snug text-muted">{leagueInfo.tagline}</p>
                      </div>
                      <RankSeal rank={leagueRank} size={46} />
                    </div>
                    <div className="mt-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[0.7rem] text-muted">{leagueRank.labelTH}</p>
                        <p className="num text-[0.68rem] text-faint">{formatNumber(leagueStats.rp)} RP</p>
                      </div>
                      <ProgressBar value={leagueRank.progress} height={5} className="mt-1.5" />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-[0.65rem] text-faint">
                      <span>
                        Peak <b className="num font-medium text-text">{formatNumber(leagueStats.peakWpm)}</b> WPM
                      </span>
                      <span>{formatNumber(leagueStats.wins)} ชนะ</span>
                    </div>
                    {selected ? (
                      <span className="absolute right-3 top-3 hidden rounded-full bg-jade px-1.5 py-0.5 text-[0.58rem] font-medium text-void sm:inline">
                        กำลังแข่ง
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <SectionHeader
              eyebrow="สายวิชา"
              title="เลือกวิชาที่จะใช้"
              description="เปลี่ยนได้ทุกเมื่อก่อนลงสนาม แต่ละสายมีจุดเด่นต่างกันในลานต่อสู้"
            />
            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {CLASS_LIST.map((item) => {
                const selected = profile.classType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setClass(item.id)}
                    className={cn(
                      'group rounded-[20px] border p-4 text-left transition duration-150',
                      selected
                        ? 'bg-white/[0.05]'
                        : 'border-line bg-surface/70 hover:border-line-2 hover:bg-elevated/70',
                    )}
                    style={
                      selected
                        ? { borderColor: `${item.accent}80`, boxShadow: `inset 0 0 0 1px ${item.accent}20` }
                        : undefined
                    }
                  >
                    <span
                      className="grid h-10 w-10 place-items-center rounded-full border"
                      style={{
                        color: item.accent,
                        borderColor: selected ? `${item.accent}66` : 'var(--color-line)',
                        backgroundColor: selected ? `${item.accent}14` : 'rgba(9,9,15,0.6)',
                      }}
                    >
                      <Icon name={item.glyph} size={19} />
                    </span>
                    <p className="mt-3 font-display text-[0.98rem] text-text">{item.nameTH}</p>
                    <p className="mt-0.5 text-[0.67rem]" style={{ color: item.accent }}>
                      {item.traitTH}
                    </p>
                    <p className="mt-1.5 text-[0.7rem] leading-relaxed text-muted">{item.descTH}</p>
                    {selected ? (
                      <span className="mt-3 inline-flex items-center gap-1 text-[0.65rem]" style={{ color: item.accent }}>
                        <Icon name="check" size={13} />
                        เลือกอยู่
                      </span>
                    ) : (
                      <span className="mt-3 inline-flex items-center gap-1 text-[0.65rem] text-faint">
                        <Icon name="chevron-right" size={13} />
                        เลือกสายนี้
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section
            className="panel flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            aria-label="สรุปและเข้าสู่การต่อสู้"
          >
            <div className="min-w-0">
              <p className="text-[0.65rem] tracking-[0.16em] text-faint">พร้อมลงสนาม</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <p className="font-display text-lg text-text">
                  {info.label} · {classInfo.nameTH}
                </p>
                <ClassBadge classType={profile.classType} />
              </div>
              <p className="mt-1 text-[0.72rem] text-muted">
                แรงค์ {rank.labelTH} · <span className="num">{formatNumber(stats.rp)}</span> RP ·{' '}
                <span className="num">{formatNumber(stats.peakWpm)}</span> WPM สูงสุด
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={onStartBattle}
              className="w-full shrink-0 sm:w-auto"
              rightIcon={<Icon name="arrow-right" size={18} />}
            >
              เข้าสู่ลานประลอง
            </Button>
          </section>
        </div>

        <aside className="space-y-5 lg:col-span-5">
          <section className="panel p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">ภารกิจรายวัน</p>
                <h2 className="h-sub mt-1">เก็บรางวัลของวันนี้</h2>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[0.62rem] text-faint">
                <Icon name="clock" size={12} />
                รีเซ็ตใน {reset.label}
              </span>
            </div>
            <div className="mt-4 space-y-2.5">
              {QUEST_DEFINITIONS.map((quest) => (
                <QuestRow
                  key={quest.id}
                  quest={quest}
                  value={questProgressValue(profile.daily.progress, quest.id)}
                  claimed={profile.daily.claimed.includes(quest.id)}
                  onClaim={() => handleClaim(quest.id)}
                  compact
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('quests')}
              className="mt-4 inline-flex items-center gap-1.5 text-[0.74rem] text-jade transition hover:text-[#8ff2d1]"
            >
              ดูภารกิจทั้งหมด
              <Icon name="arrow-right" size={14} />
            </button>
          </section>

          <section className="panel p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">ผู้นำลีก</p>
                <h2 className="h-sub mt-1">{info.label}</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('leaderboard')}
                className="text-[0.7rem] text-jade transition hover:text-[#8ff2d1]"
              >
                ทั้งหมด
              </button>
            </div>
            <div className="mt-3 space-y-1">
              {topThree.map((entry) => {
                const entryRank = getRank(entry.rp, entry.rankPosition);
                const medalColor =
                  entry.position === 1 ? 'text-gold' : entry.position === 2 ? 'text-[#cfd2df]' : 'text-[#c99569]';
                return (
                  <div
                    key={entry.id}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-2 py-2',
                      entry.isPlayer && 'bg-jade/[0.06]',
                    )}
                  >
                    <span className={cn('num w-4 text-center text-[0.72rem]', medalColor)}>{entry.position}</span>
                    <Avatar avatarId={entry.avatarId} frameId={entry.frameId} size={32} decorative />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.78rem] text-text">
                        {entry.ign}
                        {entry.isPlayer ? <span className="ml-1 text-[0.58rem] text-jade">คุณ</span> : null}
                      </p>
                      <p className="truncate text-[0.62rem] text-faint">{entryRank.labelTH}</p>
                    </div>
                    <span className="num text-[0.7rem] text-muted">{formatNumber(entry.rp)}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[0.66rem] text-faint">
              <span>เงินในกระเป๋า</span>
              <span className="flex items-center gap-2">
                <CurrencyChip kind="stone" amount={profile.currencies.spiritStones} compact />
                <CurrencyChip kind="jade" amount={profile.currencies.imperialJade} compact />
              </span>
            </div>
          </section>

          <p className="px-1 text-[0.68rem] leading-relaxed text-faint">
            Aether ไม่ได้ให้รางวัลกับคนที่พิมพ์เร็วที่สุด แต่ให้รางวัลกับคนที่ยังแม่นยำเมื่อทุกอย่างพังทลาย
          </p>
        </aside>
      </div>
    </div>
  );
}
