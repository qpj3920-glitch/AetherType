import type { ShopItem } from '../types';

export type Rarity = ShopItem['rarity'];

export interface RarityMeta {
  key: Rarity;
  labelTH: string;
  labelEN: string;
  accent: string;
  glow: string;
  ring: string;
  text: string;
  priceHint: string;
  order: number;
}

export const RARITY_META: Record<Rarity, RarityMeta> = {
  COMMON: {
    key: 'COMMON',
    labelTH: 'ทั่วไป',
    labelEN: 'Common',
    accent: '#8fa3b8',
    glow: 'rgba(143,163,184,0.45)',
    ring: 'rgba(143,163,184,0.55)',
    text: '#dbe6f2',
    priceHint: '320–900 หินวิญญาณ',
    order: 0,
  },
  RARE: {
    key: 'RARE',
    labelTH: 'หายาก',
    labelEN: 'Rare',
    accent: '#4aa8ff',
    glow: 'rgba(74,168,255,0.55)',
    ring: 'rgba(74,168,255,0.7)',
    text: '#bfe2ff',
    priceHint: '1,400–2,900 หินวิญญาณ',
    order: 1,
  },
  EPIC: {
    key: 'EPIC',
    labelTH: 'มหากาพย์',
    labelEN: 'Epic',
    accent: '#b672ff',
    glow: 'rgba(182,114,255,0.6)',
    ring: 'rgba(182,114,255,0.75)',
    text: '#e6d4ff',
    priceHint: '3,600–6,800 หินวิญญาณ',
    order: 2,
  },
  MYTHIC: {
    key: 'MYTHIC',
    labelTH: 'ในตำนาน',
    labelEN: 'Mythic',
    accent: '#f0c04a',
    glow: 'rgba(240,192,74,0.65)',
    ring: 'rgba(240,192,74,0.8)',
    text: '#fff0c2',
    priceHint: '9–15 หยกจักรพรรดิ',
    order: 3,
  },
  LEGENDARY: {
    key: 'LEGENDARY',
    labelTH: 'ตำนานสูงสุด',
    labelEN: 'Legendary',
    accent: '#ff5d6c',
    glow: 'rgba(255,93,108,0.7)',
    ring: 'rgba(255,93,108,0.85)',
    text: '#ffd9de',
    priceHint: '24–36 หยกจักรพรรดิ',
    order: 4,
  },
};

export const RARITY_ORDER: Rarity[] = ['COMMON', 'RARE', 'EPIC', 'MYTHIC', 'LEGENDARY'];

type Row = [string, string, string, number, ShopItem['currency'], Rarity];

