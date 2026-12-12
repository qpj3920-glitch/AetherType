import type { QuestDefinition, BattleResult } from '../types';

export const QUEST_DEFINITIONS: QuestDefinition[] = [
  {
    id: 'q-bosses',
    nameTH: 'ปราบบอสให้สิ้นซาก',
    descTH: 'สะสมการปราบบอสให้ครบ 3 ตัวภายในวันนี้ (นับรวมทุกลีก)',
    target: 3,
    metric: 'bosses',
    rewardStones: 600,
    rewardJade: 0,
    unit: 'ตัว',
  },
  {
    id: 'q-combo',
    nameTH: 'จังหวะที่ไม่ขาดสาย',
    descTH: 'ทำคอมโบสูงสุดให้ถึง 50 ครั้งในรอบเดียว',
    target: 50,
    metric: 'combo',
    rewardStones: 450,
    rewardJade: 1,
    unit: 'คอมโบ',
  },
  {
    id: 'q-accuracy',
    nameTH: 'แม่นยำดั่งเข็มทิศ',
    descTH: 'จบรอบด้วยความแม่นยำ 95% ขึ้นไป',
    target: 95,
    metric: 'accuracy',
    rewardStones: 350,
    rewardJade: 2,
    unit: '%',
  },
];

export const QUEST_IDS = QUEST_DEFINITIONS.map((quest) => quest.id);

export function questById(id: string): QuestDefinition | undefined {
  return QUEST_DEFINITIONS.find((quest) => quest.id === id);
}

export function advanceQuestProgress(
  progress: Record<string, number>,
  result: BattleResult,
): Record<string, number> {
  const next: Record<string, number> = { ...progress };
  for (const quest of QUEST_DEFINITIONS) {
    const current = Number.isFinite(next[quest.id]) ? next[quest.id] : 0;
    if (quest.metric === 'bosses') {
      next[quest.id] = Math.min(9999, current + Math.max(0, result.bossesDefeated));
    } else if (quest.metric === 'combo') {
      next[quest.id] = Math.max(current, Math.max(0, result.maxCombo));
    } else {
      next[quest.id] = Math.max(current, Math.max(0, result.accuracy));
    }
  }
  return next;
}

export function questProgressValue(progress: Record<string, number>, questId: string): number {
  const value = progress[questId];
  return Number.isFinite(value) ? value : 0;
}

export function isQuestComplete(quest: QuestDefinition, progress: Record<string, number>): boolean {
  return questProgressValue(progress, quest.id) >= quest.target;
}
