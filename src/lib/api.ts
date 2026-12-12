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
  async putSave(save: PlayerProfile): Promise<void> {
    await request('/save', { method: 'PUT', body: JSON.stringify({ save }) });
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
    async updateUser(
      id: string,
      patch: {
        role?: 'admin' | 'player';
        banned?: boolean;
        spiritStones?: number;
        imperialJade?: number;
        addItems?: string[];
      },
    ) {
      return request<{ user: AccountUser }>(`/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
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
