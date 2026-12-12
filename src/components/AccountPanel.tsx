import { useState } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { useAuth } from '../state/AuthContext';
import type { ScreenId } from '../types';

export function AccountPanel({ onNavigate }: { onNavigate?: (screen: ScreenId) => void }) {
  const { status, user, config, error, signIn, signOut, clearError } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const handleSignOut = async () => {
    setBusy(true);
    await signOut();
    setBusy(false);
    toast.push({ tone: 'info', title: 'ออกจากระบบแล้ว', description: 'เซฟในเครื่องยังอยู่ครบ' });
  };

  const disabled = !config.googleEnabled;

  return (
    <section className="panel p-4 sm:p-5" aria-label="บัญชีผู้เล่น">
      <p className="mb-3 text-[0.62rem] uppercase tracking-[0.14em] text-faint">บัญชีผู้เล่น</p>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface-2">
            <Icon name={status === 'online' ? 'shield' : 'user'} size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text">
              {status === 'loading' ? 'กำลังตรวจสอบบัญชี…' : user ? user.name || user.email : 'ยังไม่ได้เข้าสู่ระบบ'}
            </p>
            <p className="mt-0.5 break-all text-xs text-muted">
              {user
                ? user.email
                : status === 'offline'
                  ? 'เซิร์ฟเวอร์ออฟไลน์ — เล่นด้วยเซฟในเครื่องนี้'
                  : 'เข้าสู่ระบบด้วย Google เพื่อเก็บเซฟและขึ้นกระดานอันดับจริง'}
            </p>
            {user ? (
              <p className="mt-1 text-[0.68rem] text-faint">
                {user.role === 'admin' ? 'แอดมิน · แก้ไขระบบได้ทุกส่วน' : 'ผู้เล่น'} · เซฟซิงก์กับฐานข้อมูลจริง
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {user ? (
            <>
              {user.role === 'admin' && onNavigate ? (
                <Button variant="secondary" size="sm" onClick={() => onNavigate('admin')}>
                  <Icon name="crown" size={15} /> แผงแอดมิน
                </Button>
              ) : null}
              <Button variant="ghost" size="sm" onClick={handleSignOut} disabled={busy}>
                <Icon name="logout" size={15} /> ออกจากระบบ
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={signIn} disabled={disabled}>
              <Icon name="user" size={15} /> {config.googleEnabled ? 'เข้าสู่ระบบด้วย Google' : 'Google ยังไม่พร้อม'}
            </Button>
          )}
        </div>
      </div>

      {error ? (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-xs text-coral">
          <span className="flex items-start gap-2">
            <Icon name="alert" size={14} className="mt-0.5" />
            {error}
          </span>
          <button type="button" onClick={clearError} className="text-coral/70 hover:text-coral">
            ปิด
          </button>
        </div>
      ) : null}

      {!user && disabled ? (
        <p className="mt-3 rounded-lg border border-line bg-surface-2 px-3 py-2 text-[0.7rem] leading-relaxed text-faint">
          ผู้ดูแลต้องตั้งค่า GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET ให้เซิร์ฟเวอร์ก่อน จึงจะเปิดล็อกอิน Google ได้
        </p>
      ) : null}
    </section>
  );
}
