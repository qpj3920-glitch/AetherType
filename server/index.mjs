import express from 'express';
import pg from 'pg';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const PORT = Number(process.env.API_PORT || 3100);
const DB_URL = process.env.DATABASE_URL || 'postgres://aether@127.0.0.1:55432/aethertype';
const GOOGLE_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const OWNER_EMAIL = (process.env.OWNER_EMAIL || 'pornpawee9618@gmail.com').trim().toLowerCase();
const BASE_URL = (process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || `${BASE_URL}/api/auth/google/callback`;
const SESSION_DAYS = 30;
const MAX_SAVE_BYTES = 300_000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ON_VERCEL = Boolean(process.env.VERCEL);
const pool = new pg.Pool({ connectionString: DB_URL, max: ON_VERCEL ? 3 : 10 });

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_sub text UNIQUE,
  email text UNIQUE NOT NULL,
  name text NOT NULL DEFAULT '',
  avatar_url text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'player',
  banned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login timestamptz
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS saves (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data jsonb NOT NULL,
  ign text NOT NULL DEFAULT '',
  class_type text NOT NULL DEFAULT 'SWORD',
  league text NOT NULL DEFAULT 'TH',
  rp integer NOT NULL DEFAULT 0,
  peak_wpm integer NOT NULL DEFAULT 0,
  accuracy real NOT NULL DEFAULT 0,
  avatar_id text NOT NULL DEFAULT 'av-sword',
  frame_id text NOT NULL DEFAULT 'frame-bamboo',
  banner_id text NOT NULL DEFAULT 'banner-peak',
  title_id text NOT NULL DEFAULT 'title-wanderer',
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admin_audit (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_email text NOT NULL DEFAULT '',
  action text NOT NULL,
  target text NOT NULL DEFAULT '',
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
CREATE INDEX IF NOT EXISTS save_board_idx ON saves(league, rp DESC);
`;

async function migrate() {
  await pool.query(SCHEMA);
  await pool.query(
    `INSERT INTO settings(key, value) VALUES ('announcement', '""'::jsonb)
     ON CONFLICT (key) DO NOTHING`,
  );
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    if (!key) continue;
    out[key] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function cookie(name, value, opts = {}) {
  const bits = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (opts.maxAge !== undefined) bits.push(`Max-Age=${opts.maxAge}`);
  if (opts.secure) bits.push('Secure');
  return bits.join('; ');
}

function secureCookies(req) {
  return IS_PROD || req.headers['x-forwarded-proto'] === 'https';
}

function sha(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

function int(value, min, max, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function str(value, max = 200) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function deriveSave(raw) {
  const data = raw && typeof raw === 'object' ? raw : null;
  if (!data) return null;
  const equipped = data.equipped && typeof data.equipped === 'object' ? data.equipped : {};
  const stats = data.stats && typeof data.stats === 'object' ? data.stats : {};
  const league = data.league === 'EN' ? 'EN' : 'TH';
  const active = stats[league] && typeof stats[league] === 'object' ? stats[league] : {};
  const games = int(active.games, 0, 1_000_000, 0);
  const accuracySum = Number(active.accuracySum) || 0;
  return {
    ign: str(data.ign, 24) || 'ผู้เล่น',
    class_type: data.classType === 'MAGE' || data.classType === 'TAOIST' ? data.classType : 'SWORD',
    league,
    rp: int(active.rp, 0, 99_999),
    peak_wpm: int(active.peakWpm, 0, 400),
    accuracy: games > 0 ? Math.min(100, Math.max(0, accuracySum / games)) : 0,
    avatar_id: str(equipped.avatarId, 32) || 'av-sword',
    frame_id: str(equipped.frameId, 32) || 'frame-bamboo',
    banner_id: str(equipped.bannerId, 32) || 'banner-peak',
    title_id: str(equipped.titleId, 32) || 'title-wanderer',
  };
}

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    role: row.role,
    banned: row.banned,
    createdAt: row.created_at,
    lastLogin: row.last_login,
  };
}

async function loadSession(req) {
  const token = parseCookies(req.headers.cookie).at;
  if (!token || token.length < 20) return null;
  const { rows } = await pool.query(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha(token)],
  );
  const user = rows[0];
  if (!user || user.banned) return null;
  return user;
}

async function issueSession(res, req, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  await pool.query(
    `INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
    [sha(token), userId, expires],
  );
  res.setHeader(
    'Set-Cookie',
    cookie('at', token, { maxAge: SESSION_DAYS * 86400, secure: secureCookies(req) }),
  );
}

function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'unauthenticated' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'unauthenticated' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  next();
}

