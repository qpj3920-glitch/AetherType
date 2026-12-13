import { useState, type FormEvent } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { useToast } from './Toast';
import { authErrorMessage, useAuth } from '../state/AuthContext';

type Mode = 'login' | 'register';

export function AuthModal({ open }: { open: boolean }) {
  const { config, status, closeAuth, loginWithPassword, registerWithPassword, signInWithGoogle } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const offline = status === 'offline';
  const isRegister = mode === 'register';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      if (isRegister) {
        await registerWithPassword(email.trim(), password, name.trim());
        toast.push({ tone: 'success', title: 'สมัครสมาชิกสำเร็จ', description: 'บัญชีพร้อมใช้งาน — ถ้ามีเซฟผู้เยี่ยมชม ระบบจะถามก่อนนำเข้าเสมอ' });
      } else {
        await loginWithPassword(email.trim(), password);
        toast.push({ tone: 'success', title: 'เข้าสู่ระบบแล้ว' });
      }
      setPassword('');
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  return (
    <Modal
      open={open}
      onClose={closeAuth}
      title={isRegister ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}
      description="เก็บเซฟออนไลน์และขึ้นกระดานอันดับจริงด้วยอีเมลและรหัสผ่าน"
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {offline ? (
          <p className="rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-xs text-coral">
            เซิร์ฟเวอร์ออฟไลน์อยู่ตอนนี้ — ยังสมัครหรือเข้าสู่ระบบไม่ได้ เล่นด้วยเซฟในเครื่องไปก่อนได้
          </p>
        ) : null}

        {isRegister ? (
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-[0.78rem] text-muted">
              ชื่อที่แสดง <span className="text-faint">· ไม่บังคับ</span>
            </label>
            <input
              id="auth-name"
              className="field text-[0.95rem]"
              value={name}
              maxLength={80}
              autoComplete="nickname"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-[0.78rem] text-muted">
            อีเมล
          </label>
          <input
            id="auth-email"
            data-autofocus
            type="email"
            inputMode="email"
            className="field text-[0.95rem]"
            value={email}
            maxLength={254}
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-[0.78rem] text-muted">
            รหัสผ่าน {isRegister ? <span className="text-faint">· อย่างน้อย 8 ตัวอักษร</span> : null}
          </label>
          <input
            id="auth-password"
            type="password"
            className="field text-[0.95rem]"
            value={password}
            maxLength={128}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error ? (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-xs text-coral">
            <Icon name="alert" size={14} className="mt-0.5" />
            {error}
          </p>
        ) : null}

        <Button type="submit" variant="primary" className="w-full" disabled={busy || offline || !email || !password}>
          {busy ? 'กำลังดำเนินการ…' : isRegister ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}
        </Button>

        <p className="text-center text-xs text-muted">
          {isRegister ? 'มีบัญชีอยู่แล้ว? ' : 'ยังไม่มีบัญชี? '}
          <button
            type="button"
            className="text-jade underline-offset-2 hover:underline"
            onClick={() => switchMode(isRegister ? 'login' : 'register')}
          >
            {isRegister ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
          </button>
        </p>

        {config.googleEnabled ? (
          <div className="border-t border-line pt-4">
            <Button type="button" variant="secondary" className="w-full" onClick={signInWithGoogle}>
              <Icon name="user" size={15} /> เข้าสู่ระบบด้วย Google
            </Button>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
