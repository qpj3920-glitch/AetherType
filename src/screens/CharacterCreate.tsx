import { useState, type FormEvent } from 'react';
import { Brand } from '../components/Brand';
import { AnnouncementBar } from '../components/AnnouncementBar';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { cn } from '../lib/cn';
import { AVATARS, CLASS_LIST, STARTER_AVATARS } from '../lib/gameData';
import { useGame } from '../state/GameContext';
import { useAuth } from '../state/AuthContext';
import type { ClassType } from '../types';

const IGN_PATTERN = /^[\p{L}\p{M}\p{N}_]+$/u;

function validateIgn(raw: string): string | null {
  const value = raw.trim();
  if (value.length < 3) return 'ชื่อต้องมีอย่างน้อย 3 ตัวอักษร';
  if (value.length > 16) return 'ชื่อต้องยาวไม่เกิน 16 ตัวอักษร';
  if (!IGN_PATTERN.test(value)) return 'ใช้ได้เฉพาะตัวอักษรไทย อังกฤษ ตัวเลข และเครื่องหมาย _';
  return null;
}

export function CharacterCreate() {
  const { createCharacter } = useGame();
  const { user, signIn, playMode, forgetPlayMode } = useAuth();
  const [ign, setIgn] = useState('');
  const [classType, setClassType] = useState<ClassType>('SWORD');
  const [avatarId, setAvatarId] = useState('av-sword');
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const activeClass = CLASS_LIST.find((item) => item.id === classType) ?? CLASS_LIST[0];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = validateIgn(ign);
    setTouched(true);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    createCharacter(ign.trim(), classType, avatarId);
  };

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="absolute inset-0">
        <img
          src="/generated/lobby-backdrop.jpg"
          alt=""
          className="h-full w-full object-cover object-center"
          decoding="async"
        />
        <div className="absolute inset-0 bg-[#06060b]/72" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06060b] via-[#06060b]/88 to-[#06060b]/45 lg:bg-gradient-to-r lg:from-[#06060b] lg:via-[#06060b]/90 lg:to-[#06060b]/50" />
      </div>

      <div className="relative mx-auto grid min-h-dvh w-full max-w-[1220px] gap-8 px-4 py-7 sm:px-8 lg:grid-cols-[1fr_0.92fr] lg:items-center lg:gap-14 lg:py-12">
        <section className="min-w-0">
          <Brand />
          <AnnouncementBar className="mt-6" />
          <p className="eyebrow mt-8 sm:mt-12">Action RPG · Typing · Roguelike</p>
          <h1 className="display-1 mt-3 max-w-[17ch] text-text">
            สลักอักขระ
            <br />
            <span className="text-jade">ปลุกพลัง Aether</span>
          </h1>
          <p className="lede mt-5 max-w-[46ch] text-[#cdc8dd]">
            ลมหายใจของคุณคือดาบ ทุกตัวอักษรที่แม่นยำคือการโจมตี ทุกครั้งที่พลาดคือช่องโหว่ให้ศัตรู
            ไต่แรงค์เก้าขั้นในลีกไทยและลีกอังกฤษด้วยตัวละครเดียว
          </p>

          <ul className="mt-8 hidden gap-3 sm:grid sm:grid-cols-3">
            {[
              { icon: 'trophy' as const, title: 'แรงค์ 9 ขั้น', detail: 'แยกอิสระ 2 ลีกภาษา' },
              { icon: 'sparkle' as const, title: 'ปรับแต่ง 5 ส่วน', detail: 'อวาตาร์ กรอบ แบนเนอร์ ฉายา สกิน' },
              { icon: 'quest' as const, title: 'รางวัลทุกวัน', detail: 'ภารกิจ 3 ข้อและร้านค้าในเกม' },
            ].map((item) => (
              <li key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 backdrop-blur-sm">
                <Icon name={item.icon} size={17} className="text-jade" />
                <p className="mt-2 text-[0.82rem] text-text">{item.title}</p>
                <p className="mt-0.5 text-[0.68rem] leading-snug text-muted">{item.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="min-w-0 pb-6 lg:pb-0">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="panel border-white/12 bg-[#0b0b13]/92 p-5 backdrop-blur-xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">ขั้นแรกของผู้เดินทาง</p>
                <h2 className="h-section mt-1.5">สร้างตัวละคร</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-jade/25 bg-jade/5 px-2.5 py-1 text-[0.75rem] text-jade">
                <Icon name="shield" size={13} />
                เริ่มต้นฟรี
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-jade/25 bg-jade/[0.06] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs text-text">
                    <Icon name="user" size={13} />{' '}
                    {user
                      ? `เล่นออนไลน์: ${user.email}`
                      : playMode === 'guest'
                        ? 'โหมดผู้เยี่ยมชม · เซฟอยู่ในเครื่องนี้'
                        : 'เล่นออนไลน์ด้วยบัญชีผู้เล่น'}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] leading-snug text-faint">
                    {user
                      ? 'เซฟซิงก์กับฐานข้อมูลจริงอัตโนมัติ'
                      : playMode === 'guest'
                        ? 'ไม่ซิงก์ขึ้นเซิร์ฟเวอร์ — ล็อกอินภายหลังได้ ระบบจะถามว่าจะนำเซฟนี้เข้ามาด้วยหรือไม่'
                        : 'เซฟซิงก์ออนไลน์และขึ้นกระดานอันดับจริง หรือเล่นออฟไลน์ด้วยเซฟในเครื่อง'}
                  </p>
                </div>
                {!user ? (
                  <div className="flex items-center gap-2">
                    {playMode === 'guest' ? (
                      <Button size="sm" variant="ghost" onClick={forgetPlayMode}>
                        ย้อนกลับ
                      </Button>
                    ) : null}
                    <Button size="sm" variant="secondary" onClick={signIn}>
                      เข้าสู่ระบบ
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="ign" className="mb-2 block text-[0.78rem] text-muted">
                ชื่อในเกม (IGN) <span className="text-faint">· 3–16 ตัวอักษร</span>
              </label>
              <input
                id="ign"
                name="ign"
                value={ign}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={16}
                placeholder="เช่น กระบี่เงาจันทร์"
                aria-invalid={touched && Boolean(error)}
                aria-describedby={touched && error ? 'ign-error' : 'ign-hint'}
                onChange={(event) => {
                  setIgn(event.target.value);
                  if (touched) setError(validateIgn(event.target.value));
                }}
                onBlur={() => {
                  setTouched(true);
                  setError(validateIgn(ign));
                }}
                className="field text-[0.95rem]"
              />
              {touched && error ? (
                <p id="ign-error" role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-coral">
                  <Icon name="alert" size={13} />
                  {error}
                </p>
              ) : (
                <p id="ign-hint" className="mt-2 text-[0.7rem] text-faint">
                  ตัวอักษรไทย อังกฤษ ตัวเลข และ _ · เปลี่ยนภายหลังไม่ได้
                </p>
              )}
            </div>

            <fieldset className="mt-6">
              <legend className="mb-2 block text-[0.78rem] text-muted">เลือกสายวิชา</legend>
              <div className="grid gap-2.5">
                {CLASS_LIST.map((info) => {
                  const selected = classType === info.id;
                  return (
                    <button
                      key={info.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setClassType(info.id);
                        const starter = STARTER_AVATARS.find((avatar) => avatar.classHint === info.id);
                        if (starter) setAvatarId(starter.id);
                      }}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition duration-150',
                        selected
                          ? 'bg-white/[0.045]'
                          : 'border-line bg-void/40 hover:border-line-2 hover:bg-white/[0.025]',
                      )}
                      style={selected ? { borderColor: `${info.accent}88`, boxShadow: `inset 0 0 0 1px ${info.accent}22` } : undefined}
                    >
                      <span
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border"
                        style={{
                          color: info.accent,
                          borderColor: selected ? `${info.accent}66` : 'var(--color-line)',
                          backgroundColor: selected ? `${info.accent}14` : 'rgba(9,9,15,0.6)',
                        }}
                      >
                        <Icon name={info.glyph} size={19} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="font-display text-[0.95rem] text-text">{info.nameTH}</span>
                          <span className="text-[0.64rem] text-faint">{info.traitTH}</span>
                        </span>
                        <span className="mt-0.5 block text-[0.7rem] leading-snug text-muted">{info.descTH}</span>
                      </span>
                      <span
                        className={cn(
                          'grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[0.6rem]',
                          selected ? 'text-void' : 'border-line text-transparent',
                        )}
                        style={selected ? { backgroundColor: info.accent, borderColor: info.accent } : undefined}
                        aria-hidden="true"
                      >
                        <Icon name="check" size={12} strokeWidth={2.4} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="mt-6">
              <legend className="mb-2 block text-[0.78rem] text-muted">เลือกอวาตาร์เริ่มต้น</legend>
              <div className="grid grid-cols-3 gap-2.5">
                {STARTER_AVATARS.map((avatar) => {
                  const selected = avatarId === avatar.id;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setAvatarId(avatar.id)}
                      className={cn(
                        'group flex flex-col items-center gap-2 rounded-xl border px-2 py-3 transition',
                        selected
                          ? 'border-jade/50 bg-jade/[0.06]'
                          : 'border-line bg-void/40 hover:border-line-2',
                      )}
                    >
                      <span
                        className={cn(
                          'overflow-hidden rounded-full border-2 transition',
                          selected ? 'border-jade' : 'border-white/10 group-hover:border-white/25',
                        )}
                        style={{ width: 52, height: 52 }}
                      >
                        <img
                          src={avatar.src}
                          alt={`อวาตาร์ ${avatar.nameTH}`}
                          width={52}
                          height={52}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span className="text-[0.68rem] leading-none text-muted">{avatar.nameTH}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-6 rounded-xl border border-line bg-void/50 px-3.5 py-3">
              <p className="text-[0.7rem] text-faint">ชุดเริ่มต้น</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 text-jade">
                  <Icon name="stone" size={14} />
                  1,600 หินวิญญาณ
                </span>
                <span className="inline-flex items-center gap-1.5 text-gold">
                  <Icon name="jade" size={14} />
                  12 หยกจักรพรรดิ
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="scroll" size={14} className="text-faint" />
                  ภารกิจรายวัน 3 ข้อ
                </span>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" className="mt-6 w-full">
              เริ่มต้นเส้นทาง · {activeClass.nameTH}
              <Icon name="arrow-right" size={18} />
            </Button>

            <p className="mt-3 text-center text-[0.66rem] leading-relaxed text-faint">
              เซฟอัตโนมัติในเบราว์เซอร์ของคุณ · Export / Import ไฟล์เซฟได้ในหน้าโปรไฟล์
            </p>
          </form>

          <p className="mt-4 text-center text-[0.66rem] text-faint">
            อวาตาร์ทั้งหมด {AVATARS.length} แบบ · ปลดล็อกเพิ่มได้ในร้านค้า
          </p>
        </section>
      </div>
    </div>
  );
}
