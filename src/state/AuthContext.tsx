import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, type AccountUser, type SiteConfig } from '../lib/api';
import { AuthModal } from '../components/AuthModal';
import { getPlayMode, setPlayMode, type PlayMode } from '../lib/save';

export type AuthStatus = 'loading' | 'online' | 'offline';

interface AuthApi {
  status: AuthStatus;
  user: AccountUser | null;
  config: SiteConfig;
  error: string | null;
  playMode: PlayMode | null;
  signIn: () => void;
  signInWithGoogle: () => void;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  registerWithPassword: (email: string, password: string, name: string) => Promise<void>;
  closeAuth: () => void;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  clearError: () => void;
  startGuest: () => void;
  forgetPlayMode: () => void;
}

const DEFAULT_CONFIG: SiteConfig = { googleEnabled: false, passwordEnabled: true, announcement: '' };

const AuthContext = createContext<AuthApi | null>(null);

const LOGIN_ERRORS: Record<string, string> = {
  google_not_configured: 'ยังไม่ได้ตั้งค่า Google OAuth บนเซิร์ฟเวอร์',
  state_mismatch: 'เซสชันล็อกอินหมดอายุ กรุณาลองใหม่',
  token_exchange: 'แลกโทเคนกับ Google ไม่สำเร็จ',
  banned: 'บัญชีนี้ถูกระงับการใช้งาน',
  server_error: 'เซิร์ฟเวอร์ขัดข้อง กรุณาลองใหม่',
  email_unverified: 'อีเมล Google นี้ยังไม่ได้ยืนยัน',
};

const AUTH_FORM_ERRORS: Record<string, string> = {
  invalid_email: 'รูปแบบอีเมลไม่ถูกต้อง',
  weak_password: 'รหัสผ่านต้องยาว 8–128 ตัวอักษร',
  email_taken: 'อีเมลนี้ถูกใช้สมัครแล้ว ลองเข้าสู่ระบบแทน',
  email_reserved: 'อีเมลนี้สงวนไว้สำหรับเจ้าของระบบ (ใช้ล็อกอินด้วย Google เท่านั้น)',
  invalid_credentials: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  banned: 'บัญชีนี้ถูกระงับการใช้งาน',
  rate_limited: 'ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่',
  server_error: 'เซิร์ฟเวอร์ขัดข้อง กรุณาลองใหม่',
  database_unavailable: 'เซิร์ฟเวอร์ยังเชื่อมฐานข้อมูลไม่ได้',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AccountUser | null>(null);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_CONFIG);
  const [error, setError] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [playMode, setPlayModeState] = useState<PlayMode | null>(() => getPlayMode());

  const rememberPlayMode = useCallback((mode: PlayMode | null) => {
    setPlayModeState(mode);
    setPlayMode(mode);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [me, site] = await Promise.all([api.me(), api.config()]);
      setUser(me.user);
      setConfig(site);
      setStatus('online');
      if (me.user) rememberPlayMode('account');
    } catch {
      setStatus('offline');
      setUser(null);
    }
  }, [rememberPlayMode]);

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
    setError(null);
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => setAuthOpen(false), []);

  const startGuest = useCallback(() => {
    setError(null);
    setAuthOpen(false);
    rememberPlayMode('guest');
  }, [rememberPlayMode]);

  const forgetPlayMode = useCallback(() => {
    rememberPlayMode(null);
  }, [rememberPlayMode]);

  const signInWithGoogle = useCallback(() => {
    if (!config.googleEnabled) {
      setError('ยังไม่ได้ตั้งค่า Google OAuth บนเซิร์ฟเวอร์ — ใช้อีเมลและรหัสผ่านแทนได้');
      return;
    }
    api.loginWithGoogle();
  }, [config.googleEnabled]);

  const loginWithPassword = useCallback(
    async (email: string, password: string) => {
      const result = await api.login(email, password);
      setUser(result.user);
      setStatus('online');
      setAuthOpen(false);
      rememberPlayMode('account');
    },
    [rememberPlayMode],
  );

  const registerWithPassword = useCallback(
    async (email: string, password: string, name: string) => {
      const result = await api.register(email, password, name);
      setUser(result.user);
      setStatus('online');
      setAuthOpen(false);
      rememberPlayMode('account');
    },
    [rememberPlayMode],
  );

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setError(null);
      rememberPlayMode(null);
    }
  }, [rememberPlayMode]);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AuthApi>(
    () => ({
      status, user, config, error, playMode, signIn, signInWithGoogle, loginWithPassword, registerWithPassword,
      closeAuth, signOut, refresh, clearError, startGuest, forgetPlayMode,
    }),
    [
      status, user, config, error, playMode, signIn, signInWithGoogle, loginWithPassword, registerWithPassword,
      closeAuth, signOut, refresh, clearError, startGuest, forgetPlayMode,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal open={authOpen && !user} />
    </AuthContext.Provider>
  );
}

export function authErrorMessage(error: unknown): string {
  const code = error instanceof ApiError ? error.code : '';
  return AUTH_FORM_ERRORS[code] ?? 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่';
}

export function useAuth(): AuthApi {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