async function audit(req, action, target, detail = {}) {
  await pool.query(
    `INSERT INTO admin_audit(actor_id, actor_email, action, target, detail)
     VALUES ($1, $2, $3, $4, $5)`,
    [req.user?.id ?? null, req.user?.email ?? '', action, String(target), detail],
  );
}


const scrypt = (password, salt) =>
  new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => (err ? reject(err) : resolve(key)));
  });

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt);
  return `scrypt$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

async function verifyPassword(password, stored) {
  const [scheme, saltB64, keyB64] = String(stored || '').split('$');
  if (scheme !== 'scrypt' || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, 'base64url');
  const actual = await scrypt(password.normalize('NFKC'), Buffer.from(saltB64, 'base64url'));
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// Burned when the email is unknown so login timing does not reveal which emails exist.
const DUMMY_HASH = await hashPassword('aethertype-dummy-password');

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

app.use(async (req, _res, next) => {
  try {
    req.user = await loadSession(req);
  } catch (error) {
    req.user = null;
  }
  next();
});

const attempts = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset < now) {
    attempts.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'up', google: Boolean(GOOGLE_ID && GOOGLE_SECRET) });
  } catch {
    res.status(503).json({ ok: false, db: 'down' });
  }
});

app.get('/api/config', async (_req, res) => {
  const { rows } = await pool.query(`SELECT value FROM settings WHERE key = 'announcement'`);
  res.json({
    googleEnabled: Boolean(GOOGLE_ID && GOOGLE_SECRET),
    passwordEnabled: true,
    announcement: rows[0]?.value?.text ?? '',
  });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

app.get('/api/auth/google', (req, res) => {
  if (!GOOGLE_ID || !GOOGLE_SECRET) {
    return res.status(503).json({ error: 'google_not_configured' });
  }
  const state = crypto.randomBytes(16).toString('base64url');
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', GOOGLE_ID);
  url.searchParams.set('redirect_uri', REDIRECT_URI);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  url.searchParams.set('access_type', 'online');
  url.searchParams.set('prompt', 'select_account');
  res.setHeader(
    'Set-Cookie',
    cookie('gs', state, { maxAge: 600, secure: secureCookies(req), sameSite: 'Lax' }),
  );
  res.redirect(url.toString());
});

app.get('/api/auth/google/callback', async (req, res) => {
  const fail = (reason) => res.redirect(`/?login_error=${encodeURIComponent(reason)}`);
  if (!GOOGLE_ID || !GOOGLE_SECRET) return fail('google_not_configured');
  const state = parseCookies(req.headers.cookie).gs;
  if (!state || state !== req.query.state) return fail('state_mismatch');
  if (typeof req.query.code !== 'string') return fail('missing_code');
  if (!rateLimit(`oauth:${req.ip}`, 20, 60_000)) return fail('rate_limited');

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: req.query.code,
        client_id: GOOGLE_ID,
        client_secret: GOOGLE_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) return fail('token_exchange');
    const tokens = await tokenRes.json();
    const payload = JSON.parse(Buffer.from(String(tokens.id_token).split('.')[1], 'base64url').toString('utf8'));
    if (payload.aud !== GOOGLE_ID) return fail('audience');
    if (payload.iss !== 'accounts.google.com' && payload.iss !== 'https://accounts.google.com') return fail('issuer');
    if (!payload.sub || !payload.email) return fail('profile');
    if (payload.email_verified !== true && payload.email_verified !== 'true') return fail('email_unverified');

    const email = String(payload.email).toLowerCase();
    const role = email === OWNER_EMAIL ? 'admin' : 'player';
    // Same verified email as a password account: link it and drop the password, so whoever
    // registered that address first (unverified) cannot keep access after the real owner signs in.
    await pool.query(
      `UPDATE users SET google_sub = $1, password_hash = NULL
       WHERE lower(email) = $2 AND google_sub IS NULL`,
      [payload.sub, email],
    );
    const { rows } = await pool.query(
      `INSERT INTO users(google_sub, email, name, avatar_url, role, last_login)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (google_sub) DO UPDATE
         SET email = EXCLUDED.email, name = EXCLUDED.name, avatar_url = EXCLUDED.avatar_url,
             last_login = now(),
             role = CASE WHEN lower(EXCLUDED.email) = $6 THEN 'admin' ELSE users.role END
       RETURNING *`,
      [payload.sub, email, str(payload.name, 80) || email.split('@')[0], str(payload.picture, 500), role, OWNER_EMAIL],
    );
    const user = rows[0];
    if (user.banned) return fail('banned');
    await issueSession(res, req, user.id);
    res.setHeader('Set-Cookie', [
      res.getHeader('Set-Cookie'),
      cookie('gs', '', { maxAge: 0 }),
    ].filter(Boolean));
    res.redirect('/?welcome=1');
  } catch (error) {
    console.error('oauth callback failed', error);
    fail('server_error');
  }
});

app.post('/api/auth/register', async (req, res) => {
  if (!rateLimit(`reg:${req.ip}`, 10, 60 * 60_000)) return res.status(429).json({ error: 'rate_limited' });
  const email = str(req.body?.email, 254).trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const name = str(req.body?.name, 80).trim();
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'invalid_email' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'weak_password' });
  // Password sign-ups are unverified, so the owner address can never be claimed this way.
  if (email === OWNER_EMAIL) return res.status(409).json({ error: 'email_reserved' });
  try {
    const passwordHash = await hashPassword(password);
    const { rows } = await pool.query(
      `INSERT INTO users(email, name, password_hash, role, last_login)
       VALUES ($1, $2, $3, 'player', now())
       ON CONFLICT (email) DO NOTHING
       RETURNING *`,
      [email, name || email.split('@')[0], passwordHash],
    );
    if (!rows[0]) return res.status(409).json({ error: 'email_taken' });
    await issueSession(res, req, rows[0].id);
    res.json({ user: publicUser(rows[0]) });
  } catch (error) {
    console.error('register failed', error);
    res.status(500).json({ error: 'server_error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = str(req.body?.email, 254).trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!rateLimit(`login:ip:${req.ip}`, 20, 15 * 60_000) || !rateLimit(`login:em:${email}`, 8, 15 * 60_000)) {
    return res.status(429).json({ error: 'rate_limited' });
  }
  if (!email || !password || password.length > 128) return res.status(400).json({ error: 'invalid_credentials' });
  try {
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !user.password_hash || !ok) return res.status(401).json({ error: 'invalid_credentials' });
    if (user.banned) return res.status(403).json({ error: 'banned' });
    await pool.query('UPDATE users SET last_login = now() WHERE id = $1', [user.id]);
    await issueSession(res, req, user.id);
    res.json({ user: publicUser(user) });
  } catch (error) {
    console.error('login failed', error);
    res.status(500).json({ error: 'server_error' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  const token = parseCookies(req.headers.cookie).at;
  if (token) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [sha(token)]);
  res.setHeader('Set-Cookie', cookie('at', '', { maxAge: 0 }));
  res.json({ ok: true });
});

app.get('/api/save', requireUser, async (req, res) => {
  const { rows } = await pool.query('SELECT data, updated_at FROM saves WHERE user_id = $1', [req.user.id]);
  res.json({ save: rows[0]?.data ?? null, updatedAt: rows[0]?.updated_at ?? null });
});

app.put('/api/save', requireUser, async (req, res) => {
  if (req.user.banned) return res.status(403).json({ error: 'banned' });
  const data = req.body?.save;
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'invalid_save' });
  const size = Buffer.byteLength(JSON.stringify(data));
  if (size > MAX_SAVE_BYTES) return res.status(413).json({ error: 'save_too_large' });
  const d = deriveSave(data);
  if (!d) return res.status(400).json({ error: 'invalid_save' });
  await pool.query(
    `INSERT INTO saves(user_id, data, ign, class_type, league, rp, peak_wpm, accuracy,
                       avatar_id, frame_id, banner_id, title_id, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now())
     ON CONFLICT (user_id) DO UPDATE SET
       data = EXCLUDED.data, ign = EXCLUDED.ign, class_type = EXCLUDED.class_type,
       league = EXCLUDED.league, rp = EXCLUDED.rp, peak_wpm = EXCLUDED.peak_wpm,
       accuracy = EXCLUDED.accuracy, avatar_id = EXCLUDED.avatar_id, frame_id = EXCLUDED.frame_id,
       banner_id = EXCLUDED.banner_id, title_id = EXCLUDED.title_id, updated_at = now()`,
    [req.user.id, data, d.ign, d.class_type, d.league, d.rp, d.peak_wpm, d.accuracy,
      d.avatar_id, d.frame_id, d.banner_id, d.title_id],
  );
  res.json({ ok: true, updatedAt: new Date().toISOString() });
});

app.get('/api/leaderboard', async (req, res) => {
  const league = req.query.league === 'EN' ? 'EN' : 'TH';
  const metric = req.query.metric === 'wpm' ? 'peak_wpm' : 'rp';
  const { rows } = await pool.query(
    `SELECT u.id, s.ign, s.class_type, s.rp, s.peak_wpm, s.accuracy, s.avatar_id, s.frame_id, s.title_id
     FROM saves s JOIN users u ON u.id = s.user_id
     WHERE u.banned = false AND s.league = $1
     ORDER BY s.${metric} DESC, s.rp DESC, s.updated_at ASC
     LIMIT 100`,
    [league],
  );
  const entries = rows.map((row, index) => ({
    id: row.id,
    ign: row.ign,
    classType: row.class_type,
    rp: row.rp,
    peakWpm: row.peak_wpm,
    accuracy: Math.round(row.accuracy * 10) / 10,
    avatarId: row.avatar_id,
    frameId: row.frame_id,
    titleId: row.title_id,
    guild: '',
    isPlayer: req.user ? row.id === req.user.id : false,
    position: index + 1,
    rankPosition: index + 1,
  }));
  res.json({ entries, count: entries.length });
});

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  const [{ rows: totals }, { rows: recent }, { rows: announcement }] = await Promise.all([
    pool.query(`SELECT
      (SELECT count(*)::int FROM users) AS users,
      (SELECT count(*)::int FROM users WHERE banned) AS banned,
      (SELECT count(*)::int FROM saves) AS saves,
      (SELECT count(*)::int FROM sessions WHERE expires_at > now()) AS sessions,
      (SELECT count(*)::int FROM admin_audit) AS audits`),
    pool.query(`SELECT id, email, name, role, banned, created_at, last_login FROM users ORDER BY created_at DESC LIMIT 12`),
    pool.query(`SELECT value FROM settings WHERE key = 'announcement'`),
  ]);
  res.json({
    totals: totals[0],
    recent: recent.map(publicUser),
    announcement: announcement[0]?.value?.text ?? '',
  });
});

app.get('/api/admin/users', requireAdmin, async (req, res) => {
  const q = str(req.query.q, 80).trim();
  const { rows } = await pool.query(
    `SELECT u.*, s.ign AS save_ign, s.rp, s.peak_wpm, s.league, s.updated_at AS save_updated
     FROM users u LEFT JOIN saves s ON s.user_id = u.id
     WHERE ($1 = '' OR u.email ILIKE '%' || $1 || '%' OR u.name ILIKE '%' || $1 || '%' OR s.ign ILIKE '%' || $1 || '%')
     ORDER BY u.created_at DESC LIMIT 200`,
    [q],
  );
  res.json({
    users: rows.map((row) => ({
      ...publicUser(row),
      ign: row.save_ign ?? '',
      rp: row.rp ?? 0,
      peakWpm: row.peak_wpm ?? 0,
      league: row.league ?? 'TH',
      saveUpdated: row.save_updated,
    })),
  });
});

app.patch('/api/admin/users/:id', requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { rows: found } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  const target = found[0];
  if (!target) return res.status(404).json({ error: 'not_found' });
  if (target.email === OWNER_EMAIL) {
    if (req.body?.role && req.body.role !== 'admin') {
      return res.status(400).json({ error: 'owner_must_stay_admin' });
    }
    if (req.body?.banned === true) return res.status(400).json({ error: 'owner_cannot_be_banned' });
  }

  const updates = [];
  const values = [];
  if (req.body?.role === 'admin' || req.body?.role === 'player') {
    updates.push(`role = $${values.length + 1}`);
    values.push(req.body.role);
  }
  if (typeof req.body?.banned === 'boolean') {
    updates.push(`banned = $${values.length + 1}`);
    values.push(req.body.banned);
  }
  if (updates.length) {
    values.push(id);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${values.length}`, values);
  }

  const { rows: saveRows } = await pool.query('SELECT data FROM saves WHERE user_id = $1', [id]);
  if (saveRows[0]) {
    const save = saveRows[0].data;
    let changed = false;
    if (Number.isFinite(Number(req.body?.spiritStones))) {
      save.currencies = save.currencies || {};
      save.currencies.spiritStones = int(req.body.spiritStones, 0, 9_999_999);
      changed = true;
    }
    if (Number.isFinite(Number(req.body?.imperialJade))) {
      save.currencies = save.currencies || {};
      save.currencies.imperialJade = int(req.body.imperialJade, 0, 9_999_999);
      changed = true;
    }
    if (Array.isArray(req.body?.addItems)) {
      const owned = new Set(Array.isArray(save.owned) ? save.owned : []);
      for (const item of req.body.addItems.slice(0, 60)) {
        if (typeof item === 'string' && item.length <= 40) owned.add(item);
      }
      save.owned = [...owned];
      changed = true;
    }
    if (changed) {
      const d = deriveSave(save);
      await pool.query(
        `UPDATE saves SET data = $2, ign = $3, rp = $4, peak_wpm = $5, accuracy = $6, updated_at = now()
         WHERE user_id = $1`,
        [id, save, d.ign, d.rp, d.peak_wpm, d.accuracy],
      );
    }
  }
  if (req.body?.banned === true) {
    await pool.query('DELETE FROM sessions WHERE user_id = $1', [id]);
  }
  await audit(req, 'user.update', id, {
    role: req.body?.role,
    banned: req.body?.banned,
    spiritStones: req.body?.spiritStones,
    imperialJade: req.body?.imperialJade,
    addItems: req.body?.addItems,
  });
  const { rows: after } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  res.json({ user: publicUser(after[0]) });
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not_found' });
  if (rows[0].email === OWNER_EMAIL) return res.status(400).json({ error: 'cannot_delete_owner' });
  await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
  await audit(req, 'user.delete', req.params.id, { email: rows[0].email });
  res.json({ ok: true });
});

