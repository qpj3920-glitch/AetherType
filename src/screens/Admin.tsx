import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { SectionHeader } from '../components/primitives';
import { useToast } from '../components/Toast';
import { api, ApiError, type AccountUser, type AdminUserPatch, type RedeemCode } from '../lib/api';
import { formatNumber } from '../lib/format';
import { RARITY_LABELS, SHOP_CATEGORIES, SHOP_ITEMS } from '../lib/shop';
import { useAuth } from '../state/AuthContext';
import type { PlayerProfile, ScreenId } from '../types';

type AdminUser = AccountUser & {
  ign: string;
  rp: number;
  peakWpm: number;
  league: string;
  saveUpdated: string | null;
};

interface Overview {
  totals: { users: number; banned: number; saves: number; sessions: number; audits: number };
  recent: AccountUser[];
  announcement: string;
}

interface AuditEntry {
  id: number;
  actor_email: string;
  action: string;
  target: string;
  detail: Record<string, unknown>;
  created_at: string;
}

type Detail = {
  user: AccountUser & { hasPassword: boolean; hasGoogle: boolean };
  save: PlayerProfile | null;
  saveUpdated: string | null;
};

const ERROR_TEXT: Record<string, string> = {
  no_save: 'ผู้เล่นคนนี้ยังไม่ได้สร้างตัวละคร จึงยังแก้ข้อมูลในเกมไม่ได้',
  cannot_demote_self: 'ลดสิทธิ์หรือระงับบัญชีตัวเองไม่ได้',
  cannot_delete_self: 'ลบบัญชีตัวเองไม่ได้',
  cannot_delete_owner: 'ลบบัญชีเจ้าของระบบไม่ได้',
  owner_must_stay_admin: 'เจ้าของระบบต้องเป็นแอดมินเสมอ',
  owner_cannot_be_banned: 'ระงับเจ้าของระบบไม่ได้',
  weak_password: 'รหัสผ่านต้องยาว 8–128 ตัวอักษร',
  invalid_email: 'รูปแบบอีเมลไม่ถูกต้อง',
  email_taken: 'อีเมลนี้มีบัญชีอยู่แล้ว',
  invalid_save: 'ข้อมูลเซฟไม่ถูกต้อง',
  save_too_large: 'เซฟใหญ่เกินกำหนด',
  nothing_to_give: 'ยังไม่ได้กรอกสิ่งที่จะแจก',
};

function errorText(cause: unknown): string {
  const code = cause instanceof ApiError ? cause.code : '';
  return ERROR_TEXT[code] ?? 'ทำรายการไม่สำเร็จ ตรวจสอบสิทธิ์หรือข้อมูลอีกครั้ง';
}

const inputClass =
  'min-h-10 w-full rounded-lg border border-line bg-surface-2 px-2.5 text-sm text-text outline-none focus:border-jade/60';

function digits(value: string, allowMinus = false): string {
  const cleaned = value.replace(allowMinus ? /[^\d-]/g : /\D/g, '');
  return allowMinus ? cleaned.replace(/(?!^)-/g, '') : cleaned;
}

