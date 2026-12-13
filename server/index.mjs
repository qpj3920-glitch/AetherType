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
// Hosted Postgres (Supabase pooler etc.) requires TLS; local dev databases do not.
const DB_IS_LOCAL = /@(127\.0\.0\.1|localhost)(:|\/|$)/.test(DB_URL);
const pool = new pg.Pool({
  connectionString: DB_IS_LOCAL ? DB_URL : DB_URL.replace(/[?&]sslmode=[^&]*/g, ''),
  ssl: DB_IS_LOCAL ? undefined : { rejectUnauthorized: false },
  max: ON_VERCEL ? 3 : 10,
});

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
CREATE TABLE IF NOT EXISTS redeem_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  stones bigint NOT NULL DEFAULT 0,
  jade bigint NOT NULL DEFAULT 0,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  max_uses integer NOT NULL DEFAULT 1,
  uses integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS redeem_claims (
  code_id uuid NOT NULL REFERENCES redeem_codes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (code_id, user_id)
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE saves ADD COLUMN IF NOT EXISTS admin_edit_at timestamptz;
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

const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,31}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function normaliseCode(value) {
  return String(value ?? '').trim().toUpperCase().replace(/\s+/g, '');
}

function randomCode() {
  let tail = '';
  for (let i = 0; i < 6; i += 1) tail += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return `AETHER-${tail}`;
}

app.post('/api/redeem', requireUser, async (req, res) => {
  if (req.user.banned) return res.status(403).json({ error: 'banned' });
  const code = normaliseCode(req.body?.code);
  if (!CODE_RE.test(code)) return res.status(400).json({ error: 'invalid_code' });
  const client = await pool.connect();
  let granted = null;
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT id, code, stones, jade, items, max_uses, uses, active
       FROM redeem_codes WHERE code = $1 FOR UPDATE`,
      [code],
    );
    const record = rows[0];
    if (!record || !record.active) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'code_not_found' });
    }
    if (record.uses >= record.max_uses) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'code_exhausted' });
    }
    const claim = await client.query(
      `INSERT INTO redeem_claims(code_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [record.id, req.user.id],
    );
    if (claim.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'already_redeemed' });
    }
    const current = await client.query('SELECT data FROM saves WHERE user_id = $1 FOR UPDATE', [req.user.id]);
    if (!current.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'no_save' });
    }
    const data = current.rows[0].data;
    const items = itemList(record.items, 50);
    applySaveOps(data, {
      giftStones: Number(record.stones) || 0,
      giftJade: Number(record.jade) || 0,
      addItems: items,
    });
    if (Buffer.byteLength(JSON.stringify(data)) > MAX_SAVE_BYTES) {
      await client.query('ROLLBACK');
      return res.status(413).json({ error: 'save_too_large' });
    }
    const d = deriveSave(data);
    await client.query(SAVE_UPDATE_SQL, [
      req.user.id, data, d.ign, d.class_type, d.league, d.rp, d.peak_wpm, d.accuracy,
      d.avatar_id, d.frame_id, d.banner_id, d.title_id,
    ]);
    await client.query('UPDATE redeem_codes SET uses = uses + 1 WHERE id = $1', [record.id]);
    await client.query('COMMIT');
    granted = { stones: Number(record.stones) || 0, jade: Number(record.jade) || 0, items };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
  await audit(req, 'redeem.claim', code, granted);
  res.json({ ok: true, ...granted });
});

