import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import type { BattleResult, ClassType, EquippedSkins, LanguageMode } from './types';
import { BattleEngine } from './game/engine';
import type { BattleEvent, BattleSnapshot, CardId } from './game/engine';
import { clusterize, TOTAL_WAVES } from './game/words';
import type { BossSkill } from './game/words';
import { SoundEngine } from './SoundEngine';

export interface BattleArenaProps {
  language: LanguageMode;
  selectedClass: ClassType;
  equippedSkins: EquippedSkins;
  onBattleEnd: (result: BattleResult) => void;
  onExit: () => void;
}

interface Copy {
  exit: string;
  mute: string;
  unmute: string;
  wave: string;
  hint: string;
  touch: string;
  wpm: string;
  accuracy: string;
  combo: string;
  cast: string;
  frozen: string;
  draftKicker: string;
  draftTitle: string;
  draftSub: string;
  pick: string;
  owned: string;
  victory: string;
  defeat: string;
  summary: string;
  wavesCleared: string;
  bosses: string;
  maxCombo: string;
  mistakes: string;
  noMistakes: string;
  stones: string;
  rp: string;
  claim: string;
  claimHint: string;
  elite: string;
  target: string;
}

const COPY: Record<LanguageMode, Copy> = {
  TH: {
    exit: 'ออกจากการต่อสู้',
    mute: 'ปิดเสียง',
    unmute: 'เปิดเสียง',
    wave: 'เวฟ',
    hint: 'พิมพ์ตามอักขระ · Backspace แก้ตัวอักษร · Esc ออก',
    touch: 'แตะเพื่อเปิดแป้นพิมพ์',
    wpm: 'WPM',
    accuracy: 'ความแม่นยำ',
    combo: 'คอมโบ',
    cast: 'บอสกำลังร่าย',
    frozen: 'หยุดเวลา',
    draftKicker: 'หว่างเวฟ',
    draftTitle: 'เลือกการ์ดบัฟ 1 ใบ จาก 3 ใบ',
    draftSub: 'การ์ดที่เลือกติดตัวไปจนจบการรบ',
    pick: 'เลือกการ์ดนี้',
    owned: 'การ์ดที่ครอบครอง',
    victory: 'ชัยชนะ',
    defeat: 'พ่ายแพ้',
    summary: 'สรุปการรบ',
    wavesCleared: 'เวฟที่ผ่าน',
    bosses: 'บอสที่ปราบ',
    maxCombo: 'คอมโบสูงสุด',
    mistakes: 'ตัวอักษรที่พลาดบ่อย',
    noMistakes: 'ไม่มีตัวอักษรที่พลาดเลย',
    stones: 'หินอาเธอร์',
    rp: 'แรงค์พอยต์',
    claim: 'รับรางวัลและกลับหน้าหลัก',
    claimHint: 'ผลการรบจะถูกส่งกลับหน้าหลักทันทีที่กดปุ่ม',
    elite: 'บอส',
    target: 'คำเป้าหมาย',
  },
  EN: {
    exit: 'Leave the fight',
    mute: 'Mute sound',
    unmute: 'Unmute sound',
    wave: 'Wave',
    hint: 'Type the runes · Backspace to fix · Esc to leave',
    touch: 'Tap to open the keyboard',
    wpm: 'WPM',
    accuracy: 'Accuracy',
    combo: 'Combo',
    cast: 'Boss is casting',
    frozen: 'Time stop',
    draftKicker: 'Between waves',
    draftTitle: 'Choose 1 of 3 buff cards',
    draftSub: 'The card stays with you for the rest of the run.',
    pick: 'Take this card',
    owned: 'Cards owned',
    victory: 'Victory',
    defeat: 'Defeat',
    summary: 'Battle report',
    wavesCleared: 'Waves cleared',
    bosses: 'Bosses bested',
    maxCombo: 'Best combo',
    mistakes: 'Most missed letters',
    noMistakes: 'Not a single letter missed',
    stones: 'Aether stones',
    rp: 'Rank points',
    claim: 'Claim rewards and return',
    claimHint: 'The result is sent to the main screen when you press this.',
    elite: 'BOSS',
    target: 'Target word',
  },
};

const CLASS_INFO: Record<
  ClassType,
  { name: Record<LanguageMode, string>; passive: Record<LanguageMode, string> }
> = {
  SWORD: {
    name: { TH: 'จอมกระบี่เทวะ', EN: 'Sword Sovereign' },
    passive: {
      TH: 'คอมโบเพิ่มดาเมจ สูงสุด 3 เท่า',
      EN: 'Combo stacks damage up to 3×',
    },
  },
  MAGE: {
    name: { TH: 'มหาจอมเวทอักขระ', EN: 'Rune Archmage' },
    passive: {
      TH: 'จบคำแบบไม่พลาดเลย = คริติคอล 200%',
      EN: 'A flawless word crits for 200%',
    },
  },
  TAOIST: {
    name: { TH: 'นักพรตเต๋าหมื่นยันต์', EN: 'Talisman Sage' },
    passive: {
      TH: 'ฮีลทุกคำ + โอกาสหยุดเวลาบอส 2 วินาที',
      EN: 'Heal each word, chance to freeze boss time',
    },
  },
};

