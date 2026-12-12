import { useCallback, useEffect, useState } from 'react';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { SectionHeader } from '../components/primitives';
import { useToast } from '../components/Toast';
import { api, type AccountUser } from '../lib/api';
import { formatNumber } from '../lib/format';
import { useAuth } from '../state/AuthContext';
import type { ScreenId } from '../types';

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

const ITEM_PRESETS = ['av-oracle', 'av-shadow', 'frame-dragon', 'frame-celestial', 'banner-castle', 'banner-market'];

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
  const [grantId, setGrantId] = useState<string | null>(null);
  const [stones, setStones] = useState('0');
  const [jade, setJade] = useState('0');
  const [items, setItems] = useState('');

  const load = useCallback(
    async (search = '') => {
      setLoading(true);
      setError(null);
      try {
        const [ov, list, log] = await Promise.all([
          api.admin.overview(),
          api.admin.users(search),
          api.admin.audit(),
        ]);
        setOverview(ov);
        setUsers(list.users);
        setAudit(log.entries);
        setAnnouncement(ov.announcement);
      } catch (cause) {
        setError(cause instanceof Error && cause.message === 'forbidden' ? 'บัญชีนี้ไม่มีสิทธิ์แอดมิน' : 'โหลดข้อมูลแอดมินไม่สำเร็จ');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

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
        <p className="mt-1 text-xs text-muted">เข้าสู่ระบบด้วยบัญชีที่กำหนดเป็นเจ้าของระบบเพื่อจัดการทุกส่วน</p>
        <Button className="mt-4" size="sm" onClick={() => onNavigate('lobby')}>
          กลับหอคอย
        </Button>
      </div>
    );
  }

  const patchUser = async (id: string, patch: Parameters<typeof api.admin.updateUser>[1], label: string) => {
    try {
      await api.admin.updateUser(id, patch);
      toast.push({ tone: 'success', title: label });
      await load(query);
    } catch {
      toast.push({ tone: 'error', title: 'แก้ไขไม่สำเร็จ', description: 'ตรวจสอบสิทธิ์หรือข้อมูลอีกครั้ง' });
    }
  };

  const removeUser = async (target: AdminUser) => {
    if (!window.confirm(`ลบบัญชี ${target.email} และเซฟทั้งหมดถาวร?`)) return;
    try {
      await api.admin.deleteUser(target.id);
      toast.push({ tone: 'success', title: 'ลบบัญชีแล้ว', description: target.email });
      await load(query);
    } catch {
      toast.push({ tone: 'error', title: 'ลบไม่สำเร็จ', description: 'บัญชีเจ้าของระบบลบไม่ได้' });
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

  const submitGrant = async (target: AdminUser) => {
    const addItems = items
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    await patchUser(
      target.id,
      {
        spiritStones: Number(stones) || 0,
        imperialJade: Number(jade) || 0,
        ...(addItems.length ? { addItems } : {}),
      },
      `ปรับทรัพย์ให้ ${target.email}`,
    );
    setGrantId(null);
    setStones('0');
    setJade('0');
    setItems('');
  };

  return (
    <div className="flex flex-col gap-5">
      <SectionHeader
        eyebrow="ADMIN · ฐานข้อมูลจริง"
        title="แผงควบคุมระบบ"
        description="จัดการบัญชี ทรัพย์ในเกม ประกาศ และดูบันทึกการแก้ไข ทุกอย่างเขียนลง PostgreSQL จริง"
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
        <h3 className="text-sm font-semibold text-text">ประกาศหน้าเว็บ</h3>
        <p className="mt-1 text-xs text-muted">แสดงใต้เมนูหลักทุกหน้าให้ผู้เล่นทุกคนเห็น</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={announcement}
            onChange={(event) => setAnnouncement(event.target.value.slice(0, 240))}
            placeholder="เช่น เปิดซีซันใหม่คืนนี้ 20:00"
            className="min-h-11 flex-1 rounded-lg border border-line bg-surface-2 px-3 text-sm text-text outline-none focus:border-jade/60"
          />
          <Button size="sm" onClick={saveAnnouncement}>
            บันทึกประกาศ
          </Button>
        </div>
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-text">ผู้เล่นในฐานข้อมูล</h3>
          <div className="flex items-center gap-2">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void load(query);
              }}
              placeholder="ค้นหาอีเมล / ชื่อ"
              className="min-h-10 w-44 rounded-lg border border-line bg-surface-2 px-3 text-xs text-text outline-none focus:border-jade/60"
            />
            <Button size="sm" variant="secondary" onClick={() => void load(query)} disabled={loading}>
              <Icon name="eye" size={14} /> ค้นหา
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {users.length === 0 && !loading ? (
            <p className="rounded-lg border border-line bg-surface-2 px-3 py-6 text-center text-xs text-faint">
              ยังไม่มีบัญชีในฐานข้อมูล — ผู้เล่นต้องเข้าสู่ระบบด้วย Google ก่อน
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
                  <Button size="sm" variant="secondary" onClick={() => setGrantId(grantId === row.id ? null : row.id)}>
                    <Icon name="coins" size={14} /> ให้ทรัพย์
                  </Button>
                  <Button
                    size="sm"
                    variant={row.role === 'admin' ? 'ghost' : 'gold'}
                    onClick={() => void patchUser(row.id, { role: row.role === 'admin' ? 'player' : 'admin' }, 'เปลี่ยนสิทธิ์แล้ว')}
                  >
                    <Icon name="crown" size={14} /> {row.role === 'admin' ? 'ถอดแอดมิน' : 'ตั้งเป็นแอดมิน'}
                  </Button>
                  <Button
                    size="sm"
                    variant={row.banned ? 'secondary' : 'danger'}
                    onClick={() => void patchUser(row.id, { banned: !row.banned }, row.banned ? 'ปลดระงับแล้ว' : 'ระงับบัญชีแล้ว')}
                  >
                    <Icon name={row.banned ? 'check' : 'lock'} size={14} /> {row.banned ? 'ปลดระงับ' : 'ระงับ'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => void removeUser(row)}>
                    <Icon name="trash" size={14} /> ลบ
                  </Button>
                </div>
              </div>

              {grantId === row.id ? (
                <div className="mt-3 grid gap-2 rounded-lg border border-line bg-[#0b0b13] p-3 sm:grid-cols-[1fr_1fr_2fr_auto]">
                  <label className="text-[0.68rem] text-faint">
                    หินวิญญาณ
                    <input
                      value={stones}
                      onChange={(event) => setStones(event.target.value.replace(/\D/g, ''))}
                      className="mt-1 min-h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-text outline-none focus:border-jade/60"
                    />
                  </label>
                  <label className="text-[0.68rem] text-faint">
                    หยกจักรพรรดิ
                    <input
                      value={jade}
                      onChange={(event) => setJade(event.target.value.replace(/\D/g, ''))}
                      className="mt-1 min-h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-text outline-none focus:border-jade/60"
                    />
                  </label>
                  <label className="text-[0.68rem] text-faint">
                    ไอเท็ม (คั่นด้วย ,)
                    <input
                      value={items}
                      onChange={(event) => setItems(event.target.value)}
                      placeholder={ITEM_PRESETS.join(', ')}
                      className="mt-1 min-h-10 w-full rounded-lg border border-line bg-surface-2 px-2 text-sm text-text outline-none focus:border-jade/60"
                    />
                  </label>
                  <Button size="sm" className="self-end" onClick={() => void submitGrant(row)}>
                    บันทึก
                  </Button>
                </div>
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
