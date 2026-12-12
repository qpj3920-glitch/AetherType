import { useState } from 'react';
import type { BattleResult, ClassType, EquippedSkins, LanguageMode } from './types';
import BattleArena from './BattleArena';

const CLASS_OPTIONS: Array<{ id: ClassType; name: string; tag: string }> = [
  { id: 'SWORD', name: 'จอมกระบี่เทวะ', tag: 'คอมโบเพิ่มดาเมจ สูงสุด 3 เท่า' },
  { id: 'MAGE', name: 'มหาจอมเวทอักขระ', tag: 'จบคำไม่พลาดเลย ได้คริติคอล 200%' },
  { id: 'TAOIST', name: 'นักพรตเต๋าหมื่นยันต์', tag: 'ฮีลทุกคำ โอกาสหยุดเวลาบอส 2 วินาที' },
];

const VFX_OPTIONS: Array<{ value: EquippedSkins['vfxSkinId']; label: string }> = [
  { value: 'DEFAULT', label: 'ปริยาย — ประกายทอง' },
  { value: 'SAKURA', label: 'ซากุระ — กลีบดอกไม้' },
  { value: 'LIGHTNING', label: 'สายฟ้า — ประจุม่วง' },
  { value: 'INK', label: 'หมึก — ละอองหมึก' },
];

const SFX_OPTIONS: Array<{ value: EquippedSkins['sfxSkinId']; label: string }> = [
  { value: 'DEFAULT', label: 'ปริยาย' },
  { value: 'MECH_BLUE', label: 'จักรกลน้ำเงิน' },
  { value: 'GUQIN', label: 'พิณกูฉิน' },
  { value: 'CRYSTAL', label: 'คริสตัล' },
];

export default function App() {
  const [language, setLanguage] = useState<LanguageMode>('TH');
  const [classType, setClassType] = useState<ClassType>('SWORD');
  const [vfxSkinId, setVfxSkinId] = useState<EquippedSkins['vfxSkinId']>('DEFAULT');
  const [sfxSkinId, setSfxSkinId] = useState<EquippedSkins['sfxSkinId']>('DEFAULT');
  const [running, setRunning] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [result, setResult] = useState<BattleResult | null>(null);

  const equippedSkins: EquippedSkins = {
    avatarId: 'avatar-ronin',
    frameId: 'frame-jade',
    bannerId: 'banner-ink',
    titleId: 'title-rune',
    vfxSkinId,
    sfxSkinId,
  };

  const startBattle = () => {
    setResult(null);
    setRunKey((key) => key + 1);
    setRunning(true);
  };

  if (running) {
    return (
      <main className="shell shell--battle">
        <BattleArena
          key={runKey}
          language={language}
          selectedClass={classType}
          equippedSkins={equippedSkins}
          onBattleEnd={(battleResult) => {
            setResult(battleResult);
            setRunning(false);
          }}
          onExit={() => setRunning(false)}
        />
      </main>
    );
  }

  const mistakes = Object.entries(result?.mistakeChars ?? {});

  return (
    <main className="shell">
      <header className="lobby__head">
        <p className="eyebrow">AetherType · สนามประลองอักขระ</p>
        <h1 className="lobby__title">พิมพ์อักขระให้เป็นดาบ แล้วปราบอสูรต่างมิติ</h1>
        <p className="lobby__lede">
          เลือกสายวิชา สกินเอฟเฟกต์ และสกินเสียง แล้วเข้าสู่สนาม ซ้อมพิมพ์ไทยและอังกฤษให้แม่นขึ้นในทุกเวฟ
          ผ่านบอสครบ 12 เวฟเพื่อรับหินอาเธอร์และแรงค์พอยต์
        </p>
      </header>

      <section className="setup" aria-label="ตั้งค่าการต่อสู้">
        <fieldset className="setup__group">
          <legend className="setup__legend">สายวิชา</legend>
          <div className="class-grid">
            {CLASS_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`class-card${classType === option.id ? ' is-selected' : ''}`}
                aria-pressed={classType === option.id}
                onClick={() => setClassType(option.id)}
              >
                <span className="class-card__code">{option.id}</span>
                <span className="class-card__name">{option.name}</span>
                <span className="class-card__tag">{option.tag}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="setup__group">
          <legend className="setup__legend">ภาษาและสกิน</legend>
          <div className="toolbar">
            <div className="segmented" role="group" aria-label="ภาษาที่ใช้พิมพ์">
              <button
                type="button"
                aria-pressed={language === 'TH'}
                onClick={() => setLanguage('TH')}
              >
                ไทย
              </button>
              <button
                type="button"
                aria-pressed={language === 'EN'}
                onClick={() => setLanguage('EN')}
              >
                English
              </button>
            </div>

            <label className="field">
              <span>เอฟเฟกต์ (VFX)</span>
              <select
                value={vfxSkinId}
                onChange={(event) => setVfxSkinId(event.target.value as EquippedSkins['vfxSkinId'])}
              >
                {VFX_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>เสียง (SFX)</span>
              <select
                value={sfxSkinId}
                onChange={(event) => setSfxSkinId(event.target.value as EquippedSkins['sfxSkinId'])}
              >
                {SFX_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
      </section>

      <div className="start-row">
        <button type="button" className="btn-accent" onClick={startBattle}>
          เข้าสู่การรบ
        </button>
        <p>ทุกเสียงและเอฟเฟกต์สังเคราะห์สดในเบราว์เซอร์ ไม่มีการโหลดไฟล์มีเดีย</p>
      </div>

      {result && (
        <section className="report" aria-labelledby="report-title">
          <p className="eyebrow">ผลลัพธ์จาก onBattleEnd(result)</p>
          <h2 id="report-title">
            {result.isWin ? 'ชัยชนะ' : 'พ่ายแพ้'} · {result.classUsed} · {result.language}
          </h2>
          <dl className="report__grid">
            <div>
              <dt>เวฟที่ผ่าน</dt>
              <dd>{result.wavesCleared}</dd>
            </div>
            <div>
              <dt>WPM</dt>
              <dd>{result.wpm}</dd>
            </div>
            <div>
              <dt>ความแม่นยำ</dt>
              <dd>{result.accuracy.toFixed(1)}%</dd>
            </div>
            <div>
              <dt>คอมโบสูงสุด</dt>
              <dd>{result.maxCombo}</dd>
            </div>
            <div>
              <dt>บอสที่ปราบ</dt>
              <dd>{result.bossesDefeated}</dd>
            </div>
            <div>
              <dt>หินอาเธอร์</dt>
              <dd>{result.earnedStones}</dd>
            </div>
            <div>
              <dt>แรงค์พอยต์</dt>
              <dd>{result.earnedRP}</dd>
            </div>
          </dl>
          <p className="report__mistakes">
            ตัวอักษรที่พลาด:{' '}
            {mistakes.length > 0
              ? mistakes.map(([char, count]) => `${char === ' ' ? '␣' : char} ×${count}`).join(' · ')
              : 'ไม่มี'}
          </p>
          <button type="button" className="btn-ghost" onClick={() => setResult(null)}>
            ล้างผลลัพธ์
          </button>
        </section>
      )}
    </main>
  );
}