const SKILL_INFO: Record<BossSkill, { name: Record<LanguageMode, string>; note: Record<LanguageMode, string> }> = {
  STONE_ARMOR: {
    name: { TH: 'เกราะศิลา', EN: 'Stone Armor' },
    note: { TH: 'ผิด 1 ตัว รีเซ็ตทั้งคำ', EN: 'One mistype resets the word' },
  },
  ILLUSION_MIST: {
    name: { TH: 'หมอกมายา', EN: 'Illusion Mist' },
    note: { TH: 'ครึ่งหลังของคำถูกบดบัง', EN: 'The back half is blurred' },
  },
  KILL_INTENT: {
    name: { TH: 'จิตสังหาร', EN: 'Killing Intent' },
    note: { TH: 'บอสเร่งร่าย 1.5 เท่าเป็นช่วง ๆ', EN: 'Casts 1.5× faster in bursts' },
  },
};

interface Palette {
  primary: string;
  secondary: string;
  glow: string;
  shape: 'spark' | 'petal' | 'bolt' | 'ink';
}

const VFX_PALETTE: Record<EquippedSkins['vfxSkinId'], Palette> = {
  DEFAULT: { primary: '#e8b44a', secondary: '#7fe3c2', glow: 'rgba(232,180,74,0.45)', shape: 'spark' },
  SAKURA: { primary: '#f3a6c0', secondary: '#ffe2ec', glow: 'rgba(243,166,192,0.48)', shape: 'petal' },
  LIGHTNING: { primary: '#a99bff', secondary: '#e6e2ff', glow: 'rgba(169,155,255,0.5)', shape: 'bolt' },
  INK: { primary: '#cbb58c', secondary: '#6f8478', glow: 'rgba(203,181,140,0.32)', shape: 'ink' },
};

const BOSS_TINT: Record<EquippedSkins['vfxSkinId'], { a: string; b: string }> = {
  DEFAULT: { a: '#c9a15a', b: '#8fd7bd' },
  SAKURA: { a: '#d68aa5', b: '#ffd8e6' },
  LIGHTNING: { a: '#8b7fe0', b: '#cfc9ff' },
  INK: { a: '#8a7a5c', b: '#6c7d72' },
};

const CARD_ICON: Record<CardId, ReactNode> = {
  SOUL_SIPHON: (
    <>
      <path d="M12 3c3.2 4.2 6 6.7 6 10a6 6 0 0 1-12 0c0-3.3 2.8-5.8 6-10Z" />
      <path d="M9.5 14a2.6 2.6 0 0 0 2.5 2.6" />
    </>
  ),
  EXECUTIONER: (
    <>
      <path d="M5 19l5.5-5.5" />
      <path d="M14 4l6 6-8 8H6v-6l8-8Z" />
      <path d="M12 8l4 4" />
    </>
  ),
  QI_BARRIER: (
    <>
      <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3Z" />
      <path d="M9 12h6" />
    </>
  ),
  OVERDRIVE: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />,
  SWIFT_HAND: (
    <>
      <path d="M3 8h7M3 12h9M3 16h6" />
      <path d="M16 8l4 4-4 4" />
    </>
  ),
  IRON_BODY: (
    <>
      <path d="M12 3l7 3v6c0 4-3 6-7 9-4-3-7-5-7-9V6l7-3Z" />
      <path d="M9 10h6M9 14h6" />
    </>
  ),
  FROST_TOUCH: (
    <>
      <path d="M12 2v20M4 7l16 10M20 7 4 17" />
      <circle cx="12" cy="12" r="2.4" />
    </>
  ),
  CRIT_ECHO: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v4M12 19v4M1 12h4M19 12h4" />
    </>
  ),
  TIME_DILATION: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
};

function polygonPoints(sides: number, radius: number, rotation = -Math.PI / 2): string {
  return Array.from({ length: sides }, (_, index) => {
    const angle = rotation + (index / sides) * Math.PI * 2;
    return `${(120 + Math.cos(angle) * radius).toFixed(2)},${(120 + Math.sin(angle) * radius).toFixed(2)}`;
  }).join(' ');
}