function redeemRow(row) {
  return {
    id: row.id,
    code: row.code,
    stones: Number(row.stones) || 0,
    jade: Number(row.jade) || 0,
    items: Array.isArray(row.items) ? row.items : [],
    maxUses: row.max_uses,
    uses: row.uses,
    active: row.active,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

app.get('/api/admin/codes', requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM redeem_codes ORDER BY created_at DESC LIMIT 200`,
  );
  res.json({ codes: rows.map(redeemRow) });
});

app.post('/api/admin/codes', requireAdmin, async (req, res) => {
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const code = normaliseCode(b.code) || randomCode();
  if (!CODE_RE.test(code)) return res.status(400).json({ error: 'invalid_code' });
  const stones = int(b.stones, 0, MAX_CURRENCY, 0);
  const jade = int(b.jade, 0, MAX_CURRENCY, 0);
  const items = itemList(b.items, 50);
  const maxUses = int(b.maxUses, 1, 100_000, 1);
  if (!stones && !jade && items.length === 0) return res.status(400).json({ error: 'nothing_to_give' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO redeem_codes(code, stones, jade, items, max_uses, created_by)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [code, stones, jade, JSON.stringify(items), maxUses, req.user.email],
    );
    await audit(req, 'code.create', code, { stones, jade, items, maxUses });
    res.status(201).json({ code: redeemRow(rows[0]) });
  } catch (error) {
    if (error?.code === '23505') return res.status(409).json({ error: 'code_taken' });
    throw error;
  }
});

app.delete('/api/admin/codes/:id', requireAdmin, async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'not_found' });
  const { rows } = await pool.query('DELETE FROM redeem_codes WHERE id = $1 RETURNING code', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not_found' });
  await audit(req, 'code.delete', rows[0].code, {});
  res.json({ ok: true });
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

app.get('/api/save/meta', requireUser, async (req, res) => {
  const { rows } = await pool.query('SELECT updated_at FROM saves WHERE user_id = $1', [req.user.id]);
  res.json({ updatedAt: rows[0]?.updated_at ?? null });
});

app.put('/api/save', requireUser, async (req, res) => {
  if (req.user.banned) return res.status(403).json({ error: 'banned' });
  const data = req.body?.save;
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'invalid_save' });
  const size = Buffer.byteLength(JSON.stringify(data));
  if (size > MAX_SAVE_BYTES) return res.status(413).json({ error: 'save_too_large' });
  const d = deriveSave(data);
  if (!d) return res.status(400).json({ error: 'invalid_save' });

  // An admin edited this save after the client last synced: do not overwrite it, hand it back instead.
  const base = typeof req.body?.baseUpdatedAt === 'string' ? Date.parse(req.body.baseUpdatedAt) : NaN;
  const { rows: current } = await pool.query(
    'SELECT data, updated_at, admin_edit_at FROM saves WHERE user_id = $1',
    [req.user.id],
  );
  const adminEditAt = current[0]?.admin_edit_at ? new Date(current[0].admin_edit_at).getTime() : 0;
  if (adminEditAt && !(base >= adminEditAt)) {
    return res.status(409).json({ error: 'save_changed', save: current[0].data, updatedAt: current[0].updated_at });
  }

  const { rows } = await pool.query(
    `INSERT INTO saves(user_id, data, ign, class_type, league, rp, peak_wpm, accuracy,
                       avatar_id, frame_id, banner_id, title_id, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now())
     ON CONFLICT (user_id) DO UPDATE SET
       data = EXCLUDED.data, ign = EXCLUDED.ign, class_type = EXCLUDED.class_type,
       league = EXCLUDED.league, rp = EXCLUDED.rp, peak_wpm = EXCLUDED.peak_wpm,
       accuracy = EXCLUDED.accuracy, avatar_id = EXCLUDED.avatar_id, frame_id = EXCLUDED.frame_id,
       banner_id = EXCLUDED.banner_id, title_id = EXCLUDED.title_id, updated_at = now()
     RETURNING updated_at`,
    [req.user.id, data, d.ign, d.class_type, d.league, d.rp, d.peak_wpm, d.accuracy,
      d.avatar_id, d.frame_id, d.banner_id, d.title_id],
  );
  res.json({ ok: true, updatedAt: rows[0].updated_at });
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

const MAX_CURRENCY = 9_999_999;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EQUIP_KEYS = ['avatarId', 'frameId', 'bannerId', 'titleId', 'vfxSkinId', 'sfxSkinId'];
const SAVE_OP_KEYS = [
  'spiritStones', 'imperialJade', 'setStones', 'setJade', 'giftStones', 'giftJade',
  'ign', 'exp', 'rp', 'addItems', 'removeItems', 'equipped',
];

function itemList(value, limit = 300) {
  if (!Array.isArray(value)) return [];
  return value.filter((v) => typeof v === 'string' && v.length > 0 && v.length <= 40).slice(0, limit);
}

function applySaveOps(save, b) {
  const clamp = (n) => int(n, 0, MAX_CURRENCY, 0);
  const cur = save.currencies && typeof save.currencies === 'object' ? save.currencies : {};
  save.currencies = cur;
  cur.spiritStones = clamp(cur.spiritStones);
  cur.imperialJade = clamp(cur.imperialJade);
  const setStones = b.setStones ?? b.spiritStones;
  const setJade = b.setJade ?? b.imperialJade;
  if (setStones !== undefined) cur.spiritStones = clamp(setStones);
  if (setJade !== undefined) cur.imperialJade = clamp(setJade);
  if (b.giftStones !== undefined) {
    cur.spiritStones = clamp(cur.spiritStones + int(b.giftStones, -MAX_CURRENCY, MAX_CURRENCY, 0));
  }
  if (b.giftJade !== undefined) {
    cur.imperialJade = clamp(cur.imperialJade + int(b.giftJade, -MAX_CURRENCY, MAX_CURRENCY, 0));
  }
  if (typeof b.ign === 'string' && b.ign.trim()) save.ign = str(b.ign.trim(), 24);
  if (b.exp !== undefined) save.exp = int(b.exp, 0, 99_999_999, 0);
  if (b.rp && typeof b.rp === 'object') {
    save.stats = save.stats && typeof save.stats === 'object' ? save.stats : {};
    for (const league of ['TH', 'EN']) {
      if (b.rp[league] === undefined) continue;
      const entry = save.stats[league] && typeof save.stats[league] === 'object' ? save.stats[league] : {};
      const rp = int(b.rp[league], 0, 99_999, 0);
      entry.rp = rp;
      entry.peakRp = Math.max(int(entry.peakRp, 0, 99_999, 0), rp);
      save.stats[league] = entry;
    }
  }
  const owned = new Set(itemList(save.owned, 2000));
  for (const id of itemList(b.addItems)) owned.add(id);
  for (const id of itemList(b.removeItems)) owned.delete(id);
  save.owned = [...owned];
  if (b.equipped && typeof b.equipped === 'object') {
    save.equipped = save.equipped && typeof save.equipped === 'object' ? save.equipped : {};
    for (const key of EQUIP_KEYS) {
      if (typeof b.equipped[key] === 'string' && b.equipped[key].length <= 32) save.equipped[key] = b.equipped[key];
    }
  }
}

const SAVE_UPDATE_SQL = `UPDATE saves SET data = $2, ign = $3, class_type = $4, league = $5, rp = $6,
  peak_wpm = $7, accuracy = $8, avatar_id = $9, frame_id = $10, banner_id = $11, title_id = $12,
  updated_at = now(), admin_edit_at = now() WHERE user_id = $1 RETURNING updated_at`;

async function adminEditSave(userId, mutate) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT data FROM saves WHERE user_id = $1 FOR UPDATE', [userId]);
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return { error: 'no_save' };
    }
    const data = rows[0].data;
    mutate(data);
    if (Buffer.byteLength(JSON.stringify(data)) > MAX_SAVE_BYTES) {
      await client.query('ROLLBACK');
      return { error: 'save_too_large' };
    }
    const d = deriveSave(data);
    const { rows: out } = await client.query(SAVE_UPDATE_SQL, [
      userId, data, d.ign, d.class_type, d.league, d.rp, d.peak_wpm, d.accuracy,
      d.avatar_id, d.frame_id, d.banner_id, d.title_id,
    ]);
    await client.query('COMMIT');
    return { updatedAt: out[0].updated_at, save: data };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

app.get('/api/admin/users/:id', requireAdmin, async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'not_found' });
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not_found' });
  const { rows: saves } = await pool.query('SELECT data, updated_at FROM saves WHERE user_id = $1', [req.params.id]);
  res.json({
    user: { ...publicUser(rows[0]), hasPassword: Boolean(rows[0].password_hash), hasGoogle: Boolean(rows[0].google_sub) },
    save: saves[0]?.data ?? null,
    saveUpdated: saves[0]?.updated_at ?? null,
  });
});

app.post('/api/admin/users', requireAdmin, async (req, res) => {
  const email = str(req.body?.email, 254).trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const name = str(req.body?.name, 80).trim();
  const role = req.body?.role === 'admin' ? 'admin' : 'player';
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'invalid_email' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'weak_password' });
  const hash = await hashPassword(password);
  const { rows } = await pool.query(
    `INSERT INTO users(email, name, password_hash, role) VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING RETURNING *`,
    [email, name || email.split('@')[0], hash, role],
  );
  if (!rows[0]) return res.status(409).json({ error: 'email_taken' });
  await audit(req, 'user.create', rows[0].id, { email, role });
  res.json({ user: publicUser(rows[0]) });
});

app.patch('/api/admin/users/:id', requireAdmin, async (req, res) => {
  const id = req.params.id;
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  if (!UUID_RE.test(id)) return res.status(404).json({ error: 'not_found' });
  const { rows: found } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  const target = found[0];
  if (!target) return res.status(404).json({ error: 'not_found' });
  if (id === req.user.id && ((b.role && b.role !== 'admin') || b.banned === true)) {
    return res.status(400).json({ error: 'cannot_demote_self' });
  }
  if (target.email === OWNER_EMAIL) {
    if (b.role && b.role !== 'admin') return res.status(400).json({ error: 'owner_must_stay_admin' });
    if (b.banned === true) return res.status(400).json({ error: 'owner_cannot_be_banned' });
  }
  if (b.newPassword !== undefined && (typeof b.newPassword !== 'string' || b.newPassword.length < 8 || b.newPassword.length > 128)) {
    return res.status(400).json({ error: 'weak_password' });
  }

  let saveResult = null;
  if (SAVE_OP_KEYS.some((key) => b[key] !== undefined)) {
    saveResult = await adminEditSave(id, (save) => applySaveOps(save, b));
    if (saveResult.error) return res.status(409).json({ error: saveResult.error });
  }

  const updates = [];
  const values = [];
  if (b.role === 'admin' || b.role === 'player') {
    updates.push(`role = $${values.length + 1}`);
    values.push(b.role);
  }
  if (typeof b.banned === 'boolean') {
    updates.push(`banned = $${values.length + 1}`);
    values.push(b.banned);
  }
  if (typeof b.name === 'string' && b.name.trim()) {
    updates.push(`name = $${values.length + 1}`);
    values.push(str(b.name.trim(), 80));
  }
  if (typeof b.newPassword === 'string') {
    updates.push(`password_hash = $${values.length + 1}`);
    values.push(await hashPassword(b.newPassword));
  }
  if (updates.length) {
    values.push(id);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${values.length}`, values);
  }
  if (b.banned === true || b.forceLogout === true || typeof b.newPassword === 'string') {
    await pool.query('DELETE FROM sessions WHERE user_id = $1', [id]);
  }

  const detail = {};
  for (const key of [...SAVE_OP_KEYS, 'role', 'banned', 'name', 'forceLogout']) {
    if (b[key] !== undefined) detail[key] = b[key];
  }
  if (typeof b.newPassword === 'string') detail.passwordReset = true;
  await audit(req, 'user.update', id, detail);
  const { rows: after } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  res.json({ user: publicUser(after[0]), save: saveResult?.save ?? undefined });
});

