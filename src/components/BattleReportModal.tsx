import { Button } from './Button';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { ProgressBar } from './primitives';
import { formatNumber, formatDecimal, formatSigned } from '../lib/format';
import { CLASS_INFO, LEAGUE_INFO } from '../lib/gameData';
import type { BattleReport } from '../state/GameContext';

export function BattleReportModal({
  report,
  onClose,
  onAgain,
}: {
  report: BattleReport;
  onClose: () => void;
  onAgain: () => void;
}) {
  const { result } = report;
  const league = LEAGUE_INFO[result.language];
  const classInfo = CLASS_INFO[result.classUsed];
  const rpDelta = report.rpAfter - report.rpBefore;
  const rankUp =
    report.rankAfter.tierIndex > report.rankBefore.tierIndex ||
    (report.rankAfter.tierIndex === report.rankBefore.tierIndex &&
      report.rankAfter.subIndex > report.rankBefore.subIndex);
  const rankDown =
    report.rankAfter.tierIndex < report.rankBefore.tierIndex ||
    (report.rankAfter.tierIndex === report.rankBefore.tierIndex &&
      report.rankAfter.subIndex < report.rankBefore.subIndex);
  const changedQuests = report.questUpdates.filter((quest) => quest.after !== quest.before);

  return (
    <Modal
      open
      onClose={onClose}
      title={result.isWin ? 'ชัยชนะเหนือคลื่นอักขระ' : 'พ่ายแพ้ แต่ยังไม่จบ'}
      description={`${league.label} · ${classInfo.nameTH} · ฝ่าได้ ${result.wavesCleared} คลื่น`}
      size="wide"
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onAgain} leftIcon={<Icon name="reset" size={16} />}>
            สู้ต่ออีกรอบ
          </Button>
          <Button variant="primary" onClick={onClose} data-autofocus>
            กลับล็อบบี้
          </Button>
        </div>
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p
            className={`font-display text-[2.4rem] leading-none ${result.isWin ? 'text-jade' : 'text-coral'}`}
            style={{ textShadow: result.isWin ? '0 0 40px rgba(94,227,179,0.25)' : '0 0 40px rgba(255,143,125,0.2)' }}
          >
            {result.isWin ? 'ชนะ' : 'แพ้'}
          </p>
          <p className="mt-2 text-sm text-muted">
            {result.isWin ? 'บอสล้มลง อักขระยังคงไหลต่อเนื่อง' : 'คลื่นยังแรงเกินไป กลับไปซ้อมจังหวะแล้วลองใหม่'}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.7rem] ${
            result.isWin ? 'border-jade/40 bg-jade/10 text-jade' : 'border-coral/40 bg-coral/10 text-coral'
          }`}
        >
          <Icon name={result.isWin ? 'trophy' : 'flame'} size={14} />
          {result.isWin ? 'Victory' : 'Defeat'}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'WPM', value: formatNumber(result.wpm), tone: 'text-text' },
          { label: 'ความแม่นยำ', value: `${formatDecimal(result.accuracy)}%`, tone: 'text-jade' },
          { label: 'คอมโบสูงสุด', value: formatNumber(result.maxCombo), tone: 'text-violet' },
          { label: 'บอสที่ปราบ', value: `${formatNumber(result.bossesDefeated)} ตัว`, tone: 'text-gold' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-line bg-void/50 px-3 py-3">
            <p className="text-[0.66rem] text-faint">{stat.label}</p>
            <p className={`num mt-1.5 font-display text-lg ${stat.tone}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-line bg-void/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.66rem] text-faint">รางวัลทันที</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-sm text-jade">
                <Icon name="stone" size={15} />
                <span className="num font-medium">+{formatNumber(result.earnedStones)}</span>
                <span className="text-[0.7rem] text-muted">หินวิญญาณ</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-sm ${rpDelta >= 0 ? 'text-gold' : 'text-coral'}`}
              >
                <Icon name="trophy" size={15} />
                <span className="num font-medium">{formatSigned(rpDelta)}</span>
                <span className="text-[0.7rem] text-muted">RP</span>
              </span>
              {report.expBonus && report.expBonus > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-jade/40 bg-jade/10 px-2.5 py-1 text-[0.68rem] text-jade">
                  <Icon name="bolt" size={12} />
                  บูสต์ EXP ×{report.boostMultiplier} (+{report.expBonus})
                </span>
              ) : null}
              {report.levelAfter > report.levelBefore ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet/40 bg-violet/10 px-2.5 py-1 text-[0.68rem] text-violet">
                  <Icon name="star" size={12} />
                  เลเวล {report.levelBefore} → {report.levelAfter}
                </span>
              ) : null}
            </div>
          </div>
          <div className="text-right">
            <p className="text-[0.66rem] text-faint">แรงค์{rankChangeWord(rpDelta)}</p>
            <p className="mt-1 font-display text-sm text-text">{report.rankAfter.labelTH}</p>
            {rankUp ? (
              <span className="mt-1 inline-flex items-center gap-1 text-[0.66rem] text-gold">
                <Icon name="arrow-right" size={12} />
                เลื่อนขั้นแล้ว
              </span>
            ) : rankDown ? (
              <span className="mt-1 inline-flex items-center gap-1 text-[0.66rem] text-coral">
                <Icon name="arrow-left" size={12} />
                ลดขั้นลง
              </span>
            ) : (
              <span className="mt-1 block text-[0.64rem] text-faint">
                {formatNumber(report.rpAfter)} / {formatNumber(report.rankAfter.bandEnd)} RP
              </span>
            )}
          </div>
        </div>
        <ProgressBar value={report.rankAfter.progress} tone={rankDown ? 'coral' : 'jade'} className="mt-3" height={6} />
      </div>

      {changedQuests.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 text-[0.7rem] text-faint">ความคืบหน้าภารกิจรายวัน</p>
          <div className="space-y-2">
            {changedQuests.map((quest) => (
              <div key={quest.questId} className="rounded-xl border border-line bg-void/40 px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 truncate text-[0.78rem] text-text">{quest.nameTH}</p>
                  {quest.completedNow ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[0.66rem] text-gold">
                      <Icon name="sparkle" size={12} />
                      สำเร็จแล้ว
                    </span>
                  ) : (
                    <span className="num shrink-0 text-[0.66rem] text-faint">
                      {quest.after >= 100 ? Math.round(quest.after) : Math.floor(quest.after)}/{quest.target}
                    </span>
                  )}
                </div>
                <ProgressBar
                  value={quest.after / quest.target}
                  tone={quest.completedNow ? 'gold' : 'jade'}
                  height={4}
                  className="mt-2"
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function rankChangeWord(delta: number): string {
  if (delta > 0) return 'เพิ่มขึ้น';
  if (delta < 0) return 'ลดลง';
  return 'คงเดิม';
}