function BossSigil({ tier, elite }: { tier: number; elite: boolean }) {
  const sides = Math.min(8, 3 + tier);
  return (
    <svg
      className={`boss-sigil${elite ? ' is-elite' : ''}`}
      viewBox="0 0 240 240"
      fill="none"
      role="presentation"
    >
      <circle className="sigil__glow" cx="120" cy="120" r="86" />
      <g className="sigil__spin sigil__spin--slow">
        <circle
          cx="120"
          cy="120"
          r="96"
          stroke="var(--boss-a)"
          strokeWidth="1"
          strokeDasharray="2 9"
          opacity="0.7"
        />
        {Array.from({ length: 8 }, (_, index) => {
          const angle = (index / 8) * Math.PI * 2;
          return (
            <circle
              key={index}
              cx={120 + Math.cos(angle) * 96}
              cy={120 + Math.sin(angle) * 96}
              r="2"
              fill="var(--boss-b)"
              opacity="0.9"
            />
          );
        })}
      </g>
      <g className="sigil__spin sigil__spin--fast">
        <polygon points={polygonPoints(sides, 76)} stroke="var(--boss-b)" strokeWidth="1.4" opacity="0.85" />
      </g>
      <polygon
        points={polygonPoints(sides, 48, Math.PI / 2)}
        stroke="var(--boss-a)"
        strokeWidth="1"
        strokeDasharray="3 6"
        opacity="0.8"
      />
      <ellipse className="sigil__eye" cx="120" cy="120" rx="18" ry="7" fill="var(--boss-b)" />
      <circle cx="120" cy="120" r="3.4" fill="var(--accent)" />
      {elite && (
        <circle
          cx="120"
          cy="120"
          r="108"
          stroke="var(--accent)"
          strokeWidth="1"
          strokeDasharray="1 7"
          opacity="0.55"
        />
      )}
    </svg>
  );
}

