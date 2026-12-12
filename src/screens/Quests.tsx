import { useMemo } from 'react';
import { Button } from '../components/Button';
import { HistoryTable } from '../components/HistoryTable';
import { Icon } from '../components/Icon';
import { QuestRow } from '../components/QuestRow';
import { CurrencyChip, SectionHeader, StatTile } from '../components/primitives';
import { useToast } from '../components/Toast';
import { formatNumber } from '../lib/format';
import { isQuestComplete, QUEST_DEFINITIONS, questProgressValue } from '../lib/quests';
import { normalizeDaily } from '../lib/save';
import { useDayReset } from '../hooks/useDayReset';
import { useGame } from '../state/GameContext';
import type { ScreenId } from '../types';

export function Quests({ onNavigate }: { onNavigate: (screen: ScreenId) => void }) {
  const { profile, claimQuest } = useGame();
  const toast = useToast();
  const reset = useDayReset();

  const daily = useMemo(() => (profile ? normalizeDaily(profile.daily) : null), [profile]);

  if (!profile || !daily) return null;

  const completeCount = QUEST_DEFINITIONS.filter((quest) =>
    isQuestComplete(quest, daily.progress),
  ).length;
  const claimedCount = QUEST_DEFINITIONS.filter((quest) => daily.claimed.includes(quest.id)).length;
  const jadeRemaining = QUEST_DEFINITIONS.filter((quest) => !daily.claimed.includes(quest.id)).reduce(
    (sum, quest) => sum + quest.rewardJade,
    0,
  );

  const handleClaim = (questId: string) => {
    const result = claimQuest(questId);
    if (!result.ok) {
      toast.push({ tone: 'error', title: 'รับรางวัลไม่สำเร็จ', description: result.error });
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">ภารกิจรายวัน · รีเซ็ตเที่ยงคืน</p>
          <h1 className="display-2 mt-2 text-text">สามงานก่อนตะวันขึ้น</h1>
          <p className="lede mt-2 max-w-[54ch]">
            ความคืบหน้าอัปเดตอัตโนมัติเมื่อจบการต่อสู้ทุกรอบ ไม่ว่าจะชนะหรือแพ้
            รางวัลจะเข้ากระเป๋าก็ต่อเมื่อคุณกดรับด้วยตัวเอง
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CurrencyChip kind="stone" amount={profile.currencies.spiritStones} />
          <CurrencyChip kind="jade" amount={profile.currencies.imperialJade} />
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <StatTile
          label="ทำครบเป้าหมายแล้ว"
          value={`${completeCount} / ${QUEST_DEFINITIONS.length}`}
          hint={completeCount === QUEST_DEFINITIONS.length ? 'ครบทุกข้อแล้ว อย่าลืมกดรับรางวัล' : 'อีกนิดเดียว'}
          icon="target"
          tone="jade"
        />
        <StatTile
          label="รับรางวัลแล้ว"
          value={`${claimedCount} / ${QUEST_DEFINITIONS.length}`}
          hint={claimedCount === QUEST_DEFINITIONS.length ? 'เก็บครบทุกชิ้นของวันนี้' : 'รางวัลที่ยังไม่รับจะไม่หายจนถึงเที่ยงคืน'}
          icon="check"
          tone="gold"
        />
        <StatTile
          label="หยกจักรพรรดิที่ยังรออยู่"
          value={formatNumber(jadeRemaining)}
          hint={`รีเซ็ตในอีก ${reset.label}`}
          icon="jade"
          tone="violet"
        />
      </section>

      <section>
        <SectionHeader
          eyebrow="งานของวันนี้"
          title="เป้าหมายและรางวัล"
          description="ภารกิจทั้งสามนับรวมทุกลีก — ผลจากลีกสยามและลีกภพตะวันตกรวมอยู่ในแถบเดียวกัน"
          action={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-void/60 px-3 py-1 text-[0.7rem] text-muted">
              <Icon name="clock" size={13} />
              เหลืออีก {reset.label}
            </span>
          }
        />

        <div className="mt-4 space-y-3">
          {QUEST_DEFINITIONS.map((quest) => (
            <QuestRow
              key={quest.id}
              quest={quest}
              value={questProgressValue(daily.progress, quest.id)}
              claimed={daily.claimed.includes(quest.id)}
              onClaim={() => handleClaim(quest.id)}
            />
          ))}
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="panel p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow">ประวัติล่าสุด</p>
              <h2 className="h-sub mt-1">ผลการต่อสู้ที่ป้อนเข้าภารกิจ</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('lobby')}
              className="shrink-0 text-[0.72rem] text-jade transition hover:text-[#8ff2d1]"
            >
              ลงสนาม →
            </button>
          </div>
          <HistoryTable
            entries={profile.history}
            limit={8}
            emptyText="ยังไม่มีรอบที่จบ — กลับไปที่หอคอยแล้วกดเข้าสนามเพื่อเริ่มภารกิจแรก"
          />
        </div>

        <div className="panel flex flex-col gap-3 p-4 sm:p-5">
          <p className="eyebrow">กติกาที่ควรรู้</p>
          <ul className="space-y-2.5 text-[0.78rem] leading-relaxed text-muted">
            <li className="flex gap-2.5">
              <Icon name="info" size={15} className="mt-0.5 shrink-0 text-jade" />
              ภารกิจรีเซ็ตอัตโนมัติเมื่อขึ้นวันใหม่ตามเวลาท้องถิ่น และความคืบหน้าจะเริ่มจากศูนย์
            </li>
            <li className="flex gap-2.5">
              <Icon name="info" size={15} className="mt-0.5 shrink-0 text-jade" />
              ภารกิจคอมโบและความแม่นยำใช้ค่าที่ดีที่สุดในรอบเดียว ไม่สะสมข้ามรอบ
            </li>
            <li className="flex gap-2.5">
              <Icon name="info" size={15} className="mt-0.5 shrink-0 text-jade" />
              ภารกิจปราบบอสสะสมข้ามรอบได้จนครบเป้าหมายภายในวันเดียว
            </li>
            <li className="flex gap-2.5">
              <Icon name="info" size={15} className="mt-0.5 shrink-0 text-gold" />
              หยกจักรพรรดิมีทางเดียวคือภารกิจรายวัน — ใช้ซื้อของในตำนานในร้านค้า
            </li>
          </ul>
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Button variant="gold" size="sm" onClick={() => onNavigate('shop')}>
              <Icon name="shop" size={15} />
              ใช้รางวัลที่ร้านค้า
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('leaderboard')}>
              ดูอันดับ
            </Button>
          </div>
        </div>
      </section>

      <p className="px-1 text-[0.66rem] leading-relaxed text-faint">
        ความคืบหน้าถูกบันทึกไว้ในเบราว์เซอร์นี้ทันทีทุกครั้งที่จบรอบ — หากเปลี่ยนเครื่อง ให้ Export เซฟจากหน้าโปรไฟล์
      </p>
    </div>
  );
}