app.put('/api/admin/users/:id/save', requireAdmin, async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'not_found' });
  const data = req.body?.save;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return res.status(400).json({ error: 'invalid_save' });
  if (Buffer.byteLength(JSON.stringify(data)) > MAX_SAVE_BYTES) return res.status(413).json({ error: 'save_too_large' });
  const { rows: users } = await pool.query('SELECT id FROM users WHERE id = $1', [req.params.id]);
  if (!users[0]) return res.status(404).json({ error: 'not_found' });
  const d = deriveSave(data);
  const { rows } = await pool.query(
    `INSERT INTO saves(user_id, data, ign, class_type, league, rp, peak_wpm, accuracy,
                       avatar_id, frame_id, banner_id, title_id, updated_at, admin_edit_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now(), now())
     ON CONFLICT (user_id) DO UPDATE SET
       data = EXCLUDED.data, ign = EXCLUDED.ign, class_type = EXCLUDED.class_type,
       league = EXCLUDED.league, rp = EXCLUDED.rp, peak_wpm = EXCLUDED.peak_wpm,
       accuracy = EXCLUDED.accuracy, avatar_id = EXCLUDED.avatar_id, frame_id = EXCLUDED.frame_id,
       banner_id = EXCLUDED.banner_id, title_id = EXCLUDED.title_id,
       updated_at = now(), admin_edit_at = now()
     RETURNING updated_at`,
    [req.params.id, data, d.ign, d.class_type, d.league, d.rp, d.peak_wpm, d.accuracy,
      d.avatar_id, d.frame_id, d.banner_id, d.title_id],
  );
  await audit(req, 'save.replace', req.params.id, { bytes: Buffer.byteLength(JSON.stringify(data)) });
  res.json({ ok: true, updatedAt: rows[0].updated_at });
});

