import { useEffect, useState } from 'react';
import { Icon } from './components/Icon';
import { CLASS_INFO, LEAGUE_INFO, SFX_LABELS, VFX_LABELS } from './lib/gameData';
import type { BattleArenaProps, BattleResult, ClassType, LanguageMode } from './types';

const TH_POOL = 'กขคงจฉชซญดตถทนบปผพฟมยรลวสหอฮะาิีึืุู่้๊๋์';
const EN_POOL = 'abcdefghijklmnopqrstuvwxyz';

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomMistakes(language: LanguageMode, count: number): Record<string, number> {
  const pool = language === 'TH' ? TH_POOL : EN_POOL;
  const output: Record<string, number> = {};
  for (let index = 0; index < count; index += 1) {
    const char = pool.charAt(rand(0, pool.length - 1));
    output[char] = (output[char] ?? 0) + rand(1, 3);
  }
  return output;
}

function makeResult(isWin: boolean, language: LanguageMode, classUsed: ClassType): BattleResult {
  const wavesCleared = isWin ? rand(4, 8) : rand(1, 4);
  const bossesDefeated = isWin ? rand(1, 3) : rand(0, 1);
  const wpm = isWin ? rand(46, 118) : rand(34, 92);
  const accuracy = Number((isWin ? 88 + Math.random() * 11 : 72 + Math.random() * 20).toFixed(1));
  const maxCombo = isWin ? rand(32, 146) : rand(10, 62);
  return {
    isWin,
    language,
    classUsed,
    wavesCleared,
    wpm,
    accuracy,
    maxCombo,
    bossesDefeated,
    mistakeChars: randomMistakes(language, rand(3, 6)),
    earnedStones: isWin ? 200 + wavesCleared * 65 + bossesDefeated * 100 : 50 + wavesCleared * 20,
    earnedRP: isWin ? 26 + wavesCleared * 3 + bossesDefeated * 6 : -(8 + wavesCleared * 3),
  };
}

export default function BattleArena({
  language,
  selectedClass,
  equippedSkins,
  onBattleEnd,
  onExit,
}: BattleArenaProps) {
  const [busy, setBusy] = useState(false);
  const league = LEAGUE_INFO[language];
  const classInfo = CLASS_INFO[selectedClass];

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onExit]);

  const simulate = (isWin: boolean) => {
    if (busy) return;
    setBusy(true);
    window.setTimeout(() => {
      onBattleEnd(makeResult(isWin, language, selectedClass));
    }, 700);
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-void">
      <img
        src="/generated/lobby-backdrop.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-25 blur-[2px]"
        decoding="async"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-void/60 via-void/85 to-void" />

      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-void/60 px-4 text-sm text-muted backdrop-blur transition hover:border-line-2 hover:text-text"
        >
          <Icon name="arrow-left" size={16} />
          ออกจากลาน
        </button>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-line bg-void/60 px-3 py-1.5 text-[0.7rem] text-muted backdrop-blur">
            {language} · {league.label}
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.7rem] backdrop-blur"
            style={{
              borderColor: `${classInfo.accent}55`,
              backgroundColor: `${classInfo.accent}12`,
              color: classInfo.accent,
            }}
          >
            <Icon name={classInfo.glyph} size={13} />
            {classInfo.nameTH}
          </span>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-12 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/5 px-3 py-1 text-[0.66rem] text-gold">
          <Icon name="sparkle" size={12} />
          เวทีจำลองสำหรับทดสอบระบบ
        </span>
        <h1 className="display-2 mt-4">ลานประลอง Aether</h1>
        <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-muted">
          หน้านี้ใช้ Props ชุดเดียวกับ <code className="rounded bg-white/5 px-1.5 py-0.5 text-[0.78em] text-jade">BattleArena</code>{' '}
          จริง ผลการต่อสู้จะถูกส่งเข้าระบบรางวัล แรงค์ และภารกิจทันที
        </p>

        <div className="relative mt-8 grid h-44 w-44 place-items-center">
          <span
            className="absolute inset-0 rounded-full opacity-40"
            style={{
              background: `conic-gradient(from 0deg, transparent, ${classInfo.accent}, transparent 45%)`,
              animation: 'frame-spin 7s linear infinite',
            }}
            aria-hidden="true"
          />
          <span className="absolute inset-2 rounded-full border border-line bg-[#08080f]/85 backdrop-blur" />
          <span className="absolute inset-5 rounded-full border border-dashed border-white/10" aria-hidden="true" />
          <span className={`relative ${busy ? 'animate-pulse' : ''}`} style={{ color: classInfo.accent }}>
            <Icon name={classInfo.glyph} size={58} strokeWidth={1.2} />
          </span>
        </div>

        <div className="mt-6 flex items-center gap-2" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={`h-1.5 w-10 rounded-full ${busy ? 'animate-pulse bg-jade' : 'bg-line-2'}`}
              style={{ animationDelay: `${index * 120}ms` }}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-[0.68rem] text-muted">
            <Icon name="sparkle" size={13} className="text-violet" />
            VFX · {VFX_LABELS[equippedSkins.vfxSkinId]}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-[0.68rem] text-muted">
            <Icon name="music" size={13} className="text-gold" />
            SFX · {SFX_LABELS[equippedSkins.sfxSkinId]}
          </span>
        </div>

        <div className="mt-9 flex w-full max-w-md flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => simulate(true)}
            disabled={busy}
            className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-jade px-6 text-[0.95rem] font-medium text-[#04140f] transition hover:bg-[#7bf0c8] disabled:opacity-50"
          >
            <Icon name="check" size={18} strokeWidth={2.2} />
            จำลองชัยชนะ
          </button>
          <button
            type="button"
            onClick={() => simulate(false)}
            disabled={busy}
            className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full border border-coral/40 bg-coral/10 px-6 text-[0.95rem] font-medium text-coral transition hover:bg-coral/15 disabled:opacity-50"
          >
            <Icon name="flame" size={18} />
            จำลองความพ่ายแพ้
          </button>
        </div>

        <p className="mt-5 text-[0.7rem] leading-relaxed text-faint" aria-live="polite">
          {busy ? 'กำลังตัดสินผลการต่อสู้…' : 'ผลลัพธ์จะถูกสุ่มตามผลแพ้/ชนะ แล้วส่งกลับผ่าน onBattleEnd(result)'}
        </p>
      </main>
    </div>
  );
}