const frameRows: Row[] = [
  ['frame-jade-bamboo', 'ไผ่หยก', 'กรอบหยกเขียวกลมกลืน ให้ความรู้สึกสงบแบบนักพรตผู้ฝึกตนในไผ่', 420, 'STONE', 'COMMON'],
  ['frame-cloud-silk', 'เมฆไหม', 'เส้นไหมพริ้วเป็นริ้วเมฆจาง ๆ เหมาะกับผู้เริ่มต้นสร้างชื่อ', 520, 'STONE', 'COMMON'],
  ['frame-pearl-moon', 'จันทราไข่มุก', 'ไข่มุกเรียงเป็นวงเดือน สะท้อนแสงนวลตลอดเวลา', 640, 'STONE', 'COMMON'],
  ['frame-lacquer-red', 'ชาดวิจิตร', 'ชาดแดงลงทองลายมงคล กรอบที่ขุนนางใช้ในวังเก่า', 880, 'STONE', 'COMMON'],
  ['frame-bronze-tiger', 'พยัคฆ์สำริด', 'เศียรเสือสำริดขบวงกลม แฝงพลังนักสู้แห่งเขาเสือ', 1600, 'STONE', 'RARE'],
  ['frame-crane-white', 'หงส์ผ่อง', 'ขนหงส์ขาวเรียงเป็นวง ปลายหางหยดไข่มุกเม็ดเดียว', 1900, 'STONE', 'RARE'],
  ['frame-silver-lotus', 'บุปผาเงิน', 'ดอกบัวเงินคลี่กลีบรับแสงจันทร์ ละเอียดจนเห็นเกสร', 2400, 'STONE', 'RARE'],
  ['frame-gold-dragon', 'มังกรทอง', 'มังกรทองคำกัดหางตนเอง วนไม่สิ้นสุดตามตำนานลมปราณ', 4200, 'STONE', 'EPIC'],
  ['frame-frost-crystal', 'ผลึกน้ำค้าง', 'ผลึกน้ำแข็งงอกเป็นหนามรอบวง เย็นจนอากาศรอบตัวจับตัวเป็นไอ', 4800, 'STONE', 'EPIC'],
  ['frame-star-halo', 'รัศมีดารา', 'ดวงดาวเล็กเรียงเป็นวงโคจร หมุนช้า ๆ ราวกับมีจักรวาลของตัวเอง', 5600, 'STONE', 'EPIC'],
  ['frame-serpent-jade', 'นาคาเขียว', 'งูเขียวมรกตพันเป็นวงตาเดียวจ้องนิ่ง ให้ความรู้สึกอันตราย', 6400, 'STONE', 'EPIC'],
  ['frame-phoenix-flame', 'เปลวหงส์', 'เปลวไฟรูปหงส์ลุกโชนไม่ดับ เป็นกรอบของตระกูลไฟนิรันดร์', 9, 'JADE', 'MYTHIC'],
  ['frame-void-runes', 'อักขระอเวจี', 'อักขระม่วงลอยรอบวงกึ่งกลางความว่าง ใครจ้องนานจะได้ยินเสียงกระซิบ', 11, 'JADE', 'MYTHIC'],
  ['frame-obsidian-shard', 'เศียรนิล', 'เศษนิลดำแหลมคมเรียงเป็นมงกุฎ ดูดกลืนแสงรอบข้าง', 13, 'JADE', 'MYTHIC'],
  ['frame-storm-bolt', 'อสุนีพิโรธ', 'สายฟ้าฟาดวนเป็นวง ล้อมรอบด้วยประจุไฟฟ้าที่แตกปะทุตลอดเวลา', 24, 'JADE', 'LEGENDARY'],
  ['frame-imperial-gold', 'จักรพรรดิทอง', 'กรอบทองคำฝังอัญมณีทั้งแปดทิศ สัญลักษณ์ของผู้ครองสำนัก', 32, 'JADE', 'LEGENDARY'],
];

const avatarRows: Row[] = [
  ['av-white-swordsman', 'จอมกระบี่ผ้าขาว', 'นักดาบหนุ่มผมยาวถือกระบี่เงิน สายตาสงบแต่คมกริบ', 380, 'STONE', 'COMMON'],
  ['av-guqin-bard', 'นักดีดกู่ฉิน', 'กวีพเนจรกับกู่ฉินคู่ใจ เล่นเพลงกล่อมทั้งสมรภูมิ', 520, 'STONE', 'COMMON'],
  ['av-taoist-master', 'อาจารย์เต๋า', 'นักพรตหนวดเครากับไม้เท้าดวงประทีป เดินทางมาโปรดศิษย์', 700, 'STONE', 'COMMON'],
  ['av-elder-sage', 'ปราชญ์ชรา', 'อาจารย์ผมขาวถือคทาคริสตัล ผ่านสมรภูมินับพันมาแล้ว', 880, 'STONE', 'COMMON'],
  ['av-dragon-monk', 'หลวงพ่อมังกร', 'นักบวชสักยันต์มังกรทั้งตัว ปลุกพลังด้วยบทสวด', 1600, 'STONE', 'RARE'],
  ['av-poison-doctor', 'หมอยาพิษ', 'จอมเวทในฮู้ดเขียว ถือขวดยาพิษที่ไม่มีใครกล้าแตะ', 2000, 'STONE', 'RARE'],
  ['av-crimson-saint', 'นักบุญชาด', 'สตรีกระบี่ชุดแดง มงกุฎทองบนศีรษะ งดงามและอันตรายเท่ากัน', 2700, 'STONE', 'RARE'],
  ['av-night-veil', 'เงาราตรี', 'นักฆ่าปิดหน้าสีดำ ไร้เสียง ไร้ร่องรอย', 4000, 'STONE', 'EPIC'],
  ['av-ember-general', 'นายพลเพลิง', 'แม่ทัพเกราะดำรายล้อมด้วยเปลวเพลิง ถือดาบคู่', 4800, 'STONE', 'EPIC'],
  ['av-fox-spirit', 'จิ้งจอกเก้าหาง', 'ปีศาจจิ้งจอกตาเหลืองทอง ยิ้มมุมปากอย่างรู้ทัน', 5800, 'STONE', 'EPIC'],
  ['av-starborn-archer', 'ธนูดารา', 'นักยิงธนูสวมมงกุฎทอง ถือคันธนูโค้งประดับดวงดาว', 6800, 'STONE', 'EPIC'],
  ['av-ice-queen', 'ราชินีน้ำแข็ง', 'มงกุฎน้ำแข็งงอกบนศีรษะ ลมหายใจกลายเป็นเกล็ดหิมะ', 10, 'JADE', 'MYTHIC'],
  ['av-frost-princess', 'เจ้าหญิงเหมันต์', 'ผมเงินและเกราะน้ำแข็ง แววตาเย็นชากว่าพายุหิมะ', 12, 'JADE', 'MYTHIC'],
  ['av-jade-emperor', 'จักรพรรดิหยก', 'มงกุฎทองและเกราะหยกทั้งชุด ผู้กุมกฎสวรรค์ชั้นสูงสุด', 14, 'JADE', 'MYTHIC'],
  ['av-demon-lord', 'ราชาปีศาจ', 'เขาโค้งสีดำและดวงตาแดงเพลิง ผู้นำกองทัพปีศาจทั้งมวล', 26, 'JADE', 'LEGENDARY'],
  ['av-storm-rider', 'ผู้ขี่พายุ', 'ผมยาวปลิวกับสายฟ้าสีน้ำเงิน ร่างกายมีประจุไฟฟ้าวิ่ง', 30, 'JADE', 'LEGENDARY'],
];