app.delete('/api/admin/users/:id/save', requireAdmin, async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'not_found' });
  await pool.query('DELETE FROM saves WHERE user_id = $1', [req.params.id]);
  await audit(req, 'save.reset', req.params.id, {});
  res.json({ ok: true });
});

app.post('/api/admin/gift', requireAdmin, async (req, res) => {
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const stones = int(b.stones, -MAX_CURRENCY, MAX_CURRENCY, 0);
  const jade = int(b.jade, -MAX_CURRENCY, MAX_CURRENCY, 0);
  const items = itemList(b.items, 200);
  if (!stones && !jade && items.length === 0) return res.status(400).json({ error: 'nothing_to_give' });
  const everyone = b.target === 'all';
  if (!everyone && !UUID_RE.test(String(b.target))) return res.status(400).json({ error: 'invalid_target' });
  const { rowCount } = await pool.query(
    `UPDATE saves SET
       data = jsonb_set(
         jsonb_set(data, '{currencies}', COALESCE(data->'currencies', '{}'::jsonb) || jsonb_build_object(
           'spiritStones', LEAST($1::numeric, GREATEST(0, trunc(COALESCE((data#>>'{currencies,spiritStones}')::numeric, 0)) + $2::numeric)),
           'imperialJade', LEAST($1::numeric, GREATEST(0, trunc(COALESCE((data#>>'{currencies,imperialJade}')::numeric, 0)) + $3::numeric)))),
         '{owned}',
         (SELECT COALESCE(jsonb_agg(DISTINCT v), '[]'::jsonb)
            FROM jsonb_array_elements_text(COALESCE(data->'owned', '[]'::jsonb) || $4::jsonb) AS v)),
       updated_at = now(), admin_edit_at = now()
     WHERE $5::boolean OR user_id = NULLIF($6, '')::uuid`,
    [MAX_CURRENCY, stones, jade, JSON.stringify(items), everyone, everyone ? '' : String(b.target)],
  );
  await audit(req, everyone ? 'gift.all' : 'gift.user', everyone ? '*' : String(b.target), { stones, jade, items, recipients: rowCount });
  res.json({ ok: true, recipients: rowCount });
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
  if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'not_found' });
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'cannot_delete_self' });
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
     FROM admin_audit ORDER BY created_at DESC LIMIT 100`,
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
