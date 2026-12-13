import type { LeaderboardEntry, LanguageMode, PlayerProfile } from '../types';

export interface AccountUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  role: 'admin' | 'player';
  banned: boolean;
  createdAt: string;
  lastLogin: string | null;
}

export interface SiteConfig {
  googleEnabled: boolean;
  passwordEnabled?: boolean;
  announcement: string;
}

export interface AdminUserPatch {
  role?: 'admin' | 'player';
  banned?: boolean;
  name?: string;
  newPassword?: string;
  forceLogout?: boolean;
  ign?: string;
  exp?: number;
  rp?: { TH?: number; EN?: number };
  setStones?: number;
  setJade?: number;
  giftStones?: number;
  giftJade?: number;
  addItems?: string[];
  removeItems?: string[];
  equipped?: Partial<Record<'avatarId' | 'frameId' | 'bannerId' | 'titleId' | 'vfxSkinId' | 'sfxSkinId', string>>;
}

export interface RedeemCode {
  id: string;
  code: string;
  stones: number;
  jade: number;
  items: string[];
  maxUses: number;
  uses: number;
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export interface RedeemGrant {
  stones: number;
  jade: number;
  items: string[];
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
    ...init,
  });
  const text = await response.text();
  const body = text ? (JSON.parse(text) as T & { error?: string }) : ({} as T & { error?: string });
  if (!response.ok) {
    throw new ApiError(response.status, body.error || `http_${response.status}`);
  }
  return body as T;
}

export const api = {
  async config(): Promise<SiteConfig> {
    return request<SiteConfig>('/config');
  },
  async me(): Promise<{ user: AccountUser | null }> {
    return request<{ user: AccountUser | null }>('/auth/me');
  },
  async redeemCode(code: string): Promise<RedeemGrant> {
    return request<RedeemGrant>('/redeem', { method: 'POST', body: JSON.stringify({ code }) });
  },
  async login(email: string, password: string): Promise<{ user: AccountUser }> {
    return request<{ user: AccountUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  async register(email: string, password: string, name: string): Promise<{ user: AccountUser }> {
    return request<{ user: AccountUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
  },
  loginWithGoogle() {
    window.location.href = '/api/auth/google';
  },
  async logout(): Promise<void> {
    await request('/auth/logout', { method: 'POST' });
  },
  async getSave(): Promise<{ save: PlayerProfile | null; updatedAt: string | null }> {
    return request<{ save: PlayerProfile | null; updatedAt: string | null }>('/save');
  },
  async putSave(
    save: PlayerProfile,
    baseUpdatedAt: string | null,
  ): Promise<{ updatedAt: string | null; conflict: PlayerProfile | null }> {
    const response = await fetch('/api/save', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ save, baseUpdatedAt }),
    });
    const body = (await response.json().catch(() => ({}))) as {
      updatedAt?: string;
      save?: PlayerProfile;
      error?: string;
    };
    if (response.status === 409 && body.error === 'save_changed' && body.save) {
      return { updatedAt: body.updatedAt ?? null, conflict: body.save };
    }
    if (!response.ok) throw new ApiError(response.status, body.error || `http_${response.status}`);
    return { updatedAt: body.updatedAt ?? null, conflict: null };
  },
  /** Fire-and-forget upload used while the page is closing (keepalive lets it outlive the tab). */
  flushSave(save: PlayerProfile, baseUpdatedAt: string | null): void {
    try {
      void fetch('/api/save', {
        method: 'PUT',
        credentials: 'include',
        keepalive: true,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ save, baseUpdatedAt }),
      }).catch(() => undefined);
    } catch {
      /* nothing more can be done while unloading */
    }
  },
  async saveMeta(): Promise<{ updatedAt: string | null }> {
    return request<{ updatedAt: string | null }>('/save/meta');
  },
  async leaderboard(league: LanguageMode, metric: 'rp' | 'wpm'): Promise<LeaderboardEntry[]> {
    const data = await request<{ entries: LeaderboardEntry[] }>(
      `/leaderboard?league=${league}&metric=${metric}`,
    );
    return data.entries;
  },
  admin: {
    async overview() {
      return request<{
        totals: { users: number; banned: number; saves: number; sessions: number; audits: number };
        recent: AccountUser[];
        announcement: string;
      }>('/admin/overview');
    },
    async users(query: string) {
      return request<{
        users: Array<
          AccountUser & { ign: string; rp: number; peakWpm: number; league: string; saveUpdated: string | null }
        >;
      }>(`/admin/users?q=${encodeURIComponent(query)}`);
    },
    async user(id: string) {
      return request<{
        user: AccountUser & { hasPassword: boolean; hasGoogle: boolean };
        save: PlayerProfile | null;
        saveUpdated: string | null;
      }>(`/admin/users/${id}`);
    },
    async createUser(input: { email: string; password: string; name: string; role: 'admin' | 'player' }) {
      return request<{ user: AccountUser }>('/admin/users', { method: 'POST', body: JSON.stringify(input) });
    },
    async updateUser(id: string, patch: AdminUserPatch) {
      return request<{ user: AccountUser; save?: PlayerProfile }>(`/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    },
    async replaceSave(id: string, save: unknown) {
      return request<{ ok: true }>(`/admin/users/${id}/save`, { method: 'PUT', body: JSON.stringify({ save }) });
    },
    async resetSave(id: string) {
      return request<{ ok: true }>(`/admin/users/${id}/save`, { method: 'DELETE' });
    },
    async gift(input: { target: string; stones: number; jade: number; items: string[] }) {
      return request<{ ok: true; recipients: number }>('/admin/gift', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
    async codes() {
      return request<{ codes: RedeemCode[] }>('/admin/codes');
    },
    async createCode(input: { code?: string; stones: number; jade: number; items: string[]; maxUses: number }) {
      return request<{ code: RedeemCode }>('/admin/codes', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
    async deleteCode(id: string) {
      return request<{ ok: true }>(`/admin/codes/${id}`, { method: 'DELETE' });
    },
    async deleteUser(id: string) {
      return request<{ ok: true }>(`/admin/users/${id}`, { method: 'DELETE' });
    },
    async audit() {
      return request<{
        entries: Array<{
          id: number;
          actor_email: string;
          action: string;
          target: string;
          detail: Record<string, unknown>;
          created_at: string;
        }>;
      }>('/admin/audit');
    },
    async setAnnouncement(text: string) {
      return request<{ ok: true; announcement: string }>('/admin/announcement', {
        method: 'PUT',
        body: JSON.stringify({ text }),
      });
    },
  },
};