function ItemChips({
  selected,
  owned,
  onToggle,
}: {
  selected?: Set<string>;
  owned?: Set<string>;
  onToggle: (id: string, active: boolean) => void;
}) {
  const [category, setCategory] = useState<(typeof SHOP_CATEGORIES)[number]['id']>('ALL');
  const items = SHOP_ITEMS.filter((item) => category === 'ALL' || item.category === category);
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {SHOP_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`rounded-full border px-2.5 py-1 text-[0.68rem] ${
              category === cat.id ? 'border-jade/60 bg-jade/10 text-jade' : 'border-line text-muted hover:text-text'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex max-h-56 flex-wrap gap-1.5 overflow-y-auto pr-1">
        {items.map((item) => {
          const active = selected ? selected.has(item.id) : Boolean(owned?.has(item.id));
          return (
            <button
              key={item.id}
              type="button"
              title={`${item.id} · ${RARITY_LABELS[item.rarity]}`}
              onClick={() => onToggle(item.id, !active)}
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[0.7rem] ${
                active ? 'border-jade/60 bg-jade/10 text-jade' : 'border-line bg-surface-2 text-muted hover:text-text'
              }`}
            >
              {active ? <Icon name="check" size={12} /> : null}
              {item.nameTH}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MoneyRow({
  label,
  current,
  onSet,
  onGift,
}: {
  label: string;
  current: number;
  onSet: (value: number) => void;
  onGift: (delta: number) => void;
}) {
  const [value, setValue] = useState('');
  const n = Number(value);
  const valid = value !== '' && value !== '-' && Number.isFinite(n);
  return (
    <div className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
      <div className="text-[0.7rem] text-faint">
        {label}
        <p className="mt-1 min-h-10 rounded-lg border border-line bg-[#0b0b13] px-2.5 py-2 text-sm text-text">
          ตอนนี้ {formatNumber(current)}
        </p>
      </div>
      <label className="text-[0.7rem] text-faint">
        จำนวน (ใส่ - เพื่อหัก)
        <input
          className={`${inputClass} mt-1`}
          inputMode="numeric"
          value={value}
          onChange={(event) => setValue(digits(event.target.value, true))}
          placeholder="เช่น 5000"
        />
      </label>
      <div className="flex gap-1.5">
        <Button size="sm" disabled={!valid} onClick={() => { onGift(n); setValue(''); }}>
          <Icon name="coins" size={14} /> เพิ่ม/หัก
        </Button>
        <Button size="sm" variant="secondary" disabled={!valid || n < 0} onClick={() => { onSet(n); setValue(''); }}>
          ตั้งเป็น
        </Button>
      </div>
    </div>
  );
}

function UserEditor({
  userId,
  selfId,
  onChanged,
  onClose,
}: {
  userId: string;
  selfId: string;
  onChanged: () => void;
  onClose: () => void;
}) {
  const toast = useToast();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [ign, setIgn] = useState('');
  const [exp, setExp] = useState('');
  const [rpTh, setRpTh] = useState('');
  const [rpEn, setRpEn] = useState('');
  const [password, setPassword] = useState('');
  const [customItem, setCustomItem] = useState('');
  const [rawOpen, setRawOpen] = useState(false);
  const [raw, setRaw] = useState('');

  const apply = useCallback((next: Detail) => {
    setDetail(next);
    setName(next.user.name);
    setIgn(next.save?.ign ?? '');
    setExp(String(next.save?.exp ?? 0));
    setRpTh(String(next.save?.stats?.TH?.rp ?? 0));
    setRpEn(String(next.save?.stats?.EN?.rp ?? 0));
    setRaw(next.save ? JSON.stringify(next.save, null, 2) : '');
  }, []);

  const refresh = useCallback(async () => {
    apply(await api.admin.user(userId));
  }, [apply, userId]);

  useEffect(() => {
    void refresh().catch(() => toast.push({ tone: 'error', title: 'โหลดข้อมูลผู้เล่นไม่สำเร็จ' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const run = async (patch: AdminUserPatch, label: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await api.admin.updateUser(userId, patch);
      toast.push({ tone: 'success', title: label });
      await refresh();
      onChanged();
    } catch (cause) {
      toast.push({ tone: 'error', title: 'แก้ไขไม่สำเร็จ', description: errorText(cause) });
    } finally {
      setBusy(false);
    }
  };

  const guard = async (action: () => Promise<unknown>, label: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      toast.push({ tone: 'success', title: label });
      await refresh();
      onChanged();
    } catch (cause) {
      toast.push({ tone: 'error', title: 'ทำรายการไม่สำเร็จ', description: errorText(cause) });
    } finally {
      setBusy(false);
    }
  };

  const owned = useMemo(() => new Set(detail?.save?.owned ?? []), [detail]);

  if (!detail) return <p className="mt-3 text-xs text-faint">กำลังโหลด…</p>;
  const { user, save } = detail;
  const isSelf = user.id === selfId;

  const saveRaw = () =>
    guard(async () => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new ApiError(400, 'invalid_save');
      }
      await api.admin.replaceSave(userId, parsed);
    }, 'เขียนทับเซฟแล้ว');

  return (
    <div className="mt-3 flex flex-col gap-4 rounded-xl border border-line bg-[#0b0b13] p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted">
          ID <span className="select-all text-faint">{user.id}</span> · {user.hasPassword ? 'รหัสผ่าน' : ''}
          {user.hasPassword && user.hasGoogle ? ' + ' : ''}
          {user.hasGoogle ? 'Google' : ''}
        </p>
        <Button size="sm" variant="ghost" onClick={onClose}>
          ปิด
        </Button>
      </div>

      <fieldset disabled={busy} className="grid gap-3">
        <legend className="mb-1 text-xs font-semibold text-text">บัญชี</legend>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <label className="text-[0.7rem] text-faint">
            ชื่อบัญชี
            <input className={`${inputClass} mt-1`} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          </label>
          <Button size="sm" className="self-end" onClick={() => void run({ name }, 'เปลี่ยนชื่อบัญชีแล้ว')}>
            บันทึกชื่อ
          </Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <label className="text-[0.7rem] text-faint">
            ตั้งรหัสผ่านใหม่ (อย่างน้อย 8 ตัว — จะออกจากระบบทุกเครื่อง)
            <input
              className={`${inputClass} mt-1`}
              type="text"
              autoComplete="off"
              value={password}
              maxLength={128}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <Button
            size="sm"
            className="self-end"
            disabled={password.length < 8}
            onClick={() => {
              void run({ newPassword: password }, 'รีเซ็ตรหัสผ่านแล้ว');
              setPassword('');
            }}
          >
            รีเซ็ตรหัสผ่าน
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={user.role === 'admin' ? 'ghost' : 'gold'}
            disabled={isSelf && user.role === 'admin'}
            onClick={() => void run({ role: user.role === 'admin' ? 'player' : 'admin' }, 'เปลี่ยนสิทธิ์แล้ว')}
          >
            <Icon name="crown" size={14} /> {user.role === 'admin' ? 'ถอดแอดมิน' : 'ตั้งเป็นแอดมิน'}
          </Button>
          <Button
            size="sm"
            variant={user.banned ? 'secondary' : 'danger'}
            disabled={isSelf}
            onClick={() => void run({ banned: !user.banned }, user.banned ? 'ปลดระงับแล้ว' : 'ระงับบัญชีแล้ว')}
          >
            <Icon name={user.banned ? 'check' : 'lock'} size={14} /> {user.banned ? 'ปลดระงับ' : 'ระงับ'}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void run({ forceLogout: true }, 'ออกจากระบบทุกเครื่องแล้ว')}>
            บังคับล็อกเอาต์
          </Button>
        </div>
      </fieldset>

      {!save ? (
        <p className="rounded-lg border border-line bg-surface-2 px-3 py-4 text-xs text-muted">
          ผู้เล่นคนนี้ยังไม่ได้สร้างตัวละคร — เงิน ไอเท็ม และแรงก์จะแก้ได้หลังจากเขาสร้างตัวละครแล้ว (หรือวาง JSON เซฟเองด้านล่าง)
        </p>
      ) : (
        <fieldset disabled={busy} className="grid gap-4 border-t border-line pt-4">
          <legend className="mb-1 text-xs font-semibold text-text">
            ตัวละครในเกม · {save.ign} · {save.classType} · ลีก {save.league}
          </legend>

          <MoneyRow
            label="หินวิญญาณ"
            current={save.currencies?.spiritStones ?? 0}
            onSet={(value) => void run({ setStones: value }, 'ตั้งหินวิญญาณแล้ว')}
            onGift={(delta) => void run({ giftStones: delta }, delta >= 0 ? 'ให้หินวิญญาณแล้ว' : 'หักหินวิญญาณแล้ว')}
          />
          <MoneyRow
            label="หยกจักรพรรดิ"
            current={save.currencies?.imperialJade ?? 0}
            onSet={(value) => void run({ setJade: value }, 'ตั้งหยกแล้ว')}
            onGift={(delta) => void run({ giftJade: delta }, delta >= 0 ? 'ให้หยกแล้ว' : 'หักหยกแล้ว')}
          />

          <div className="grid gap-2 sm:grid-cols-4">
            <label className="text-[0.7rem] text-faint sm:col-span-2">
              ชื่อในเกม
              <input className={`${inputClass} mt-1`} value={ign} maxLength={24} onChange={(e) => setIgn(e.target.value)} />
            </label>
            <label className="text-[0.7rem] text-faint">
              EXP
              <input className={`${inputClass} mt-1`} inputMode="numeric" value={exp} onChange={(e) => setExp(digits(e.target.value))} />
            </label>
            <label className="text-[0.7rem] text-faint">
              RP ลีกไทย
              <input className={`${inputClass} mt-1`} inputMode="numeric" value={rpTh} onChange={(e) => setRpTh(digits(e.target.value))} />
            </label>
            <label className="text-[0.7rem] text-faint">
              RP ลีกอังกฤษ
              <input className={`${inputClass} mt-1`} inputMode="numeric" value={rpEn} onChange={(e) => setRpEn(digits(e.target.value))} />
            </label>
            <Button
              size="sm"
              className="self-end sm:col-span-3"
              onClick={() =>
                void run(
                  { ign, exp: Number(exp) || 0, rp: { TH: Number(rpTh) || 0, EN: Number(rpEn) || 0 } },
                  'บันทึกข้อมูลตัวละครแล้ว',
                )
              }
            >
              บันทึกชื่อ / EXP / RP
            </Button>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[0.7rem] text-faint">
                ไอเท็ม (กดเพื่อเสก/ถอน) · มี {owned.size} ชิ้น
              </p>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant="gold"
                  onClick={() => void run({ addItems: SHOP_ITEMS.map((i) => i.id) }, 'เสกไอเท็มครบทุกชิ้นแล้ว')}
                >
                  เสกทั้งหมด
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void run(
                      { removeItems: SHOP_ITEMS.filter((i) => i.price > 0).map((i) => i.id) },
                      'ถอนไอเท็มที่ซื้อได้ทั้งหมดแล้ว',
                    )
                  }
                >
                  ถอนทั้งหมด
                </Button>
              </div>
            </div>
            <ItemChips
              owned={owned}
              onToggle={(id, active) =>
                void run(active ? { addItems: [id] } : { removeItems: [id] }, active ? 'เสกไอเท็มแล้ว' : 'ถอนไอเท็มแล้ว')
              }
            />
            <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
              <input
                className={inputClass}
                value={customItem}
                maxLength={40}
                onChange={(e) => setCustomItem(e.target.value.trim())}
                placeholder="หรือพิมพ์ ID ไอเท็มเอง เช่น av-oracle"
              />
              <Button
                size="sm"
                variant="secondary"
                disabled={!customItem}
                onClick={() => {
                  void run({ addItems: [customItem] }, 'เสกไอเท็มแล้ว');
                  setCustomItem('');
                }}
              >
                เพิ่ม ID
              </Button>
            </div>
          </div>
        </fieldset>
      )}

      <div className="border-t border-line pt-3">
        <button
          type="button"
          className="text-xs text-jade underline-offset-2 hover:underline"
          onClick={() => setRawOpen((open) => !open)}
        >
          {rawOpen ? 'ซ่อน' : 'แสดง'}ตัวแก้ JSON เซฟแบบดิบ (แก้ได้ทุกอย่าง)
        </button>
        {rawOpen ? (
          <div className="mt-2 grid gap-2">
            <textarea
              className={`${inputClass} min-h-64 font-mono text-xs`}
              spellCheck={false}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder='{"ign":"...","classType":"SWORD","league":"TH", ...}'
            />
            <div className="flex flex-wrap gap-1.5">
              <Button size="sm" disabled={busy} onClick={() => void saveRaw()}>
                เขียนทับเซฟ
              </Button>
              {save ? (
                <Button
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('รีเซ็ตเซฟของผู้เล่นคนนี้? เขาจะต้องสร้างตัวละครใหม่')) {
                      void guard(() => api.admin.resetSave(userId), 'รีเซ็ตเซฟแล้ว');
                    }
                  }}
                >
                  รีเซ็ตเซฟ (ลบตัวละคร)
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Admin({ onNavigate }: { onNavigate: (screen: ScreenId) => void }) {
  const { user, status } = useAuth();
  const toast = useToast();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [query, setQuery] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const [giftStones, setGiftStones] = useState('');
  const [giftJade, setGiftJade] = useState('');
  const [giftItems, setGiftItems] = useState<Set<string>>(new Set());

  const [createOpen, setCreateOpen] = useState(false);
  const [codes, setCodes] = useState<RedeemCode[]>([]);
  const [codeName, setCodeName] = useState('');
  const [codeUses, setCodeUses] = useState('1');
  const [codeStones, setCodeStones] = useState('');
  const [codeJade, setCodeJade] = useState('');
  const [codeItems, setCodeItems] = useState<Set<string>>(new Set());
  const [codeBusy, setCodeBusy] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'player'>('player');

  const load = useCallback(async (search = '') => {
    setLoading(true);
    setError(null);
    try {
      const [ov, list, log, codeList] = await Promise.all([
        api.admin.overview(),
        api.admin.users(search),
        api.admin.audit(),
        api.admin.codes(),
      ]);
      setOverview(ov);
      setUsers(list.users);
      setAudit(log.entries);
      setAnnouncement(ov.announcement);
      setCodes(codeList.codes);
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message === 'forbidden' ? 'บัญชีนี้ไม่มีสิทธิ์แอดมิน' : 'โหลดข้อมูลแอดมินไม่สำเร็จ',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status !== 'online' || user?.role !== 'admin') return;
    void load();
  }, [status, user?.role, load]);

  if (status !== 'online') {
    return (
      <div className="panel p-6 text-sm text-muted">
        ต้องเชื่อมต่อเซิร์ฟเวอร์ก่อนจึงจะใช้แผงแอดมินได้ — ตรวจสอบว่ารัน <code>npm run api</code> อยู่
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="panel p-6">
        <p className="text-sm text-text">หน้านี้สำหรับแอดมินเท่านั้น</p>
        <p className="mt-1 text-xs text-muted">เข้าสู่ระบบด้วยบัญชีที่ได้รับสิทธิ์แอดมินเพื่อจัดการทุกส่วน</p>
        <Button className="mt-4" size="sm" onClick={() => onNavigate('lobby')}>
          กลับหอคอย
        </Button>
      </div>
    );
  }

  const removeUser = async (target: AdminUser) => {
    if (!window.confirm(`ลบบัญชี ${target.email} และเซฟทั้งหมดถาวร?`)) return;
    try {
      await api.admin.deleteUser(target.id);
      toast.push({ tone: 'success', title: 'ลบบัญชีแล้ว', description: target.email });
      if (openId === target.id) setOpenId(null);
      await load(query);
    } catch (cause) {
      toast.push({ tone: 'error', title: 'ลบไม่สำเร็จ', description: errorText(cause) });
    }
  };

  const saveAnnouncement = async () => {
    try {
      const res = await api.admin.setAnnouncement(announcement);
      setAnnouncement(res.announcement);
      toast.push({ tone: 'success', title: 'อัปเดตประกาศแล้ว' });
    } catch {
      toast.push({ tone: 'error', title: 'บันทึกประกาศไม่สำเร็จ' });
    }
  };

  const createCode = async () => {
    const stones = Number(codeStones) || 0;
    const jade = Number(codeJade) || 0;
    const items = [...codeItems];
    const maxUses = Number(codeUses) || 1;
    if (!stones && !jade && items.length === 0) {
      toast.push({ tone: 'error', title: 'ยังไม่ได้เลือกสิ่งที่จะแจก' });
      return;
    }
    setCodeBusy(true);
    try {
      const res = await api.admin.createCode({ code: codeName.trim() || undefined, stones, jade, items, maxUses });
      setCodes((prev) => [res.code, ...prev]);
      setCodeName('');
      setCodeStones('');
      setCodeJade('');
      setCodeUses('1');
      setCodeItems(new Set());
      toast.push({ tone: 'success', title: 'สร้างโค้ดแล้ว', description: res.code.code });
    } catch (cause) {
      const taken = cause instanceof ApiError && cause.code === 'code_taken';
      toast.push({
        tone: 'error',
        title: 'สร้างโค้ดไม่สำเร็จ',
        description: taken ? 'รหัสนี้มีอยู่แล้ว' : errorText(cause),
      });
    } finally {
      setCodeBusy(false);
    }
  };

  const removeCode = async (code: RedeemCode) => {
    if (!window.confirm(`ลบโค้ด ${code.code} และสิทธิ์ที่ยังไม่ถูกใช้?`)) return;
    try {
      await api.admin.deleteCode(code.id);
      setCodes((prev) => prev.filter((row) => row.id !== code.id));
      toast.push({ tone: 'success', title: 'ลบโค้ดแล้ว', description: code.code });
    } catch {
      toast.push({ tone: 'error', title: 'ลบโค้ดไม่สำเร็จ' });
    }
  };

  const giftEveryone = async () => {
    const stones = Number(giftStones) || 0;
    const jade = Number(giftJade) || 0;
    const items = [...giftItems];
    if (!stones && !jade && items.length === 0) {
      toast.push({ tone: 'error', title: 'ยังไม่ได้เลือกสิ่งที่จะแจก' });
      return;
    }
    const summary = `หินวิญญาณ ${stones} · หยก ${jade} · ไอเท็ม ${items.length} ชิ้น`;
    if (!window.confirm(`แจกให้ผู้เล่นทุกคนที่มีเซฟ?\n${summary}`)) return;
    try {
      const res = await api.admin.gift({ target: 'all', stones, jade, items });
      toast.push({ tone: 'success', title: `แจกให้ ${res.recipients} คนแล้ว`, description: summary });
      setGiftStones('');
      setGiftJade('');
      setGiftItems(new Set());
      await load(query);
    } catch (cause) {
      toast.push({ tone: 'error', title: 'แจกไม่สำเร็จ', description: errorText(cause) });
    }
  };

  const createUser = async () => {
    try {
      await api.admin.createUser({ email: newEmail.trim(), password: newPassword, name: newName.trim(), role: newRole });
      toast.push({ tone: 'success', title: 'สร้างบัญชีแล้ว', description: newEmail });
      setNewEmail('');
      setNewPassword('');
      setNewName('');
      setCreateOpen(false);
      await load(query);
    } catch (cause) {
      toast.push({ tone: 'error', title: 'สร้างบัญชีไม่สำเร็จ', description: errorText(cause) });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <SectionHeader
        eyebrow="ADMIN · ฐานข้อมูลจริง"
        title="แผงควบคุมระบบ"
        description="แก้ได้ทุกบัญชี: เงิน ไอเท็ม แรงก์ ชื่อ รหัสผ่าน สิทธิ์ และเซฟดิบ ทุกการแก้ไขถูกบันทึกในบันทึกแอดมิน"
      />

      {error ? (
        <div className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral">{error}</div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'บัญชี', value: overview?.totals.users ?? 0, icon: 'user' as const },
          { label: 'ถูกระงับ', value: overview?.totals.banned ?? 0, icon: 'lock' as const },
          { label: 'เซฟ', value: overview?.totals.saves ?? 0, icon: 'scroll' as const },
          { label: 'ออนไลน์', value: overview?.totals.sessions ?? 0, icon: 'shield' as const },
          { label: 'บันทึก', value: overview?.totals.audits ?? 0, icon: 'clock' as const },
        ].map((tile) => (
          <div key={tile.label} className="panel p-3">
            <span className="flex items-center gap-1.5 text-[0.68rem] text-faint">
              <Icon name={tile.icon} size={14} /> {tile.label}
            </span>
            <p className="mt-1 font-display text-xl text-text">{formatNumber(tile.value)}</p>
          </div>
        ))}
      </div>

      <section className="panel p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-text">แจกของขวัญให้ผู้เล่นทุกคน</h3>
        <p className="mt-1 text-xs text-muted">
          บวกเพิ่มจากที่เขามีอยู่ (ไม่ทับของเดิม) ผู้เล่นที่ออนไลน์จะได้รับภายในประมาณ 15 วินาที
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="text-[0.7rem] text-faint">
            หินวิญญาณ
            <input className={`${inputClass} mt-1`} inputMode="numeric" value={giftStones} onChange={(e) => setGiftStones(digits(e.target.value))} />
          </label>
          <label className="text-[0.7rem] text-faint">
            หยกจักรพรรดิ
            <input className={`${inputClass} mt-1`} inputMode="numeric" value={giftJade} onChange={(e) => setGiftJade(digits(e.target.value))} />
          </label>
        </div>
        <div className="mt-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[0.7rem] text-faint">ไอเท็มที่จะแจก ({giftItems.size})</p>
            <div className="flex gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => setGiftItems(new Set(SHOP_ITEMS.map((i) => i.id)))}>
                เลือกทั้งหมด
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setGiftItems(new Set())}>
                ล้าง
              </Button>
            </div>
          </div>
          <ItemChips
            selected={giftItems}
            onToggle={(id, active) =>
              setGiftItems((prev) => {
                const next = new Set(prev);
                if (active) next.add(id);
                else next.delete(id);
                return next;
              })
            }
          />
        </div>
        <Button className="mt-4" size="sm" variant="gold" onClick={() => void giftEveryone()}>
          <Icon name="coins" size={14} /> แจกให้ทุกคน
        </Button>
      </section>

      <section className="panel p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-text">ประกาศหน้าเว็บ</h3>
        <p className="mt-1 text-xs text-muted">แสดงใต้เมนูหลักทุกหน้าให้ผู้เล่นทุกคนเห็น</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={announcement}
            onChange={(event) => setAnnouncement(event.target.value.slice(0, 240))}
            placeholder="เช่น เปิดซีซันใหม่คืนนี้ 20:00"
            className={`${inputClass} min-h-11 flex-1`}
          />
          <Button size="sm" onClick={saveAnnouncement}>
            บันทึกประกาศ
          </Button>
        </div>
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-text">โค้ดแลกของ</h3>
            <p className="mt-1 text-xs text-muted">
              ผู้เล่นกรอกที่ช่อง “แลกโค้ด” หน้าแรก — หนึ่งบัญชีแลกได้หนึ่งครั้งต่อรหัส รหัสมีจำนวนสิทธิ์ตามที่กำหนด
            </p>
          </div>
          <span className="rounded-full border border-line px-2.5 py-1 text-[0.68rem] text-muted">{codes.length} รหัส</span>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-[0.7rem] text-faint lg:col-span-2">
            รหัส (เว้นว่างให้ระบบสุ่มให้)
            <input
              className={`${inputClass} mt-1 font-mono uppercase tracking-[0.1em]`}
              value={codeName}
              onChange={(event) => setCodeName(event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32))}
              placeholder="AETHER-SEASON2"
            />
          </label>
          <label className="text-[0.7rem] text-faint">
            จำนวนสิทธิ์
            <input className={`${inputClass} mt-1`} inputMode="numeric" value={codeUses} onChange={(event) => setCodeUses(digits(event.target.value))} />
          </label>
          <label className="text-[0.7rem] text-faint">
            หินวิญญาณ
            <input className={`${inputClass} mt-1`} inputMode="numeric" value={codeStones} onChange={(event) => setCodeStones(digits(event.target.value))} />
          </label>
          <label className="text-[0.7rem] text-faint">
            หยกจักรพรรดิ
            <input className={`${inputClass} mt-1`} inputMode="numeric" value={codeJade} onChange={(event) => setCodeJade(digits(event.target.value))} />
          </label>
        </div>

        <div className="mt-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[0.7rem] text-faint">ไอเท็มในโค้ด ({codeItems.size})</p>
            <Button size="sm" variant="ghost" onClick={() => setCodeItems(new Set())}>
              ล้าง
            </Button>
          </div>
          <ItemChips
            selected={codeItems}
            onToggle={(id, active) =>
              setCodeItems((prev) => {
                const next = new Set(prev);
                if (active) next.add(id);
                else next.delete(id);
                return next;
              })
            }
          />
        </div>

        <Button className="mt-4" size="sm" variant="gold" disabled={codeBusy} onClick={() => void createCode()}>
          <Icon name="gift" size={14} /> {codeBusy ? 'กำลังสร้าง…' : 'สร้างโค้ด'}
        </Button>

        {codes.length > 0 ? (
          <ul className="mt-4 divide-y divide-line/60 border-t border-line/60">
            {codes.map((code) => {
              const gifts = [
                code.stones ? `${formatNumber(code.stones)} หิน` : '',
                code.jade ? `${formatNumber(code.jade)} หยก` : '',
                code.items.length ? `${code.items.length} ไอเท็ม` : '',
              ].filter(Boolean).join(' · ');
              return (
                <li key={code.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="font-mono text-sm text-text">{code.code}</p>
                    <p className="mt-0.5 text-[0.68rem] text-muted">
                      {gifts || 'ไม่มีของ'} · ใช้แล้ว {code.uses}/{code.maxUses}
                    </p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => void removeCode(code)}>
                    ลบ
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-text">ผู้เล่นในฐานข้อมูล</h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void load(query);
              }}
              placeholder="ค้นหาอีเมล / ชื่อ"
              className={`${inputClass} w-44`}
            />
            <Button size="sm" variant="secondary" onClick={() => void load(query)} disabled={loading}>
              <Icon name="eye" size={14} /> ค้นหา
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setCreateOpen((open) => !open)}>
              <Icon name="user" size={14} /> สร้างบัญชี
            </Button>
          </div>
        </div>

        {createOpen ? (
          <div className="mt-3 grid gap-2 rounded-lg border border-line bg-[#0b0b13] p-3 sm:grid-cols-2">
            <label className="text-[0.7rem] text-faint">
              อีเมล
              <input className={`${inputClass} mt-1`} value={newEmail} onChange={(e) => setNewEmail(e.target.value)} autoComplete="off" />
            </label>
            <label className="text-[0.7rem] text-faint">
              รหัสผ่าน (8+ ตัว)
              <input className={`${inputClass} mt-1`} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="off" />
            </label>
            <label className="text-[0.7rem] text-faint">
              ชื่อ
              <input className={`${inputClass} mt-1`} value={newName} onChange={(e) => setNewName(e.target.value)} />
            </label>
            <label className="text-[0.7rem] text-faint">
              สิทธิ์
              <select className={`${inputClass} mt-1`} value={newRole} onChange={(e) => setNewRole(e.target.value === 'admin' ? 'admin' : 'player')}>
                <option value="player">ผู้เล่น</option>
                <option value="admin">แอดมิน</option>
              </select>
            </label>
            <Button size="sm" className="sm:col-span-2" disabled={!newEmail || newPassword.length < 8} onClick={() => void createUser()}>
              สร้างบัญชี
            </Button>
          </div>
        ) : null}

        <div className="mt-4 flex flex-col gap-3">
          {users.length === 0 && !loading ? (
            <p className="rounded-lg border border-line bg-surface-2 px-3 py-6 text-center text-xs text-faint">
              ไม่พบบัญชีในฐานข้อมูล
            </p>
          ) : null}

          {users.map((row) => (
            <article key={row.id} className="rounded-xl border border-line bg-surface-2/60 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-text">
                    {row.ign || row.name || 'ไม่มีชื่อในเกม'}
                    {row.role === 'admin' ? (
                      <span className="rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 text-[0.6rem] text-gold">แอดมิน</span>
                    ) : null}
                    {row.banned ? (
                      <span className="rounded-full border border-coral/40 bg-coral/10 px-2 py-0.5 text-[0.6rem] text-coral">ถูกระงับ</span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 break-all text-xs text-muted">{row.email}</p>
                  <p className="mt-1 text-[0.68rem] text-faint">
                    RP {formatNumber(row.rp)} · WPM {row.peakWpm} · ลีก {row.league}
                    {row.lastLogin ? ` · ล็อกอิน ${new Date(row.lastLogin).toLocaleString('th-TH')}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant={openId === row.id ? 'primary' : 'secondary'} onClick={() => setOpenId(openId === row.id ? null : row.id)}>
                    <Icon name="crown" size={14} /> {openId === row.id ? 'ปิด' : 'จัดการ'}
                  </Button>
                  <Button size="sm" variant="danger" disabled={row.id === user.id} onClick={() => void removeUser(row)}>
                    <Icon name="trash" size={14} /> ลบ
                  </Button>
                </div>
              </div>

              {openId === row.id ? (
                <UserEditor
                  userId={row.id}
                  selfId={user.id}
                  onChanged={() => void load(query)}
                  onClose={() => setOpenId(null)}
                />
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <section className="panel p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-text">บันทึกการแก้ไขล่าสุด</h3>
        <div className="mt-3 flex flex-col gap-2">
          {audit.length === 0 ? <p className="text-xs text-faint">ยังไม่มีการแก้ไข</p> : null}
          {audit.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2 text-xs last:border-0">
              <span className="text-muted">
                <span className="text-text">{entry.actor_email || 'ระบบ'}</span> · {entry.action}
                {entry.target ? ` · ${entry.target}` : ''}
              </span>
              <span className="text-faint">{new Date(entry.created_at).toLocaleString('th-TH')}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