const titleRows: Row[] = [
  ['title-jade', 'ตราไผ่หยก', 'ป้ายหยกเขียวเรียบ ใช้ได้ทุกโอกาส', 300, 'STONE', 'COMMON'],
  ['title-red-lotus', 'บุษบาชาด', 'ป้ายชาดแดงลายดอกบัวทอง เหมาะกับผู้มีศักดิ์', 420, 'STONE', 'COMMON'],
  ['title-bamboo-plate', 'ศิลป์ไผ่', 'ป้ายไม้ไผ่สานขอบหยก ให้กลิ่นอายนักพรต', 540, 'STONE', 'COMMON'],
  ['title-ink-scroll', 'ม้วนหมึก', 'ป้ายกระดาษหมึกขอบดำ เรียบแต่มีเสน่ห์', 760, 'STONE', 'COMMON'],
  ['title-silver-cloud', 'เมฆาเงิน', 'ขอบเงินลายเมฆม้วน งดงามแบบผู้ดีเก่า', 1500, 'STONE', 'RARE'],
  ['title-obsidian', 'ใจนิล', 'ป้ายนิลดำขอบทอง มืดลึกแต่สง่า', 1900, 'STONE', 'RARE'],
  ['title-moon-silver', 'จันทร์เงิน', 'ป้ายเงินรูปจันทร์เสี้ยว ประกายนวลตลอดคืน', 2400, 'STONE', 'RARE'],
  ['title-ember', 'ถ่านเพลิง', 'ขอบเพลิงทองลุกไม่ดับ สื่อใจร้อนแรง', 2800, 'STONE', 'RARE'],
  ['title-dragon-scale', 'เกล็ดมังกร', 'ป้ายเกล็ดมังกรเขียวทอง เรืองอำนาจแห่งสายน้ำ', 4200, 'STONE', 'EPIC'],
  ['title-frost', 'น้ำค้างแข็ง', 'ป้ายน้ำแข็งขอบฟ้า ประกายเย็นจนสัมผัสได้', 5200, 'STONE', 'EPIC'],
  ['title-starlit', 'ราตรีดารา', 'ป้ายกลางคืนเต็มไปด้วยดวงดาวหมุนวน', 6400, 'STONE', 'EPIC'],
  ['title-void-rune', 'อักขระนิรันดร์', 'ป้ายม่วงลายอักขระลอย ราวกับมีชีวิต', 9, 'JADE', 'MYTHIC'],
  ['title-phoenix', 'เปลวหงส์', 'ปีกหงส์ไฟโอบป้ายทั้งหลัง ให้ความรู้สึกเกิดใหม่', 12, 'JADE', 'MYTHIC'],
  ['title-storm-steel', 'เหล็กอสุนี', 'ป้ายเหล็กขอบฟ้าคำราม สายฟ้าวิ่งในเนื้อโลหะ', 15, 'JADE', 'MYTHIC'],
  ['title-imperial-seal', 'ตราพระราชลัญจกร', 'ป้ายทองลายมังกรพร้อมพู่ไหม ผู้ถือคือผู้มีอำนาจสูงสุด', 28, 'JADE', 'LEGENDARY'],
  ['title-gold-filigree', 'ลายทองวิจิตร', 'ทองคำถักลายละเอียดทั้งป้าย เปล่งประกายทุกมุมมอง', 34, 'JADE', 'LEGENDARY'],
];