function PlayerSigil({ classType, hp }: { classType: ClassType; hp: number }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, hp));
  const glyph =
    classType === 'SWORD' ? (
      <>
        <path d="M60 24v44" />
        <path d="M48 68h24" />
        <path d="M60 68v18" />
        <circle cx="60" cy="92" r="4" />
      </>
    ) : classType === 'MAGE' ? (
      <>
        <circle cx="60" cy="58" r="13" />
        <path d="M60 28v10M60 88v10M30 58h10M90 58h10" />
        <path d="M39 37l7 7M81 37l-7 7M39 79l7-7M81 79l-7-7" />
      </>
    ) : (
      <>
        <circle cx="60" cy="60" r="22" />
        <path d="M60 38a11 11 0 0 0 0 22 11 11 0 0 1 0 22" />
        <circle cx="60" cy="49" r="2.6" fill="var(--accent)" stroke="none" />
        <circle cx="60" cy="71" r="2.6" fill="var(--accent)" stroke="none" />
      </>
    );

  return (
    <svg viewBox="0 0 120 120" className="player-sigil" fill="none" role="presentation">
      <circle cx="60" cy="60" r="52" fill="var(--surface-2)" stroke="var(--border-strong)" />
      <circle cx="60" cy="60" r={radius} stroke="var(--border)" strokeWidth="3" />
      <circle
        cx="60"
        cy="60"
        r={radius}
        stroke={clamped < 0.3 ? 'var(--danger)' : 'var(--accent-2)'}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${circumference * clamped} ${circumference}`}
        transform="rotate(-90 60 60)"
      />
      <g stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round">
        {glyph}
      </g>
    </svg>
  );
}

function CardIcon({ id }: { id: CardId }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {CARD_ICON[id]}
    </svg>
  );
}

type ParticleKind = 'spark' | 'petal' | 'bolt' | 'ink' | 'ring' | 'number' | 'tracer';

interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  accent: string;
  text: string;
  crit: boolean;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  angle: number;
  spin: number;
  gravity: number;
}

function blankParticle(): Particle {
  return {
    active: false,
    kind: 'spark',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    size: 6,
    color: '#fff',
    accent: '#fff',
    text: '',
    crit: false,
    sx: 0,
    sy: 0,
    tx: 0,
    ty: 0,
    t: 0,
    angle: 0,
    spin: 0,
    gravity: 0,
  };
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  const ratio = Math.max(0, p.life / p.maxLife);
  const progress = 1 - ratio;
  ctx.save();
  ctx.globalAlpha = Math.min(1, ratio * 2.2);

  if (p.kind === 'spark') {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(1, p.size * 0.3);
    ctx.lineCap = 'round';
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
    ctx.stroke();
  } else if (p.kind === 'petal') {
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'bolt') {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    const length = p.size * 1.8;
    const nx = Math.cos(p.angle);
    const ny = Math.sin(p.angle);
    const px = -ny;
    const py = nx;
    ctx.beginPath();
    ctx.moveTo(p.x - nx * length * 0.5, p.y - ny * length * 0.5);
    for (let i = 1; i <= 4; i += 1) {
      const t = i / 4;
      const wobble = (i % 2 === 0 ? 1 : -1) * length * 0.12;
      ctx.lineTo(
        p.x - nx * length * 0.5 + nx * length * t + px * wobble,
        p.y - ny * length * 0.5 + ny * length * t + py * wobble,
      );
    }
    ctx.stroke();
  } else if (p.kind === 'ink') {
    const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 1.6);
    gradient.addColorStop(0, p.color);
    gradient.addColorStop(1, 'rgba(8,12,10,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha *= 0.55;
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.8 + progress), 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.kind === 'ring') {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(1, 3 * ratio);
    ctx.shadowColor = p.accent;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8 + p.size * progress, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.kind === 'number') {
    ctx.font = `${p.crit ? 800 : 700} ${p.size}px "IBM Plex Sans Thai", "Noto Sans Thai", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.color;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 6;
    ctx.fillText(p.text, p.x, p.y);
  } else {
    const t = Math.min(1, p.t);
    const eased = 1 - Math.pow(1 - t, 3);
    const hx = p.sx + (p.tx - p.sx) * eased;
    const hy = p.sy + (p.ty - p.sy) * eased;
    const gradient = ctx.createLinearGradient(p.sx, p.sy, hx, hy);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.7, p.color);
    gradient.addColorStop(1, p.accent);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.shadowColor = p.accent;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(p.sx, p.sy);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(hx, hy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

interface Banner {
  id: number;
  title: string;
  sub: string;
  elite: boolean;
}

const FIXED_STEP = 1 / 60;

export function BattleArena({
  language,
  selectedClass,
  equippedSkins,
  onBattleEnd,
  onExit,
}: BattleArenaProps) {
  const text = COPY[language];
  const classInfo = CLASS_INFO[selectedClass];
  const palette = VFX_PALETTE[equippedSkins.vfxSkinId];
  const bossTint = BOSS_TINT[equippedSkins.vfxSkinId];

  const [engine] = useState(
    () =>
      new BattleEngine({
        language,
        classType: selectedClass,
        skins: equippedSkins,
      }),
  );
  const [snap, setSnap] = useState<BattleSnapshot>(() => engine.getSnapshot());
  const [banner, setBanner] = useState<Banner | null>(null);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const [isTouch] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enemyRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const soundRef = useRef<SoundEngine | null>(null);

  useEffect(() => {
    const sound = new SoundEngine({
      classType: selectedClass,
      sfxSkin: equippedSkins.sfxSkinId,
    });
    sound.setMuted(mutedRef.current);
    soundRef.current = sound;

    const unlock = () => {
      void sound.unlock();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      sound.dispose();
      if (soundRef.current === sound) soundRef.current = null;
    };
  }, [selectedClass, equippedSkins.sfxSkinId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const root = rootRef.current;
    if (!canvas || !stage || !root) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const copy = COPY[language];
    const fx = VFX_PALETTE[equippedSkins.vfxSkinId];
    const shape = fx.shape;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = motionQuery.matches;
    const onMotionChange = (event: MediaQueryListEvent) => {
      reduce = event.matches;
    };
    motionQuery.addEventListener('change', onMotionChange);

    let width = 1;
    let height = 1;
    let dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(root);

    const pool: Particle[] = Array.from({ length: 360 }, blankParticle);
    let cursor = 0;
    const takeParticle = (): Particle => {
      for (let i = 0; i < pool.length; i += 1) {
        const candidate = pool[(cursor + i) % pool.length];
        if (!candidate.active) {
          cursor = (cursor + i + 1) % pool.length;
          return candidate;
        }
      }
      const recycled = pool[cursor];
      cursor = (cursor + 1) % pool.length;
      return recycled;
    };

    const emit = (config: Partial<Particle> & { kind: ParticleKind }): Particle => {
      const particle = takeParticle();
      Object.assign(particle, blankParticle(), config, { active: true });
      return particle;
    };

    const pointOf = (element: Element | null): { x: number; y: number } => {
      const canvasRect = canvas.getBoundingClientRect();
      if (!element) return { x: width / 2, y: height / 2 };
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left - canvasRect.left + rect.width / 2,
        y: rect.top - canvasRect.top + rect.height / 2,
      };
    };

    const burst = (
      point: { x: number; y: number },
      count: number,
      color: string,
      accent: string,
      power: number,
    ) => {
      if (reduce) count = Math.max(2, Math.ceil(count / 3));
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (36 + Math.random() * 130) * power;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        emit({
          kind: shape,
          x: point.x,
          y: point.y,
          vx,
          vy,
          life: 0.3 + Math.random() * 0.4,
          maxLife: 0.7,
          size: 2.6 + Math.random() * 4,
          color,
          accent,
          angle: shape === 'bolt' ? Math.atan2(vy, vx) : Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 7,
          gravity: shape === 'petal' ? 34 : shape === 'ink' ? -12 : 60,
        });
      }
    };

    const ring = (
      point: { x: number; y: number },
      color: string,
      accent: string,
      size: number,
    ) => {
      emit({
        kind: 'ring',
        x: point.x,
        y: point.y,
        life: 0.55,
        maxLife: 0.55,
        size,
        color,
        accent,
      });
    };

    const floatNumber = (
      value: string,
      x: number,
      y: number,
      crit: boolean,
      color: string,
    ) => {
      emit({
        kind: 'number',
        x,
        y,
        vx: (Math.random() - 0.5) * 14,
        vy: -48,
        life: 0.95,
        maxLife: 0.95,
        size: crit ? 30 : 22,
        color,
        accent: color,
        text: value,
        crit,
      });
    };

    const tracer = () => {
      const from = pointOf(wordRef.current);
      const to = pointOf(enemyRef.current);
      emit({
        kind: 'tracer',
        sx: from.x,
        sy: from.y,
        tx: to.x,
        ty: to.y,
        t: 0,
        life: 0.26,
        maxLife: 0.26,
        color: fx.primary,
        accent: fx.secondary,
      });
    };

    const flash = (element: HTMLElement | null) => {
      if (!element) return;
      element.classList.remove('is-hit');
      void element.offsetWidth;
      element.classList.add('is-hit');
    };

    let bannerTimer = 0;
    const showBanner = (wave: number, elite: boolean) => {
      const name = engine.getSnapshot().enemyName;
      setBanner({
        id: Date.now(),
        title: `${copy.wave} ${wave}`,
        sub: name,
        elite,
      });
      window.clearTimeout(bannerTimer);
      bannerTimer = window.setTimeout(() => setBanner(null), 1900);
    };

    const handleEvent = (event: BattleEvent) => {
      const sound = soundRef.current;
      switch (event.kind) {
        case 'key': {
          sound?.playKey(event.combo);
          burst(pointOf(wordRef.current), 2, fx.primary, fx.secondary, 0.45);
          tracer();
          break;
        }
        case 'miss': {
          sound?.playMiss();
          burst(pointOf(wordRef.current), 9, '#e06a52', '#ffb199', 0.8);
          addShake(8);
          break;
        }
        case 'reset-word': {
          sound?.playMiss();
          addShake(11);
          break;
        }
        case 'word': {
          sound?.playWordHit({
            damage: event.damage,
            crit: event.crit,
            combo: engine.getSnapshot().combo,
          });
          const target = pointOf(enemyRef.current);
          burst(target, event.crit ? 32 : 20, fx.primary, fx.secondary, event.crit ? 1.5 : 1);
          ring(target, fx.primary, fx.secondary, event.crit ? 120 : 86);
          floatNumber(String(event.damage), target.x, target.y - 12, event.crit, fx.primary);
          flash(enemyRef.current);
          addShake(event.crit ? 13 : 8);
          break;
        }
        case 'heal': {
          sound?.playHeal();
          burst(pointOf(playerRef.current), 10, '#7fe3c2', '#d8fff0', 0.7);
          break;
        }
        case 'freeze': {
          sound?.playFreeze();
          ring(pointOf(enemyRef.current), '#a9d8ff', '#e6f6ff', 150);
          break;
        }
        case 'boss': {
          sound?.playBossAttack();
          const at = pointOf(playerRef.current);
          burst(at, 14, '#e06a52', '#ffb199', 1.1);
          floatNumber(`-${event.damage}`, at.x, at.y - 26, false, '#e06a52');
          flash(playerRef.current);
          addShake(16);
          break;
        }
        case 'wave': {
          sound?.playWaveStart(event.elite);
          showBanner(event.wave, event.elite);
          setSnap(engine.getSnapshot());
          break;
        }
        case 'skill': {
          sound?.playBossSkill();
          break;
        }
        case 'haste': {
          if (event.active) sound?.playCastWarning();
          break;
        }
        case 'draft': {
          sound?.playDraft();
          setSnap(engine.getSnapshot());
          break;
        }
        case 'pick': {
          sound?.playPick();
          setSnap(engine.getSnapshot());
          break;
        }
        case 'win': {
          sound?.playWin();
          setBanner(null);
          setSnap(engine.getSnapshot());
          break;
        }
        case 'lose': {
          sound?.playLose();
          setBanner(null);
          setSnap(engine.getSnapshot());
          break;
        }
      }
    };

    let shake = 0;
    const addShake = (amount: number) => {
      if (!reduce) shake = Math.max(shake, amount);
    };

    let raf = 0;
    let last = performance.now();
    let accumulator = 0;
    let publishAt = 0;

    const frame = (now: number) => {
      const raw = now - last;
      last = now;
      const dt = Math.min(raw / 1000, 0.1);
      accumulator += dt;
      let steps = 0;
      while (accumulator >= FIXED_STEP && steps < 5) {
        engine.update(FIXED_STEP);
        accumulator -= FIXED_STEP;
        steps += 1;
      }
      if (steps === 5) accumulator = 0;

      for (const event of engine.drainEvents()) handleEvent(event);

      for (const particle of pool) {
        if (!particle.active) continue;
        if (particle.kind === 'tracer') {
          particle.life -= dt;
          particle.t += dt / particle.maxLife;
          if (particle.life <= 0) particle.active = false;
          continue;
        }
        particle.life -= dt;
        if (particle.life <= 0) {
          particle.active = false;
          continue;
        }
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += particle.gravity * dt;
        if (particle.kind === 'petal' || particle.kind === 'ink') {
          particle.angle += particle.spin * dt;
        }
      }

      shake = Math.max(0, shake - dt * 44);
      if (shake > 0.3) {
        stage.style.transform = `translate3d(${(Math.random() * 2 - 1) * shake}px, ${
          (Math.random() * 2 - 1) * shake
        }px, 0)`;
      } else if (stage.style.transform) {
        stage.style.transform = '';
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      for (const particle of pool) {
        if (particle.active) drawParticle(ctx, particle);
      }

      if (now - publishAt >= 33) {
        publishAt = now;
        setSnap(engine.getSnapshot());
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);
      window.clearTimeout(bannerTimer);
      stage.style.transform = '';
    };
  }, [engine, language, equippedSkins.vfxSkinId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onExit();
        return;
      }
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      if (target instanceof HTMLElement && (target.tagName === 'BUTTON' || target.tagName === 'A')) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === ' ' || event.key === 'Backspace') event.preventDefault();
      if (event.key === 'Backspace') {
        void soundRef.current?.unlock();
        engine.backspace();
        return;
      }
      if (event.key.length === 1) {
        void soundRef.current?.unlock();
        engine.typeChar(event.key);
      }
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, onExit]);

  const handleBeforeInput = (event: FormEvent<HTMLInputElement>) => {
    const native = event.nativeEvent as InputEvent;
    if (native.inputType === 'insertText' && native.data) {
      event.preventDefault();
      void soundRef.current?.unlock();
      for (const char of native.data) engine.typeChar(char);
    } else if (native.inputType === 'deleteContentBackward') {
      event.preventDefault();
      engine.backspace();
    } else if (native.inputType === 'insertFromPaste') {
      event.preventDefault();
    }
  };

  const handleInput = (event: FormEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const value = input.value;
    input.value = '';
    for (const char of value) engine.typeChar(char);
  };

  const toggleMuted = () => {
    setMuted((previous) => {
      const next = !previous;
      mutedRef.current = next;
      soundRef.current?.setMuted(next);
      if (!next) void soundRef.current?.unlock();
      return next;
    });
  };

  const claimReward = () => {
    const result = engine.getSnapshot().result;
    if (result) onBattleEnd(result);
  };

  const clusters = clusterize(snap.target);
  const typedClusters = clusterize(snap.typed);
  const mistActive = snap.skills.includes('ILLUSION_MIST');
  const revealAt = snap.match.complete + 4;
  const comboMultiplier =
    selectedClass === 'SWORD' ? Math.min(3, 1 + Math.min(snap.combo, 30) * (2 / 30)) : 1;
  const enemyPct = Math.max(0, Math.min(1, snap.enemyHp / snap.enemyMaxHp));
  const playerPct = Math.max(0, Math.min(1, snap.playerHp / snap.playerMaxHp));
  const bossTier = Math.min(4, Math.max(1, Math.ceil(snap.wave / 3)));
  const mistakeEntries = Object.entries(snap.result?.mistakeChars ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  return (
    <div
      className="arena"
      ref={rootRef}
      data-class={selectedClass}
      data-vfx={equippedSkins.vfxSkinId}
      data-language={language}
      style={
        {
          '--boss-a': bossTint.a,
          '--boss-b': bossTint.b,
          '--vfx-color': palette.primary,
          '--vfx-glow': palette.glow,
        } as CSSProperties
      }
      onPointerDown={() => {
        if (snap.phase === 'fighting') inputRef.current?.focus();
      }}
    >
      <div className="arena__stage" ref={stageRef}>
        <h1 className="sr-only">
          {language === 'TH' ? 'สนามประลองอักขระ AetherType' : 'AetherType rune battle arena'}
        </h1>
        <header className="arena__hud">
          <button
            type="button"
            className="icon-btn"
            aria-label={text.exit}
            onClick={(event) => {
              event.currentTarget.blur();
              onExit();
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>

          <div className="arena__wave">
            <span className="arena__wave-label">
              {text.wave} {snap.wave}
              <i>/{snap.totalWaves}</i>
            </span>
            <div className="pips" aria-hidden="true">
              {Array.from({ length: TOTAL_WAVES }, (_, index) => {
                const number = index + 1;
                const state =
                  number < snap.wave ? ' is-done' : number === snap.wave ? ' is-current' : '';
                const elite = number % 3 === 0 ? ' pip--elite' : '';
                return <span key={number} className={`pip${state}${elite}`} />;
              })}
            </div>
          </div>

          <button
            type="button"
            className="icon-btn"
            aria-label={muted ? text.unmute : text.mute}
            aria-pressed={muted}
            onClick={(event) => {
              event.currentTarget.blur();
              toggleMuted();
            }}
          >
            {muted ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9h3l4-4v14l-4-4H4z" />
                <path d="M16 9l5 6M21 9l-5 6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9h3l4-4v14l-4-4H4z" />
                <path d="M15 8.5a5 5 0 0 1 0 7" />
                <path d="M18 5.5a9 9 0 0 1 0 13" />
              </svg>
            )}
          </button>
        </header>

        <div className="arena__field">
          <div className="enemy" ref={enemyRef}>
            <div className="enemy__figure">
              <BossSigil tier={bossTier} elite={snap.elite} />
              {snap.frozen > 0 && (
                <span className="enemy__freeze">
                  {text.frozen} {snap.frozen.toFixed(1)}s
                </span>
              )}
            </div>
            <div className="enemy__plate">
              <div className="enemy__title">
                <h2>{snap.enemyName}</h2>
                {snap.elite && <span className="tag">{text.elite}</span>}
              </div>
              <div className={`bar${enemyPct < 0.28 ? ' is-low' : ''}`}>
                <div className="bar__fill" style={{ width: `${enemyPct * 100}%` }} />
              </div>
              <div className="enemy__numbers">
                <span>
                  {Math.ceil(snap.enemyHp)} / {snap.enemyMaxHp}
                </span>
                <span className="enemy__tier">{'◆'.repeat(bossTier)}</span>
              </div>
              {snap.skills.length > 0 && (
                <ul className="skills">
                  {snap.skills.map((skill) => (
                    <li key={skill} className="skill" title={SKILL_INFO[skill].note[language]}>
                      <span className="skill__name">{SKILL_INFO[skill].name[language]}</span>
                      <span className="skill__note">{SKILL_INFO[skill].note[language]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <aside className="arena__side">
            <div className="player" ref={playerRef}>
              <PlayerSigil classType={selectedClass} hp={playerPct} />
              <div className="player__body">
                <span className="player__name">{classInfo.name[language]}</span>
                <div className={`bar${playerPct < 0.3 ? ' is-low' : ''}`}>
                  <div className="bar__fill" style={{ width: `${playerPct * 100}%` }} />
                </div>
                <span className="player__numbers">
                  {Math.ceil(snap.playerHp)} / {snap.playerMaxHp}
                </span>
                <p className="player__passive">{classInfo.passive[language]}</p>
              </div>
            </div>

            <div
              className={`cast${snap.frozen > 0 ? ' is-frozen' : ''}${snap.castHaste ? ' is-haste' : ''}${
                snap.cast > 0.7 ? ' is-warning' : ''
              }`}
            >
              <div className="cast__row">
                <span className="cast__label">
                  {snap.frozen > 0 ? `${text.frozen} · ${snap.frozen.toFixed(1)}s` : text.cast}
                </span>
                <span className="cast__value">
                  {snap.castHaste ? '×1.5' : `${Math.round(snap.cast * 100)}%`}
                </span>
              </div>
              <div className="cast__track">
                <div className="cast__fill" style={{ width: `${Math.round(snap.cast * 100)}%` }} />
              </div>
            </div>
          </aside>
        </div>

        <section className="arena__altar" aria-labelledby="arena-target">
          <div className="altar__top">
            <span className="altar__kicker" id="arena-target">
              {text.target}
            </span>
            <span className="altar__progress">
              {snap.wordsDone}/{snap.wordsTotal}
            </span>
          </div>

          <div className="altar__word" ref={wordRef} lang={language === 'TH' ? 'th' : 'en'}>
            {clusters.length === 0 ? (
              <span className="glyph glyph--todo">…</span>
            ) : (
              clusters.map((cluster, index) => {
                const isDone = index < snap.match.complete;
                const isActive = index === snap.match.complete;
                const isMisted = mistActive && index >= revealAt;
                const typedUnits = isActive && snap.match.partial
                  ? Array.from(typedClusters[snap.match.complete] ?? '').length
                  : 0;
                return (
                  <span
                    key={index}
                    className={`glyph${isDone ? ' glyph--done' : ''}${
                      isActive ? ' glyph--active' : ''
                    }${!isDone && !isActive ? ' glyph--todo' : ''}${isMisted ? ' is-misted' : ''}${
                      typedUnits > 0 ? ' is-partial' : ''
                    }`}
                  >
                    <span className="glyph__text">{cluster === ' ' ? '\u00a0' : cluster}</span>
                    {isActive && <span className="glyph__caret" aria-hidden="true" />}
                  </span>
                );
              })
            )}
          </div>

          <p className="altar__hint">{isTouch ? text.touch : text.hint}</p>

          <div className="altar__stats">
            <div className="stat">
              <span className="stat__value">{snap.wpm}</span>
              <span className="stat__label">{text.wpm}</span>
            </div>
            <div className="stat">
              <span className="stat__value">{snap.accuracy.toFixed(1)}%</span>
              <span className="stat__label">{text.accuracy}</span>
            </div>
            <div className={`stat${snap.combo >= 4 ? ' is-hot' : ''}`}>
              <span className="stat__value">{snap.combo}</span>
              <span className="stat__label">
                {text.combo}
                {selectedClass === 'SWORD' && <em> ×{comboMultiplier.toFixed(1)}</em>}
              </span>
            </div>
          </div>
        </section>

        <canvas ref={canvasRef} className="arena__fx" aria-hidden="true" />
        <input
          ref={inputRef}
          className="arena__input"
          type="text"
          value=""
          onChange={() => undefined}
          onBeforeInput={handleBeforeInput}
          onInput={handleInput}
          onPaste={(event) => event.preventDefault()}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          aria-label={text.target}
        />

        {banner && (
          <div className="wave-banner" key={banner.id} aria-hidden="true">
            <span className="wave-banner__title">{banner.title}</span>
            <span className="wave-banner__sub">{banner.sub}</span>
            {banner.elite && <span className="wave-banner__tag">{text.elite}</span>}
          </div>
        )}

        <p className="sr-only" role="status" aria-live="polite">
          {banner ? `${banner.title} ${banner.sub}` : ''}
        </p>
      </div>

      {snap.phase === 'draft' && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="draft-title">
          <div className="draft">
            <p className="draft__kicker">{text.draftKicker}</p>
            <h2 className="draft__title" id="draft-title">
              {text.draftTitle}
            </h2>
            <p className="draft__sub">{text.draftSub}</p>
            <div className="draft__cards">
              {snap.draft.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  className={`card card--${card.tone}`}
                  onClick={(event) => {
                    event.currentTarget.blur();
                    engine.pickCard(card.id);
                    setSnap(engine.getSnapshot());
                  }}
                >
                  <span className="card__icon">
                    <CardIcon id={card.id} />
                  </span>
                  <span className="card__title">{card.title[language]}</span>
                  <span className="card__desc">{card.desc[language]}</span>
                  <span className="card__cta">{text.pick}</span>
                </button>
              ))}
            </div>
            {snap.owned.length > 0 && (
              <div className="draft__owned">
                <span className="draft__owned-label">{text.owned}</span>
                <div className="draft__owned-list">
                  {snap.owned.map((card) => (
                    <span key={card.id} className="owned-chip" title={card.title[language]}>
                      <CardIcon id={card.id} />
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {(snap.phase === 'victory' || snap.phase === 'defeat') && snap.result && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="result-title">
          <div className={`result${snap.result.isWin ? ' is-win' : ' is-loss'}`}>
            <p className="result__kicker">{classInfo.name[language]}</p>
            <h2 className="result__title" id="result-title">
              {snap.result.isWin ? text.victory : text.defeat}
            </h2>
            <p className="result__sub">{text.summary}</p>

            <dl className="result__stats">
              <div>
                <dt>{text.wavesCleared}</dt>
                <dd>
                  {snap.result.wavesCleared}
                  <span>/{TOTAL_WAVES}</span>
                </dd>
              </div>
              <div>
                <dt>{text.wpm}</dt>
                <dd>{snap.result.wpm}</dd>
              </div>
              <div>
                <dt>{text.accuracy}</dt>
                <dd>
                  {snap.result.accuracy.toFixed(1)}
                  <span>%</span>
                </dd>
              </div>
              <div>
                <dt>{text.maxCombo}</dt>
                <dd>{snap.result.maxCombo}</dd>
              </div>
              <div>
                <dt>{text.bosses}</dt>
                <dd>{snap.result.bossesDefeated}</dd>
              </div>
            </dl>

            <div className="result__rewards">
              <div>
                <span className="result__reward-label">{text.stones}</span>
                <strong>{snap.result.earnedStones}</strong>
              </div>
              <div>
                <span className="result__reward-label">{text.rp}</span>
                <strong>{snap.result.earnedRP}</strong>
              </div>
            </div>

            <div className="result__mistakes">
              <h3>{text.mistakes}</h3>
              {mistakeEntries.length > 0 ? (
                <ul>
                  {mistakeEntries.map(([char, count]) => (
                    <li key={char}>
                      <span className="miss-char">{char === ' ' ? '␣' : char}</span>
                      <span className="miss-count">×{count}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>{text.noMistakes}</p>
              )}
            </div>

            <button type="button" className="btn-accent" onClick={claimReward}>
              {text.claim}
            </button>
            <p className="result__hint">{text.claimHint}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default BattleArena;