app.get('/api/admin/audit', requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, actor_email, action, target, detail, created_at
     FROM admin_audit ORDER BY created_at DESC LIMIT 60`,
  );
  res.json({ entries: rows });
});

app.put('/api/admin/announcement', requireAdmin, async (req, res) => {
  const text = str(req.body?.text, 240);
  await pool.query(
    `INSERT INTO settings(key, value) VALUES ('announcement', $1)
     ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = now()`,
    [JSON.stringify({ text })],
  );
  await audit(req, 'announcement.update', '', { text });
  res.json({ ok: true, announcement: text });
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

const dist = path.join(ROOT, 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) =>
    res.type('text').send('AetherType API is running. Start the Vite dev server for the app.'),
  );
}

app.use((error, _req, res, _next) => {
  console.error('request failed', error);
  res.status(500).json({ error: 'server_error' });
});

// One migration per process; the Vercel function awaits it before serving a request.
export const ready = migrate();
export default app;

if (!ON_VERCEL) {
  ready
    .then(() => {
      app.listen(PORT, () => {
        console.log(`AetherType API on http://127.0.0.1:${PORT} (google ${GOOGLE_ID ? 'on' : 'off'})`);
      });
    })
    .catch((error) => {
      console.error('database migration failed', error);
      process.exit(1);
    });
}