const bannerRows: Row[] = [
  ['banner-jade-palace', 'วังหยกเหนือเมฆ', 'พระราชวังหยกกลางทะเลเมฆยามอรุณรุ่ง', 2200, 'STONE', 'RARE'],
  ['banner-moon-bamboo', 'ไผ่ใต้จันทร์', 'ป่าไผ่กลางคืนหิ่งห้อยกับสะพานเงิน', 5400, 'STONE', 'EPIC'],
  ['banner-phoenix-temple', 'วิหารหงส์เพลิง', 'วิหารแดงกลางเปลวเพลิงและควันหงส์', 12, 'JADE', 'MYTHIC'],
  ['banner-star-sea', 'ทะเลดาว', 'นักกระบี่ผู้เดียวกลางพายุสายฟ้าใต้ดาราจักร', 28, 'JADE', 'LEGENDARY'],
];

const vfxRows: Row[] = [
  ['FROST', 'น้ำค้างแข็ง', 'ตัวอักษรกลายเป็นเกล็ดน้ำแข็งแล้วแตกกระจายเบา ๆ', 5000, 'STONE', 'EPIC'],
  ['STARDUST', 'ผงดาว', 'อักษรละลายเป็นผงดาวลอยขึ้นก่อนก่อตัวใหม่', 6200, 'STONE', 'EPIC'],
  ['PHOENIX', 'เพลิงหงส์', 'ทุกคำที่พิมพ์จุดเปลวหงส์สั้น ๆ ขึ้นรอบตัวละคร', 10, 'JADE', 'MYTHIC'],
  ['VOID', 'สุญญะ', 'อักษรถูกดูดหายเข้าเงาดำแล้วกลับมาเป็นประกายม่วง', 20, 'JADE', 'LEGENDARY'],
];

const sfxRows: Row[] = [
  ['SWORD', 'คมดาบ', 'เสียงฟันดาบคมกริบทุกตัวอักษร พร้อมเสียงลมมีดเมื่อคอมโบสูง', 1800, 'STONE', 'RARE'],
  ['BELL', 'ระฆังวัด', 'เสียงระฆังทองกังวานทุกวรรค ให้ความรู้สึกสงบแต่ศักดิ์สิทธิ์', 4200, 'STONE', 'EPIC'],
  ['DRUM', 'กลองศึก', 'เสียงกลองหนังหนักแน่นเป็นจังหวะ เดินหน้าอย่างไม่หยุดยั้ง', 5200, 'STONE', 'EPIC'],
  ['STORM', 'พายุอสุนี', 'เสียงฟ้าร้องและสายฟ้าฟาดตามคอมโบ ยิ่งต่อเนื่องยิ่งดุเดือด', 9, 'JADE', 'MYTHIC'],
];

function build(rows: Row[], category: ShopItem['category'], describe: (id: string) => Partial<ShopItem>): ShopItem[] {
  return rows.map(([id, nameTH, descTH, price, currency, rarity]) => ({
    id,
    category,
    nameTH,
    descTH,
    price,
    currency,
    rarity,
    ...describe(id),
  }));
}

export const MARKET_ITEMS: ShopItem[] = [
  ...build(frameRows, 'FRAME', (id) => ({ art: `/art/frames/${id}.png` })),
  ...build(avatarRows, 'AVATAR', (id) => ({ art: `/art/market/avatars/${id}.jpg` })),
  ...build(titleRows, 'TITLE', (id) => ({ plateArt: `/art/market/titles/${id}.png` })),
  ...build(bannerRows, 'BANNER', (id) => ({ art: `/art/banners/${id}.jpg` })),
  ...build(vfxRows, 'VFX', () => ({})),
  ...build(sfxRows, 'SFX', () => ({})),
];

export const MARKET_HERO = '/art/market/hero.jpg';

export const RARITY_RANK: Record<Rarity, number> = RARITY_ORDER.reduce(
  (acc, rarity, index) => ({ ...acc, [rarity]: index }),
  {} as Record<Rarity, number>,
);

export function rarityMeta(rarity: Rarity): RarityMeta {
  return RARITY_META[rarity];
}
