import { useRef, useState, type ChangeEvent } from 'react';
import { AccountPanel } from '../components/AccountPanel';
import { Button } from '../components/Button';
import { HistoryTable } from '../components/HistoryTable';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { ProfileCard } from '../components/ProfileCard';
import { RankSeal } from '../components/RankSeal';
import { SectionHeader, Segmented } from '../components/primitives';
import { ShopItemPreview } from '../components/ShopItemPreview';
import { useToast } from '../components/Toast';
import { cn } from '../lib/cn';
import { equippedValueFor, SLOT_FOR_CATEGORY } from '../lib/equipped';
import { formatDecimal, formatNumber, pickTopMistakes } from '../lib/format';
import { LEAGUE_INFO } from '../lib/gameData';
import { playerRankPosition } from '../lib/leaderboard';
import { getRank } from '../lib/rank';
import { downloadSave, parseSaveText } from '../lib/save';
import { SHOP_ITEMS } from '../lib/shop';
import { playRaritySlash } from '../lib/uiSound';
import { useGame } from '../state/GameContext';
import type {
  LanguageMode,
  PlayerProfile,
  ScreenId,
  ShopCategory,
  ShopItem,
} from '../types';

type Tab = 'avatar' | 'frame' | 'banner' | 'title' | 'skins';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'avatar', label: 'อวาตาร์' },
  { value: 'frame', label: 'กรอบ' },
  { value: 'banner', label: 'แบนเนอร์' },
  { value: 'title', label: 'ฉายา' },
  { value: 'skins', label: 'สกินพิมพ์' },
];

const TAB_CATEGORY: Record<Exclude<Tab, 'skins'>, ShopCategory> = {
  avatar: 'AVATAR',
  frame: 'FRAME',
  banner: 'BANNER',
  title: 'TITLE',
};

const SKIN_DEFAULTS: ShopItem[] = [
  {
    id: 'DEFAULT',
    category: 'VFX',
    nameTH: 'ประกายวิญญาณ',
    descTH: 'เอฟเฟกต์เริ่มต้นของทุกตัวละคร ไม่ต้องปลดล็อก',
    price: 0,
    currency: 'STONE',
    rarity: 'COMMON',
  },
  {
    id: 'DEFAULT',
    category: 'SFX',
    nameTH: 'เสียงพิมพ์พื้นฐาน',
    descTH: 'เสียงคลิกแบบเรียบ ๆ ที่ติดมากับตัวละคร',
    price: 0,
    currency: 'STONE',
    rarity: 'COMMON',
  },
];

