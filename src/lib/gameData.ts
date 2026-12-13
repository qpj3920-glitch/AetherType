import type { ClassType, LanguageMode } from '../types';

export interface ClassInfo {
  id: ClassType;
  nameTH: string;
  nameEN: string;
  traitTH: string;
  descTH: string;
  accent: string;
  glyph: 'sword' | 'mage' | 'taoist';
}

export const CLASS_INFO: Record<ClassType, ClassInfo> = {
  SWORD: {
    id: 'SWORD',
    nameTH: 'กระบี่โลหิต',
    nameEN: 'Sword',
    traitTH: 'คอมโบไม่ขาด',
    descTH: 'ฟันต่อเนื่องเร็วที่สุดเมื่อพิมพ์ไม่สะดุด เหมาะกับคนที่มั่นใจในจังหวะนิ้ว',
    accent: '#ff8f7d',
    glyph: 'sword',
  },
  MAGE: {
    id: 'MAGE',
    nameTH: 'คัมภีร์อักขระ',
    nameEN: 'Mage',
    traitTH: 'กวาดล้างทั้งคลื่น',
    descTH: 'เปราะบางแต่ร่ายพลังเป็นวงกว้าง เก็บคลื่นศัตรูได้ทั้งกระดานด้วยคำยาว',
    accent: '#b9a0ff',
    glyph: 'mage',
  },
  TAOIST: {
    id: 'TAOIST',
    nameTH: 'ยันต์สุริยัน',
    nameEN: 'Taoist',
    traitTH: 'กันและฟื้นฟู',
    descTH: 'วางยันต์ชะลอศัตรูและฟื้นพลังชีวิต เหมาะกับการต่อสู้ระยะยาวที่ต้องแม่นยำ',
    accent: '#e9c97f',
    glyph: 'taoist',
  },
};

export const CLASS_LIST: ClassInfo[] = [CLASS_INFO.SWORD, CLASS_INFO.MAGE, CLASS_INFO.TAOIST];

export const CLASS_ORDER: ClassType[] = ['SWORD', 'MAGE', 'TAOIST'];

export interface AvatarDef {
  id: string;
  nameTH: string;
  src: string;
  accent: string;
  starter: boolean;
  classHint: ClassType;
}

