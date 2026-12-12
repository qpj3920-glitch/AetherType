import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type AccountUser, type SiteConfig } from '../lib/api';

export type AuthStatus = 'loading' | 'online' | 'offline';

interface AuthApi {
  status: AuthStatus;
  user: AccountUser | null;
  config: SiteConfig;
  error: string | null;
  signIn: () => void;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  clearError: () => void;
}

const DEFAULT_CONFIG: SiteConfig = { googleEnabled: false, announcement: '' };

const AuthContext = createContext<AuthApi | null>(null);

const LOGIN_ERRORS: Record<string, string> = {
  google_not_configured: 'ยังไม่ได้ตั้งค่า Google OAuth บนเซิร์ฟเวอร์',
  state_mismatch: 'เซสชันล็อกอินหมดอายุ กรุณาลองใหม่',
  token_exchange: 'แลกโทเคนกับ Google ไม่สำเร็จ',
  banned: 'บัญชีนี้ถูกระงับการใช้งาน',
  server_error: 'เซิร์ฟเวอร์ขัดข้อง กรุณาลองใหม่',
  email_unverified: 'อีเมล Google นี้ยังไม่ได้ยืนยัน',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AccountUser | null>(null);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_CONFIG);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [me, site] = await Promise.all([api.me(), api.config()]);
      setUser(me.user);
      setConfig(site);
      setStatus('online');
    } catch {
      setStatus('offline');
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const params = new URLSearchParams(window.location.search);
    const loginError = params.get('login_error');
    if (loginError) {
      setError(LOGIN_ERRORS[loginError] ?? 'เข้าสู่ระบบไม่สำเร็จ');
      params.delete('login_error');
    }
    if (params.get('welcome')) params.delete('welcome');
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(null, '', next);
    }
  }, [refresh]);

  const signIn = useCallback(() => {
    if (!config.googleEnabled) {
      setError('ยังไม่ได้ตั้งค่า Google OAuth — ใส่ GOOGLE_CLIENT_ID และ GOOGLE_CLIENT_SECRET ที่เซิร์ฟเวอร์');
      return;
    }
    api.loginWithGoogle();
  }, [config.googleEnabled]);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setError(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AuthApi>(
    () => ({ status, user, config, error, signIn, signOut, refresh, clearError }),
    [status, user, config, error, signIn, signOut, refresh, clearError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthApi {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