export function Profile({ onNavigate }: { onNavigate: (screen: ScreenId) => void }) {
  const { profile, equip, importProfile, resetProgress } = useGame();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<Tab>('avatar');
  const [importError, setImportError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  if (!profile) return null;

  const ownedSet = new Set(profile.owned);
  const shopItems =
    tab === 'skins'
      ? []
      : SHOP_ITEMS.filter((item) => item.category === TAB_CATEGORY[tab as Exclude<Tab, 'skins'>]);
  const vfxItems = [SKIN_DEFAULTS[0], ...SHOP_ITEMS.filter((item) => item.category === 'VFX')];
  const sfxItems = [SKIN_DEFAULTS[1], ...SHOP_ITEMS.filter((item) => item.category === 'SFX')];

  const handleEquip = (item: ShopItem) => {
    const slot = SLOT_FOR_CATEGORY[item.category];
    if (!slot) return;
    const result = equip(slot, item.id);
    if (result.ok) {
      playRaritySlash(item.rarity);
      toast.push({ tone: 'success', title: `สวมใส่ ${item.nameTH} แล้ว` });
    } else {
      toast.push({ tone: 'error', title: 'สวมใส่ไม่สำเร็จ', description: result.error });
    }
  };

  const handleExport = () => {
    downloadSave(profile);
    toast.push({
      tone: 'success',
      title: 'ส่งออกไฟล์เซฟแล้ว',
      description: 'เก็บไฟล์ JSON ไว้สำรองหรือย้ายไปเครื่องอื่น',
    });
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) {
      setImportError('ไฟล์ใหญ่เกิน 2 MB กรุณาตรวจสอบไฟล์เซฟ');
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseSaveText(text);
      if (!parsed.ok) {
        setImportError(parsed.error);
        toast.push({ tone: 'error', title: 'นำเข้าเซฟไม่สำเร็จ', description: parsed.error });
        return;
      }
      importProfile(parsed.profile);
      setImportError(null);
      toast.push({
        tone: 'success',
        title: 'นำเข้าเซฟสำเร็จ',
        description: `กลับมาเล่นในชื่อ ${parsed.profile.ign}`,
      });
    } catch {
      setImportError('อ่านไฟล์ไม่สำเร็จ กรุณาลองไฟล์ JSON ที่ Export จากเกมนี้');
    }
  };

  const handleReset = () => {
    setResetOpen(false);
    resetProgress();
    toast.push({ tone: 'info', title: 'ลบข้อมูลตัวละครแล้ว', description: 'สร้างตัวละครใหม่ได้ทันที' });
  };

  const createdAt = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' }).format(
    new Date(profile.createdAt),
  );

  return (
    <div className="screen-enter space-y-7">
      <AccountPanel onNavigate={onNavigate} />
      <SectionHeader
        eyebrow="ตัวละคร"
        title="โปรไฟล์และปรับแต่ง"
        description="เลือกอวาตาร์ กรอบ แบนเนอร์ ฉายา และสกินการพิมพ์ ห้าส่วนนี้เปลี่ยนได้ทันทีและบันทึกอัตโนมัติ"
        action={
          <Button size="sm" variant="ghost" onClick={() => onNavigate('shop')} rightIcon={<Icon name="chevron-right" size={15} />}>
            ไปตลาด
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <ProfileCard profile={profile} size="lg" />

          <section className="panel p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">ข้อมูลเซฟ</p>
                <h2 className="h-sub mt-1">สำรองและย้ายเครื่อง</h2>
              </div>
              <Icon name="scroll" size={18} className="text-faint" />
            </div>
            <p className="mt-2 text-[0.76rem] leading-relaxed text-muted">
              ข้อมูลทั้งหมดเก็บใน localStorage ของเบราว์เซอร์นี้ Export เป็น JSON เพื่อสำรอง
              หรือ Import เพื่อเล่นต่อบนเครื่องอื่น
            </p>
            <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
              <Button size="sm" onClick={handleExport} leftIcon={<Icon name="download" size={16} />}>
                Export JSON
              </Button>
              <Button size="sm" onClick={() => fileRef.current?.click()} leftIcon={<Icon name="upload" size={16} />}>
                Import JSON
              </Button>
              <Button
                size="sm"
                variant="danger"
                className="sm:col-span-2"
                onClick={() => setResetOpen(true)}
                leftIcon={<Icon name="reset" size={16} />}
              >
                ลบตัวละครและเริ่มใหม่
              </Button>
            </div>
            {importError ? (
              <p role="alert" className="mt-2.5 flex items-start gap-1.5 text-[0.72rem] text-coral">
                <Icon name="alert" size={13} className="mt-0.5 shrink-0" />
                {importError}
              </p>
            ) : null}
            <p className="mt-2.5 text-[0.66rem] text-faint">สร้างตัวละครเมื่อ {createdAt}</p>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={handleImportFile}
              aria-label="เลือกไฟล์เซฟ JSON"
            />
          </section>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <section className="panel p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">ตู้เสื้อผ้า</p>
                <h2 className="h-sub mt-1">ลุคของนักพิมพ์</h2>
              </div>
              <Segmented
                ariaLabel="หมวดการปรับแต่ง"
                value={tab}
                onChange={setTab}
                options={TABS.map((item) => ({ value: item.value, label: item.label }))}
              />
            </div>

            {tab === 'skins' ? (
              <div className="mt-5 space-y-5">
                <div>
                  <p className="mb-2 text-[0.7rem] tracking-[0.14em] text-faint">เอฟเฟกต์การพิมพ์ · VFX</p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {vfxItems.map((item) => renderItem(item))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[0.7rem] tracking-[0.14em] text-faint">เสียงการพิมพ์ · SFX</p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {sfxItems.map((item) => renderItem(item))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {shopItems.map((item) => renderItem(item))}
              </div>
            )}

            <p className="mt-4 text-[0.68rem] text-faint">
              ต้องการไอเทมเพิ่ม?{' '}
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="text-jade transition hover:text-[#8ff2d1]"
              >
                ไปที่ตลาด
              </button>
            </p>
          </section>
        </div>
      </div>

      <section>
        <SectionHeader
          eyebrow="สถิติแยกโหมด"
          title="ลีกสยามกับลีกตะวันตกแยกกันโดยสมบูรณ์"
          description="Peak WPM, ความแม่นยำเฉลี่ย และตัวอักษรที่พิมพ์ผิดบ่อยที่สุด ถูกนับแยกตามภาษาที่ใช้ในรอบนั้น"
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(['TH', 'EN'] as LanguageMode[]).map((league) => renderLeagueStats(profile, league))}
        </div>
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="eyebrow">ประวัติล่าสุด</p>
            <h2 className="h-sub mt-1">บันทึกการต่อสู้</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('quests')}
            className="text-[0.72rem] text-jade transition hover:text-[#8ff2d1]"
          >
            ดูภารกิจ
          </button>
        </div>
        <HistoryTable
          entries={profile.history}
          limit={6}
          emptyText="ยังไม่มีบันทึกการต่อสู้ — กลับไปที่หอคอยเพื่อลงสนามรอบแรก"
        />
      </section>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="ลบตัวละครและเริ่มใหม่?"
        description="ข้อมูลตัวละคร สกินที่ซื้อ แรงค์ และประวัติทั้งหมดในเบราว์เซอร์นี้จะหายไปทันที"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              ยกเลิก
            </Button>
            <Button variant="danger" onClick={handleReset} data-autofocus>
              ลบข้อมูลทั้งหมด
            </Button>
          </div>
        }
      >
        <div className="rounded-xl border border-line bg-void/50 p-3.5 text-[0.8rem] leading-relaxed text-muted">
          แนะนำให้กด <span className="text-text">Export JSON</span> เก็บไฟล์เซฟไว้ก่อนลบ
          หากต้องการกลับมาเล่นตัวละครเดิมภายหลัง
        </div>
      </Modal>
    </div>
  );

  function renderItem(item: ShopItem) {
    const owned = item.price === 0 || ownedSet.has(item.id);
    const current = equippedValueFor(profile!, item.category) === item.id;
    const slot = SLOT_FOR_CATEGORY[item.category];

    return (
      <div
        key={`${item.category}-${item.id}`}
        className={cn(
          'overflow-hidden rounded-2xl border transition',
          current ? 'border-jade/50 bg-jade/[0.05]' : 'border-line bg-void/40',
        )}
      >
        <div className="relative aspect-[4/3] overflow-hidden">
          <ShopItemPreview item={item} avatarId={profile!.equipped.avatarId} />
          {!owned ? (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full border border-line bg-black/55 px-2 py-0.5 text-[0.6rem] text-muted backdrop-blur">
              <Icon name="lock" size={10} />
              ล็อก
            </span>
          ) : current ? (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-jade px-2 py-0.5 text-[0.6rem] font-medium text-void">
              <Icon name="check" size={10} strokeWidth={2.4} />
              ใช้อยู่
            </span>
          ) : null}
        </div>
        <div className="p-2.5">
          <p className="truncate text-[0.78rem] text-text">{item.nameTH}</p>
          <p className="mt-0.5 line-clamp-2 text-[0.62rem] leading-snug text-faint">{item.descTH}</p>
          <div className="mt-2">
            {current ? (
              <span className="inline-flex min-h-8 w-full items-center justify-center rounded-full border border-jade/30 text-[0.68rem] text-jade">
                สวมใส่อยู่
              </span>
            ) : owned ? (
              <button
                type="button"
                onClick={() => handleEquip(item)}
                disabled={!slot}
                className="inline-flex min-h-8 w-full items-center justify-center rounded-full border border-line-2 text-[0.68rem] text-text transition hover:border-jade/50 hover:text-jade"
              >
                สวมใส่
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex min-h-8 w-full items-center justify-center gap-1 rounded-full border border-gold/30 text-[0.68rem] text-gold transition hover:bg-gold/10"
              >
                <Icon name={item.currency === 'JADE' ? 'jade' : 'stone'} size={12} />
                ปลดล็อก · {formatNumber(item.price)}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderLeagueStats(currentProfile: PlayerProfile, league: LanguageMode) {
    const stats = currentProfile.stats[league];
    const rank = getRank(stats.rp, playerRankPosition(league, currentProfile));
    const info = LEAGUE_INFO[league];
    const avgWpm = stats.games > 0 ? stats.wpmSum / stats.games : 0;
    const avgAccuracy = stats.games > 0 ? stats.accuracySum / stats.games : 0;
    const mistakes = pickTopMistakes(stats.mistakes, 6);

    return (
      <div key={league} className="panel p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow">{info.label}</p>
            <h3 className="h-sub mt-1">{rank.labelTH}</h3>
            <p className="mt-1 text-[0.7rem] text-faint">
              {formatNumber(stats.rp)} RP · อันดับ {playerRankPosition(league, currentProfile) ?? '—'}
            </p>
          </div>
          <RankSeal rank={rank} size={50} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2.5">
          {[
            { label: 'Peak WPM', value: formatNumber(stats.peakWpm) },
            { label: 'WPM เฉลี่ย', value: stats.games > 0 ? formatDecimal(avgWpm, 1) : '—' },
            { label: 'แม่นยำเฉลี่ย', value: stats.games > 0 ? `${formatDecimal(avgAccuracy, 1)}%` : '—' },
            { label: 'ชนะ / รอบ', value: `${formatNumber(stats.wins)} / ${formatNumber(stats.games)}` },
            { label: 'บอสที่ปราบ', value: formatNumber(stats.bossesDefeated) },
            { label: 'คอมโบสูงสุด', value: formatNumber(stats.peakCombo) },
          ].map((entry) => (
            <div key={entry.label} className="rounded-lg border border-line bg-void/40 px-2.5 py-2">
              <dt className="text-[0.62rem] text-faint">{entry.label}</dt>
              <dd className="num mt-0.5 text-[0.88rem] text-text">{entry.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4">
          <p className="text-[0.68rem] text-faint">ตัวอักษรที่พิมพ์ผิดบ่อย</p>
          {mistakes.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {mistakes.map((mistake) => (
                <span key={mistake.char} className="mistake-chip">
                  <b>{mistake.char === ' ' ? '␣' : mistake.char}</b>
                  <span className="text-[0.64rem] text-faint">×{mistake.count}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-[0.72rem] text-muted">ยังไม่มีข้อมูล — เล่นรอบแรกในลีกนี้เพื่อเก็บสถิติ</p>
          )}
        </div>
      </div>
    );
  }
}