export const AVATARS: AvatarDef[] = [
  {
    id: 'av-sword',
    nameTH: 'กระบี่หยก',
    src: '/generated/avatar-sword.jpg',
    accent: '#5ee3b3',
    starter: true,
    classHint: 'SWORD',
  },
  {
    id: 'av-mage',
    nameTH: 'คัมภีร์อสูร',
    src: '/generated/avatar-mage.jpg',
    accent: '#b9a0ff',
    starter: true,
    classHint: 'MAGE',
  },
  {
    id: 'av-taoist',
    nameTH: 'อาจารย์ยันต์',
    src: '/generated/avatar-taoist.jpg',
    accent: '#e9c97f',
    starter: true,
    classHint: 'TAOIST',
  },
  {
    id: 'av-oracle',
    nameTH: 'จันทรเทวี',
    src: '/generated/avatar-oracle.jpg',
    accent: '#9db4ff',
    starter: false,
    classHint: 'MAGE',
  },
  {
    id: 'av-shadow',
    nameTH: 'เงามรณะ',
    src: '/generated/avatar-shadow.jpg',
    accent: '#ff8f7d',
    starter: false,
    classHint: 'SWORD',
  },
  ...([
    ['av-white-swordsman', 'จอมกระบี่ผ้าขาว', '#cfe4ff', 'SWORD'],
    ['av-guqin-bard', 'นักดีดกู่ฉิน', '#d8bfa0', 'MAGE'],
    ['av-taoist-master', 'อาจารย์เต๋า', '#e8d9a8', 'TAOIST'],
    ['av-elder-sage', 'ปราชญ์ชรา', '#cfd9ea', 'MAGE'],
    ['av-dragon-monk', 'หลวงพ่อมังกร', '#d9a267', 'TAOIST'],
    ['av-poison-doctor', 'หมอยาพิษ', '#8fe0a8', 'TAOIST'],
    ['av-crimson-saint', 'นักบุญชาด', '#ff9f8f', 'SWORD'],
    ['av-night-veil', 'เงาราตรี', '#9aa6c4', 'SWORD'],
    ['av-ember-general', 'นายพลเพลิง', '#ff8a5c', 'SWORD'],
    ['av-fox-spirit', 'จิ้งจอกเก้าหาง', '#ffc06a', 'MAGE'],
    ['av-starborn-archer', 'ธนูดารา', '#ffe1a0', 'SWORD'],
    ['av-ice-queen', 'ราชินีน้ำแข็ง', '#9fe0ff', 'MAGE'],
    ['av-frost-princess', 'เจ้าหญิงเหมันต์', '#b8e8ff', 'MAGE'],
    ['av-jade-emperor', 'จักรพรรดิหยก', '#ffe08a', 'TAOIST'],
    ['av-demon-lord', 'ราชาปีศาจ', '#ff6b6b', 'SWORD'],
    ['av-storm-rider', 'ผู้ขี่พายุ', '#7fb4ff', 'MAGE'],
    ['av-herbalist', 'หมอยาสมุนไพร', '#9fe0a8', 'TAOIST'],
    ['av-scholar', 'บัณฑิตหนุ่ม', '#d8c9a8', 'MAGE'],
    ['av-fisherman', 'ชาวประมงชรา', '#a8c8d8', 'SWORD'],
    ['av-blacksmith', 'ช่างตีเหล็ก', '#e0a070', 'SWORD'],
    ['av-sword-dancer', 'นักรำกระบี่', '#ffd0e0', 'SWORD'],
    ['av-bone-priest', 'นักบวชกระดูก', '#b0a8c8', 'TAOIST'],
    ['av-tide-caller', 'ผู้เรียกน้ำขึ้น', '#80c8e8', 'MAGE'],
    ['av-ghost-bride', 'เจ้าสาวผี', '#e8d8f0', 'MAGE'],
    ['av-iron-general', 'แม่ทัพเหล็ก', '#9aa6c4', 'SWORD'],
    ['av-serpent-queen', 'ราชินีอสรพิษ', '#8fe0a8', 'MAGE'],
    ['av-monkey-king', 'เห้งเจีย', '#ffc06a', 'SWORD'],
    ['av-moon-goddess', 'เทพจันทรา', '#dce8ff', 'MAGE'],
    ['av-sun-emperor', 'จักรพรรดิสุริยะ', '#ffe08a', 'TAOIST'],
    ['av-dragon-prince', 'องค์ชายมังกร', '#ff9f8f', 'SWORD'],
    ['av-star-devourer', 'ผู้กลืนดวงดาว', '#b48cff', 'MAGE'],
    ['av-chaos-emperor', 'จักรพรรดิเคออส', '#c0b0ff', 'TAOIST'],
  ] as Array<[string, string, string, ClassType]>).map(([id, nameTH, accent, classHint]) => ({
    id,
    nameTH,
    src: `/art/market/avatars/${id}.jpg`,
    accent,
    starter: false,
    classHint,
  })),
];

export const AVATAR_MAP: Record<string, AvatarDef> = Object.fromEntries(AVATARS.map((avatar) => [avatar.id, avatar]));
export const STARTER_AVATARS = AVATARS.filter((avatar) => avatar.starter);

export function avatarFor(id: string): AvatarDef {
  return AVATAR_MAP[id] ?? AVATARS[0];
}

export interface LeagueInfo {
  id: LanguageMode;
  label: string;
  script: string;
  tagline: string;
  accent: string;
  glyph: string;
}

export const LEAGUE_INFO: Record<LanguageMode, LeagueInfo> = {
  TH: {
    id: 'TH',
    label: 'ลีกสยาม',
    script: 'ไทย',
    tagline: 'อักขระไทย ๔๔ ตัว สระบนล่าง และวรรณยุกต์ที่ต้องเรียงให้ถูกตำแหน่ง',
    accent: '#5ee3b3',
    glyph: 'ก',
  },
  EN: {
    id: 'EN',
    label: 'ลีกภพตะวันตก',
    script: 'EN',
    tagline: 'ตัวพิมพ์ใหญ่ เครื่องหมายวรรคตอน และคำยาวที่ไม่มีที่ให้พลาด',
    accent: '#b9a0ff',
    glyph: 'A',
  },
};

export const VFX_LABELS: Record<string, string> = {
  DEFAULT: 'ประกายวิญญาณ',
  SAKURA: 'กลีบซากุระ',
  LIGHTNING: 'สายฟ้าคำราม',
  INK: 'หมึกพู่กัน',
};

export const SFX_LABELS: Record<string, string> = {
  DEFAULT: 'เสียงพิมพ์พื้นฐาน',
  MECH_BLUE: 'กลไกคริสต์บลู',
  GUQIN: 'พิณกู่ฉิน',
  CRYSTAL: 'คริสตัลกังวาน',
};
