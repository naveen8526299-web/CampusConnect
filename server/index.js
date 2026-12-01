import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { get as getBlob, put as putBlob } from '@vercel/blob';
import { Pool } from 'pg';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const AUTH_SECRET = process.env.AUTH_SECRET || 'campusverse-dev-secret-change-in-prod';
const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const BUNDLED_DB_PATH = path.join(SERVER_DIR, 'data', 'db.json');
const DB_PATH = process.env.CAMPUSVERSE_DB_PATH
  ? path.resolve(process.env.CAMPUSVERSE_DB_PATH)
  : process.env.VERCEL
  ? '/tmp/campusverse-db.json'
  : BUNDLED_DB_PATH;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Security hardening headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
const aiClient = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;

// ============================================================================
// Crypto Utilities (Exported for Automated Tests)
// ============================================================================
export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signSessionToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 86400_000 * 7 })).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

// Sliding-window rate limiter
const rateBuckets = new Map();
function checkRateLimit(key, maxHits = 30, windowMs = 60_000) {
  const now = Date.now();
  const hits = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= maxHits) return false;
  hits.push(now);
  rateBuckets.set(key, hits);
  return true;
}

// ============================================================================
// Durable File-Backed Store (Survives Server Restarts)
// ============================================================================
function createInitialStore() {
  return {
    authUsers: {
      '9876543210': {
        userId: 'usr-aarav',
        phone: '9876543210',
        passwordHash: hashPassword('Campus@123'),
        role: 'student',
        collegeId: 'col-horizon',
        fullName: 'Aarav Menon',
        handle: 'aarav.builds',
        department: 'AI & DS',
        degree: 'B.Tech',
        academicYear: '3rd Year',
        section: 'A',
        rollNumber: 'NITH24AI018',
        verificationStatus: 'approved',
      },
      '9876500001': {
        userId: 'usr-dean-vikram',
        phone: '9876500001',
        passwordHash: hashPassword('Admin@123'),
        role: 'college_admin',
        collegeId: 'col-horizon',
        fullName: 'Prof. Vikram Sethi',
        handle: 'admin.horizon',
        department: 'AI & DS',
        verificationStatus: 'approved',
      },
      '9876500002': {
        userId: 'usr-dr-meera',
        phone: '9876500002',
        passwordHash: hashPassword('Faculty@123'),
        role: 'faculty',
        collegeId: 'col-horizon',
        fullName: 'Dr. Meera Krishnan',
        handle: 'dr.meera.ai',
        department: 'AI & DS',
        verificationStatus: 'approved',
      },
      '9876500099': {
        userId: 'usr-super-admin',
        phone: '9876500099',
        passwordHash: hashPassword('Super@123'),
        role: 'super_admin',
        collegeId: 'col-horizon',
        fullName: 'Elena Roy',
        handle: 'superadmin.cv',
        department: 'Platform Trust & Governance',
        verificationStatus: 'approved',
      },
      '9876500101': {
        userId: 'usr-rathinam-admin',
        phone: '9876500101',
        passwordHash: hashPassword(process.env.RATHINAM_ADMIN_PASS || 'Rathinam@2026'),
        role: 'college_admin',
        collegeId: 'col-rathinam',
        fullName: 'Rathinam Campus Admin',
        handle: 'admin.rathinam',
        department: 'Administration',
        verificationStatus: 'approved',
      },
    },
    verifications: {},
    auditTrail: [],
    workspaceSnapshot: null,
  };
}

function ensureBootstrapAccounts(targetStore) {
  if (!targetStore.authUsers) targetStore.authUsers = {};
  if (!targetStore.authUsers['9876500101']) {
    targetStore.authUsers['9876500101'] = {
      userId: 'usr-rathinam-admin',
      phone: '9876500101',
      passwordHash: hashPassword(process.env.RATHINAM_ADMIN_PASS || 'Rathinam@2026'),
      role: 'college_admin',
      collegeId: 'col-rathinam',
      fullName: 'Rathinam Campus Admin',
      handle: 'admin.rathinam',
      department: 'Administration',
      verificationStatus: 'approved',
    };
  }
  return targetStore;
}

function loadStore() {
  for (const candidate of [DB_PATH, BUNDLED_DB_PATH]) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = JSON.parse(fs.readFileSync(candidate, 'utf8'));
        if (raw && raw.authUsers) {
          ensureBootstrapAccounts(raw);
          if (candidate !== DB_PATH) saveStore(raw);
          return raw;
        }
      }
    } catch {
      // Try next fallback candidate
    }
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(targetStore = store) {
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const tmp = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(targetStore, null, 2), 'utf8');
    fs.renameSync(tmp, DB_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err?.message || err);
  }
}

const BLOB_DB_KEY = 'campusverse/live-v2.json';
const CLOUD_KEY = 'campusverse:live-v2';
const CLOUD_SYNC_TTL_MS = 2500;
const isIsolatedTestDb = Boolean(process.env.CAMPUSVERSE_DB_PATH);

let lastCloudSyncAt = 0;
let blobSuspended = false;
let blobSuspendedReason = null;
let pgPool = null;
let pgInitPromise = null;

function findEnvValue(exactNames, suffixPatterns = []) {
  for (const name of exactNames) {
    const val = (process.env[name] || '').trim();
    if (val) return val;
  }
  if (suffixPatterns.length > 0) {
    for (const [k, rawVal] of Object.entries(process.env)) {
      if (suffixPatterns.some((re) => re.test(k))) {
        const val = String(rawVal || '').trim();
        if (val) return val;
      }
    }
  }
  return '';
}

function getPostgresUrl() {
  if (isIsolatedTestDb) return null;
  return (
    findEnvValue(
      ['DATABASE_URL', 'POSTGRES_URL', 'DATABASE_URL_POOLED', 'POSTGRES_PRISMA_URL', 'NEON_DATABASE_URL'],
      [/_DATABASE_URL(_POOLED)?$/, /_POSTGRES_URL(_NON_POOLING)?$/]
    ) || null
  );
}

function getUpstashConfig() {
  if (isIsolatedTestDb) return null;
  const url = findEnvValue(
    ['UPSTASH_REDIS_REST_URL', 'KV_REST_API_URL'],
    [/_UPSTASH_REDIS_REST_URL$/, /_KV_REST_API_URL$/]
  );
  const token = findEnvValue(
    ['UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_TOKEN'],
    [/_UPSTASH_REDIS_REST_TOKEN$/, /_KV_REST_API_TOKEN$/]
  );
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

function getSupabaseConfig() {
  if (isIsolatedTestDb) return null;
  const url = findEnvValue(['SUPABASE_URL', 'VITE_SUPABASE_URL'], [/_SUPABASE_URL$/]);
  const key = findEnvValue(['SUPABASE_SERVICE_ROLE_KEY'], [/_SUPABASE_SERVICE_ROLE_KEY$/]);
  return url && key ? { url: url.replace(/\/$/, ''), key } : null;
}

function hasActiveBlob() {
  if (isIsolatedTestDb) return false;
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN) && !blobSuspended;
}

function getStorageDriver() {
  if (getPostgresUrl()) return 'postgres';
  if (getUpstashConfig()) return 'upstash-redis';
  if (getSupabaseConfig()) return 'supabase-rest';
  if (hasActiveBlob()) return 'vercel-private-blob';
  if (blobSuspended) return 'blob-suspended-local-fallback';
  return 'local-json-file';
}

function isCloudPersistent() {
  return Boolean(getPostgresUrl() || getUpstashConfig() || getSupabaseConfig() || hasActiveBlob());
}

function hashOtpCode(phone, code) {
  return crypto.createHmac('sha256', AUTH_SECRET).update(`${phone}:${code}`).digest('hex');
}

async function ensurePgPool() {
  const connStr = getPostgresUrl();
  if (!connStr) return null;
  if (!pgPool) {
    const isLocalPg = connStr.includes('localhost') || connStr.includes('127.0.0.1');
    pgPool = new Pool({
      connectionString: connStr,
      max: 3,
      ssl: isLocalPg ? false : { rejectUnauthorized: false },
    });
  }
  if (!pgInitPromise) {
    pgInitPromise = pgPool.query(
      `CREATE TABLE IF NOT EXISTS campusverse_kv (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`
    );
  }
  await pgInitPromise;
  return pgPool;
}

async function upstashCommand(args) {
  const cfg = getUpstashConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
  return res.json();
}

function mergeArraysById(existing = [], incoming = []) {
  const map = new Map();
  for (const item of Array.isArray(existing) ? existing : []) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of Array.isArray(incoming) ? incoming : []) {
    if (item && item.id) {
      const prev = map.get(item.id);
      if (prev && Array.isArray(prev.reactions) && Array.isArray(item.reactions)) {
        const reactions = Array.from(new Set([...prev.reactions, ...item.reactions]));
        map.set(item.id, { ...prev, ...item, reactions });
      } else {
        map.set(item.id, prev ? { ...prev, ...item } : item);
      }
    }
  }
  return Array.from(map.values());
}

function mergePostsById(existing = [], incoming = [], deletedIds = []) {
  const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds : []);
  const map = new Map();
  for (const p of Array.isArray(existing) ? existing : []) {
    if (p && p.id && !deletedSet.has(p.id)) map.set(p.id, p);
  }
  for (const p of Array.isArray(incoming) ? incoming : []) {
    if (!p || !p.id || deletedSet.has(p.id)) continue;
    const prev = map.get(p.id);
    if (prev) {
      map.set(p.id, {
        ...prev,
        ...p,
        likes: Math.max(Number(prev.likes || 0), Number(p.likes || 0)),
        comments: mergeArraysById(prev.comments, p.comments),
      });
    } else {
      map.set(p.id, p);
    }
  }
  return Array.from(map.values());
}

function stripHeavyVerificationDocs(verificationsList = []) {
  if (!Array.isArray(verificationsList)) return [];
  return verificationsList.map((v) => {
    if (!v) return v;
    const { selfieDataUrl: _s, idFrontDataUrl: _f, idBackDataUrl: _b, ...meta } = v;
    return meta;
  });
}

function applyRemoteStore(targetStore, remote) {
  if (!remote || !remote.authUsers) return false;
  targetStore.authUsers = remote.authUsers;
  targetStore.verifications = remote.verifications || {};
  targetStore.auditTrail = Array.isArray(remote.auditTrail) ? remote.auditTrail : [];
  targetStore.pendingOtps = remote.pendingOtps || {};
  targetStore.workspaceSnapshot = remote.workspaceSnapshot || null;
  targetStore.deletedPostIds = Array.isArray(remote.deletedPostIds) ? remote.deletedPostIds : [];
  targetStore.version = Number(remote.version || Date.now());
  ensureBootstrapAccounts(targetStore);
  return true;
}

async function syncStoreFromCloud(force = false) {
  if (!isCloudPersistent()) return;
  if (!force && Date.now() - lastCloudSyncAt < CLOUD_SYNC_TTL_MS) return;

  try {
    // 1. Postgres (Neon / Prisma Postgres / Supabase Postgres)
    if (getPostgresUrl()) {
      const pool = await ensurePgPool();
      const { rows } = await pool.query('SELECT value FROM campusverse_kv WHERE key = $1 LIMIT 1', [CLOUD_KEY]);
      if (rows?.[0]?.value) {
        if (applyRemoteStore(store, rows[0].value)) saveStore(store);
      } else {
        await persistStore(store);
      }
      lastCloudSyncAt = Date.now();
      return;
    }

    // 2. Upstash Redis REST
    if (getUpstashConfig()) {
      const data = await upstashCommand(['GET', CLOUD_KEY]);
      if (data?.result) {
        const remote = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
        if (applyRemoteStore(store, remote)) saveStore(store);
      } else {
        await persistStore(store);
      }
      lastCloudSyncAt = Date.now();
      return;
    }

    // 3. Supabase REST Table (campusverse_kv)
    if (getSupabaseConfig()) {
      const cfg = getSupabaseConfig();
      const res = await fetch(
        `${cfg.url}/rest/v1/campusverse_kv?key=eq.${encodeURIComponent(CLOUD_KEY)}&select=value&limit=1`,
        {
          headers: {
            apikey: cfg.key,
            Authorization: `Bearer ${cfg.key}`,
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (rows?.[0]?.value) {
          if (applyRemoteStore(store, rows[0].value)) saveStore(store);
        } else {
          await persistStore(store);
        }
        lastCloudSyncAt = Date.now();
        return;
      }
      throw new Error(`Supabase REST HTTP ${res.status}`);
    }

    // 4. Vercel Private Blob (with automatic suspended-store circuit breaker)
    if (hasActiveBlob()) {
      const result = await getBlob(BLOB_DB_KEY, { access: 'private', useCache: false });
      if (result && result.statusCode === 200 && result.stream) {
        const remote = await new Response(result.stream).json();
        if (applyRemoteStore(store, remote)) saveStore(store);
        lastCloudSyncAt = Date.now();
        return;
      }
      await persistStore(store);
    }
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (/suspended|403|quota|limit/i.test(msg)) {
      blobSuspended = true;
      blobSuspendedReason = msg;
    }
    console.error('Cloud sync read fallback:', msg);
  }
}

async function persistStore(targetStore = store) {
  targetStore.version = Math.max(Number(targetStore.version || 0) + 1, Date.now());
  saveStore(targetStore);

  try {
    if (getPostgresUrl()) {
      const pool = await ensurePgPool();
      const safeJson = JSON.stringify(targetStore).replace(/\\u0000/g, '');
      await pool.query(
        `INSERT INTO campusverse_kv (key, value, updated_at)
         VALUES ($1, $2::jsonb, now())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
        [CLOUD_KEY, safeJson]
      );
      lastCloudSyncAt = Date.now();
      return;
    }

    if (getUpstashConfig()) {
      await upstashCommand(['SET', CLOUD_KEY, JSON.stringify(targetStore)]);
      lastCloudSyncAt = Date.now();
      return;
    }

    if (getSupabaseConfig()) {
      const cfg = getSupabaseConfig();
      const res = await fetch(`${cfg.url}/rest/v1/campusverse_kv?on_conflict=key`, {
        method: 'POST',
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({ key: CLOUD_KEY, value: targetStore, updated_at: new Date().toISOString() }),
      });
      if (!res.ok) throw new Error(`Supabase REST upsert HTTP ${res.status}`);
      lastCloudSyncAt = Date.now();
      return;
    }

    if (hasActiveBlob()) {
      await putBlob(BLOB_DB_KEY, JSON.stringify(targetStore), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });
      lastCloudSyncAt = Date.now();
    }
  } catch (err) {
    const msg = String(err?.message || err || '');
    if (/suspended|403|quota|limit/i.test(msg)) {
      blobSuspended = true;
      blobSuspendedReason = msg;
    }
    console.error('Cloud persist fallback:', msg);
  }
}

const store = loadStore();
if (!store.pendingOtps) store.pendingOtps = {};
if (!store.deletedPostIds) store.deletedPostIds = [];
if (!store.version) store.version = Date.now();
const otpStore = new Map();

function sanitizePublicAccount(acc) {
  return {
    userId: acc.userId,
    fullName: acc.fullName,
    handle: acc.handle,
    role: acc.role,
    collegeId: acc.collegeId,
    department: acc.department,
    degree: acc.degree,
    academicYear: acc.academicYear,
    section: acc.section,
    rollNumber: acc.rollNumber,
    verificationStatus: acc.verificationStatus,
  };
}

function recordAudit(collegeId, actorName, actorRole, action, targetResource) {
  const entry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    collegeId: collegeId || 'col-rathinam',
    actorName: actorName || 'System',
    actorRole: actorRole || 'system',
    action,
    targetResource,
    timestamp: new Date().toISOString(),
  };
  store.auditTrail.unshift(entry);
  if (store.auditTrail.length > 200) store.auditTrail.pop();
  saveStore(store);
  return entry;
}

// ============================================================================
// Authentication & Verified Student Registration Endpoints
// ============================================================================
function verifyOtpChallenge(phone, submittedOtp, otpToken) {
  const code = String(submittedOtp || '').trim();
  if (!code) return false;
  const storedOtp = otpStore.get(phone) || store.pendingOtps?.[phone];
  if (storedOtp && storedOtp.expiresAt >= Date.now() && storedOtp.code === code) {
    return true;
  }
  if (otpToken) {
    const parsed = verifySessionToken(otpToken);
    if (
      parsed &&
      parsed.purpose === 'otp' &&
      parsed.phone === phone &&
      parsed.codeHash === hashOtpCode(phone, code)
    ) {
      return true;
    }
  }
  return false;
}

app.post('/api/auth/request-otp', async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  if (phone.length < 10) {
    return res.status(400).json({ error: 'Enter a valid 10-digit mobile number.' });
  }
  if (!checkRateLimit(`otp:${phone}`, 10, 60_000)) {
    return res.status(429).json({ error: 'Too many OTP requests. Please wait a minute.' });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const otpPayload = { code, expiresAt: Date.now() + 10 * 60_000 };
  otpStore.set(phone, otpPayload);
  if (!store.pendingOtps) store.pendingOtps = {};
  store.pendingOtps[phone] = otpPayload;
  const otpToken = signSessionToken({
    purpose: 'otp',
    phone,
    codeHash: hashOtpCode(phone, code),
  });
  await persistStore(store);
  recordAudit('platform', `••••${phone.slice(-4)}`, 'guest', 'OTP_REQUESTED', 'Mobile OTP verification');
  return res.json({
    sent: true,
    expiresInSeconds: 600,
    demoOtp: code,
    otpToken,
    message: 'OTP generated. Enter the 6-digit verification code.',
  });
});

app.post('/api/auth/register', async (req, res) => {
  await syncStoreFromCloud(true);
  const {
    phone: rawPhone,
    otp,
    otpToken,
    password,
    fullName,
    handle,
    collegeId,
    department,
    degree,
    academicYear,
    section,
    rollNumber,
    selfieDataUrl,
    idFrontDataUrl,
    idBackDataUrl,
  } = req.body || {};

  const phone = normalizePhone(rawPhone);
  if (phone.length < 10) return res.status(400).json({ error: 'Valid 10-digit mobile number is required.' });
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (!fullName || !collegeId || !department) {
    return res.status(400).json({ error: 'Full name, college, and department are required.' });
  }
  if (!selfieDataUrl || !idFrontDataUrl || !idBackDataUrl) {
    return res.status(400).json({ error: 'Selfie, ID front, and ID back uploads are required for verification.' });
  }

  if (!verifyOtpChallenge(phone, otp, otpToken)) {
    return res.status(401).json({ error: 'Invalid or expired OTP code. Request a fresh OTP.' });
  }

  if (store.authUsers[phone]) {
    return res.status(409).json({ error: 'An account with this mobile number already exists. Please sign in.' });
  }

  const userId = `usr-${Date.now()}`;
  const cleanName = String(fullName).trim();
  const cleanHandle = (handle || cleanName.split(' ')[0]).replace(/^@/, '').toLowerCase() + Math.floor(Math.random() * 90 + 10);

  const account = {
    userId,
    phone,
    passwordHash: hashPassword(String(password)),
    role: 'student',
    collegeId,
    fullName: cleanName,
    handle: cleanHandle,
    department: String(department).trim(),
    degree: String(degree || 'B.Tech').trim(),
    academicYear: String(academicYear || '1st Year').trim(),
    section: String(section || 'A').trim(),
    rollNumber: String(rollNumber || 'PENDING').trim(),
    verificationStatus: 'pending_verification',
  };

  store.authUsers[phone] = account;
  otpStore.delete(phone);
  if (store.pendingOtps) delete store.pendingOtps[phone];

  // Store identity docs strictly inside private verification vault
  const verEntry = {
    id: `ver-${Date.now()}`,
    userId,
    collegeId,
    fullName: account.fullName,
    maskedPhone: `••••••${phone.slice(-4)}`,
    department: account.department,
    degree: account.degree,
    academicYear: account.academicYear,
    section: account.section,
    rollNumber: account.rollNumber,
    selfieDataUrl,
    idFrontDataUrl,
    idBackDataUrl,
    status: 'pending_verification',
    submittedAt: new Date().toISOString(),
  };
  store.verifications[userId] = verEntry;

  // Keep shared workspace snapshot immediately in sync for all phones visiting the site
  if (!store.workspaceSnapshot || typeof store.workspaceSnapshot !== 'object') {
    store.workspaceSnapshot = {};
  }
  const publicUserCard = {
    id: userId,
    collegeId,
    role: 'student',
    verificationStatus: 'pending_verification',
    fullName: account.fullName,
    handle: account.handle,
    avatarUrl: selfieDataUrl,
    coverGradient: 'from-fuchsia-600 via-violet-600 to-cyan-500',
    department: account.department,
    degree: account.degree,
    academicYear: account.academicYear,
    section: account.section,
    rollNumber: account.rollNumber,
    bio: `${account.degree} ${account.department} student • Pending college verification.`,
    skills: ['Collaboration', account.department],
    interests: ['Campus Community', 'Hackathons'],
    internshipInterests: ['Software Engineering'],
    certifications: [],
    hackathonCount: 0,
    projects: [],
    openToHackathons: true,
    verified: false,
    followersCount: 1,
    followingCount: 1,
    isOnline: true,
    xp: 120,
    coins: 40,
    level: 1,
    privacy: {
      showEmail: false,
      showPhone: false,
      showLocation: true,
      allowCrossCollegeConnect: true,
      showProjectsPublicly: true,
    },
  };
  const existingUsers = Array.isArray(store.workspaceSnapshot.users) ? store.workspaceSnapshot.users : [];
  const existingVerifs = Array.isArray(store.workspaceSnapshot.verifications)
    ? store.workspaceSnapshot.verifications
    : [];
  store.workspaceSnapshot = {
    ...store.workspaceSnapshot,
    users: mergeArraysById(existingUsers, [publicUserCard]),
    verifications: mergeArraysById(existingVerifs, stripHeavyVerificationDocs([verEntry])),
  };

  recordAudit(collegeId, account.fullName, 'student', 'SUBMITTED_ID_VERIFICATION', `${account.department} • ${account.rollNumber}`);
  await persistStore(store);

  const token = signSessionToken({
    ...sanitizePublicAccount(account),
    phone: account.phone,
  });
  return res.status(201).json({
    token,
    user: sanitizePublicAccount(account),
    storage: getStorageDriver(),
    cloudPersistent: isCloudPersistent(),
  });
});

app.post('/api/auth/login', async (req, res) => {
  await syncStoreFromCloud(true);
  const phone = normalizePhone(req.body?.phone);
  const password = String(req.body?.password || '');
  const otp = String(req.body?.otp || '').trim();
  const otpToken = req.body?.otpToken;

  if (!checkRateLimit(`login:${phone}`, 25, 60_000)) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
  }

  const account = store.authUsers[phone];
  if (!account) {
    recordAudit('platform', phone ? `••••${phone.slice(-4)}` : 'unknown', 'guest', 'LOGIN_FAILED', 'Account not found');
    await persistStore(store);
    return res.status(401).json({
      error: isCloudPersistent()
        ? 'Invalid mobile number or password.'
        : 'Account not found on this server instance because Vercel cloud database storage is disconnected (Blob quota suspended). Connect Neon Postgres, Upstash Redis, or Supabase in Vercel Storage.',
    });
  }

  if (!verifyPassword(password, account.passwordHash)) {
    recordAudit('platform', phone ? `••••${phone.slice(-4)}` : 'unknown', 'guest', 'LOGIN_FAILED', 'Invalid password');
    await persistStore(store);
    return res.status(401).json({ error: 'Incorrect password for this mobile number.' });
  }

  if (otp && !verifyOtpChallenge(phone, otp, otpToken)) {
    return res.status(401).json({ error: 'Invalid or expired OTP verification code.' });
  }
  otpStore.delete(phone);
  if (store.pendingOtps) delete store.pendingOtps[phone];

  const token = signSessionToken({
    ...sanitizePublicAccount(account),
    phone: account.phone,
  });

  recordAudit(account.collegeId, account.fullName, account.role, 'AUTH_LOGIN_SUCCESS', 'Signed session issued');
  await persistStore(store);
  return res.json({
    token,
    user: sanitizePublicAccount(account),
    storage: getStorageDriver(),
    cloudPersistent: isCloudPersistent(),
  });
});

app.get('/api/auth/session', async (req, res) => {
  await syncStoreFromCloud(false);
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const session = verifySessionToken(token);
  if (!session) return res.status(401).json({ error: 'Invalid or expired session.' });
  const account = Object.values(store.authUsers).find((u) => u.userId === session.userId);
  if (!account) {
    if (!isCloudPersistent() && session.fullName && session.collegeId) {
      return res.json({ user: sanitizePublicAccount(session) });
    }
    return res.status(404).json({ error: 'User no longer exists.' });
  }
  return res.json({ user: sanitizePublicAccount(account) });
});

app.post('/api/auth/change-password', async (req, res) => {
  await syncStoreFromCloud(true);
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const session = verifySessionToken(token);
  if (!session) return res.status(401).json({ error: 'Valid signed session required.' });

  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  const account = Object.values(store.authUsers).find((u) => u.userId === session.userId);
  if (!account || !verifyPassword(currentPassword, account.passwordHash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  account.passwordHash = hashPassword(newPassword);
  recordAudit(account.collegeId, account.fullName, account.role, 'PASSWORD_CHANGED', 'Updated account credentials');
  await persistStore(store);
  return res.json({ ok: true });
});

app.post('/api/admin/verifications/:userId/review', async (req, res) => {
  await syncStoreFromCloud(true);
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  const actorRole = session.role;
  const actorCollegeId = session.collegeId;

  if (!['college_admin', 'hod', 'admin', 'principal', 'super_admin'].includes(actorRole)) {
    return res.status(403).json({ error: 'Only authorized college or platform admins can verify students.' });
  }

  const { userId } = req.params;
  const { status, reason } = req.body || {};
  if (!['under_review', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid verification status.' });
  }

  const vaultItem = store.verifications[userId];
  if (vaultItem && actorRole !== 'super_admin' && vaultItem.collegeId !== actorCollegeId) {
    return res.status(403).json({ error: 'Tenant isolation: cannot review students from another college.' });
  }

  if (vaultItem) {
    vaultItem.status = status;
    vaultItem.rejectionReason = status === 'rejected' ? reason || 'Please upload a clearer ID card.' : undefined;
  }
  for (const acc of Object.values(store.authUsers)) {
    if (acc.userId === userId) {
      acc.verificationStatus = status;
    }
  }
  if (store.workspaceSnapshot && typeof store.workspaceSnapshot === 'object') {
    if (Array.isArray(store.workspaceSnapshot.verifications)) {
      store.workspaceSnapshot.verifications = store.workspaceSnapshot.verifications.map((v) =>
        v.userId === userId ? { ...v, status, rejectionReason: vaultItem?.rejectionReason } : v
      );
    }
    if (Array.isArray(store.workspaceSnapshot.users)) {
      store.workspaceSnapshot.users = store.workspaceSnapshot.users.map((u) =>
        u.id === userId ? { ...u, verificationStatus: status, verified: status === 'approved' } : u
      );
    }
  }

  recordAudit(
    actorCollegeId || 'col-horizon',
    session?.userId || 'Admin',
    actorRole,
    `VERIFICATION_${status.toUpperCase()}`,
    `Student ${userId}`
  );
  await persistStore(store);

  return res.json({ ok: true, userId, status });
});

// ============================================================================
// Gemini AI Campus Learning & Hackathon Assistant
// ============================================================================
function extractInteractionText(interaction) {
  if (!interaction) return '';
  if (typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  if (Array.isArray(interaction.steps)) {
    const texts = [];
    for (const step of interaction.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item?.type === 'text' && typeof item.text === 'string') {
            texts.push(item.text);
          }
        }
      }
    }
    if (texts.length > 0) return texts.join('\n').trim();
  }
  return '';
}

function buildCampusFallbackResponse(mode, prompt, context = {}) {
  const collegeName = context.collegeName || 'your campus';
  const userName = context.userName || 'Student';
  const lower = (prompt || '').toLowerCase();

  switch (mode) {
    case 'hackathon_problem':
    case 'hackathon':
      return [
        `### Gemini Hackathon Problem Analyzer & Roadmap`,
        `- **Core Problem Identified:** ${prompt.slice(0, 140)}${prompt.length > 140 ? '...' : ''}`,
        `- **Recommended Tech Stack:** React + TypeScript + Tailwind (Frontend), Node.js + Express (Secure API), PostgreSQL/Supabase (RLS), and Gemini 4 Hydrogen.`,
        `- **Suggested MVP Scope:** Focus on 1 core end-to-end user workflow with live demo data, clear privacy indicators, and measurable impact.`,
        `- **Recommended 4-Role Squad:** Frontend/3D Architect, Backend/Database Engineer, AI/ML Integrator, and Presenter/UX Lead.`,
        `- **48-Hour Roadmap:** Hours 0-6 Schema & API -> Hours 6-24 Core MVP -> Hours 24-38 Integration & Tests -> Hours 38-48 Demo & Pitch.`,
      ].join('\n');

    case 'quiz_generate':
      return [
        `### Gemini Practice Quiz Preview (${prompt.slice(0, 60)})`,
        `- **Q1:** What is the primary security reason CampusVerse keeps Gemini API keys on the Node.js backend? **Answer:** To prevent exposing secret credentials in client browser bundles.`,
        `- **Q2:** Which database mechanism ensures students in College A cannot query private student records of College B? **Answer:** Tenant-aware Row-Level Security (RLS) policies.`,
        `- **Q3:** How does Campus Snap Radar protect student privacy? **Answer:** By showing only approximate campus zones with opt-in controls and Ghost Mode.`,
      ].join('\n');

    case 'summarize_notices':
      return [
        `### AI Campus Notice Digest (${collegeName})`,
        `- **Immediate Priority:** Check OD reconciliation deadlines and upcoming practical exam hall-ticket rules.`,
        `- **Workshops & Hackathons:** Inter-college registrations and AI workshops close soon; verify department eligibility.`,
        `- **Campus Safety:** Night labs and shuttle loops are active with optional opt-in check-ins.`,
      ].join('\n');

    case 'study_plan':
      return [
        `### Personalized Study Schedule for ${userName}`,
        `- **Session 1 (45m):** Core concept breakdown + active recall notes on ${prompt || 'priority topic'}.`,
        `- **Session 2 (30m):** Solve 3 coding/exam problems without looking at solutions.`,
        `- **Session 3 (15m):** Quick self-quiz and error log review before sleep.`,
      ].join('\n');

    case 'code':
      return [
        `### Code & Debugging Guidance`,
        `- Break "${prompt.slice(0, 80)}" into small pure functions with explicit TypeScript interfaces.`,
        `- Validate user roles and tenant college_id on every server mutation before writing to PostgreSQL.`,
        `- Use parameterized queries and avoid exposing sensitive verification paths in public endpoints.`,
      ].join('\n');

    case 'resume':
      return [
        `### Portfolio & Presentation Boost`,
        `- Quantify your impact (users served, latency reduced, or hackathon ranking achieved).`,
        `- Link GitHub repositories, live demos, and role responsibilities cleanly under each project.`,
      ].join('\n');

    default:
      return [
        `### Gemini Campus Learning Assistant (${collegeName})`,
        `- **Concept Breakdown:** ${prompt || 'Ask any academic, coding, or project planning question.'}`,
        `- **Study Tip:** Test yourself with a 3-question quiz in **Study & Quizzes** or discuss with peers in a **Learning Hub**.`,
        `- **AI Verification Note:** Always cross-check AI suggestions with your faculty syllabus and course textbooks.`,
      ].join('\n');
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'CampusVerse Secure API',
    storage: getStorageDriver(),
    cloudPersistent: isCloudPersistent(),
    blobSuspended,
    verificationsCount: Object.keys(store.verifications || {}).length,
    version: store.version,
    geminiConfigured: Boolean(aiClient),
    model: 'gemini-4-hydrogen',
    authUsersCount: Object.keys(store.authUsers).length,
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/ai/assist', async (req, res) => {
  const { prompt, mode = 'general', previousInteractionId, context = {} } = req.body || {};
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  const systemInstruction = [
    'You are Gemini Campus Assistant inside CampusVerse, a student-first educational networking and learning platform.',
    'Keep explanations clear, accurate, educational, and structured with concise bullet points.',
    'Remind students to verify academic claims with course materials. Never fabricate official records.',
    `Mode: ${mode}.`,
    context.collegeName ? `Institution: ${context.collegeName}.` : '',
    context.department ? `Department: ${context.department}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (aiClient) {
    try {
      const payload = {
        model: 'gemini-4-hydrogen',
        input: prompt.trim(),
        system_instruction: systemInstruction,
        store: true,
      };
      if (previousInteractionId) {
        payload.previous_interaction_id = previousInteractionId;
      }
      const interaction = await aiClient.interactions.create(payload);
      const reply = extractInteractionText(interaction) || 'No text output returned from Gemini.';
      return res.json({
        reply,
        interactionId: interaction.id || null,
        model: 'gemini-4-hydrogen',
        live: true,
        isAiGenerated: true,
        privacyNotice: 'AI-generated content — verify with course syllabus. Private chats and ID docs are never sent without consent.',
      });
    } catch (error) {
      console.error('Gemini API error, using CampusVerse fallback:', error?.message || error);
    }
  }

  return res.json({
    reply: buildCampusFallbackResponse(mode, prompt.trim(), context),
    interactionId: null,
    model: 'gemini-4-hydrogen (local-preview)',
    live: false,
    isAiGenerated: true,
    privacyNotice: 'AI-generated preview response — verify with course materials. Configure GEMINI_API_KEY in .env for live responses.',
  });
});

app.post('/api/audit', (req, res) => {
  const { collegeId, actorName, actorRole, action, targetResource } = req.body || {};
  const entry = recordAudit(collegeId, actorName, actorRole, action, targetResource);
  return res.status(201).json(entry);
});

app.get('/api/audit', (_req, res) => {
  res.json(store.auditTrail);
});

// Atomic multi-mobile chat thread creation endpoint
app.post('/api/chat/threads', async (req, res) => {
  await syncStoreFromCloud(false);
  const { thread } = req.body || {};
  if (!thread || !thread.id || !thread.title) {
    return res.status(400).json({ error: 'Valid thread payload required.' });
  }
  if (!store.workspaceSnapshot || typeof store.workspaceSnapshot !== 'object') {
    store.workspaceSnapshot = {};
  }
  const existingThreads = Array.isArray(store.workspaceSnapshot.threads) ? store.workspaceSnapshot.threads : [];
  store.workspaceSnapshot.threads = mergeArraysById(existingThreads, [thread]);
  await persistStore(store);
  return res.status(201).json({ ok: true, thread, version: store.version });
});

// Atomic multi-mobile chat message endpoint (prevents message drops across concurrent phones)
app.post('/api/chat/messages', async (req, res) => {
  await syncStoreFromCloud(false);
  const { threadId, message, senderId, body, needType, attachment } = req.body || {};
  const tId = threadId || message?.threadId;
  if (!tId) return res.status(400).json({ error: 'threadId is required.' });

  const finalMsg =
    message && message.id
      ? message
      : {
          id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          threadId: tId,
          senderId: senderId || 'usr-aarav',
          body: String(body || '').trim(),
          needType: needType || 'general',
          attachment,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

  if (!finalMsg.body && !finalMsg.attachment) {
    return res.status(400).json({ error: 'Message body or attachment required.' });
  }

  if (!store.workspaceSnapshot || typeof store.workspaceSnapshot !== 'object') {
    store.workspaceSnapshot = {};
  }
  const existingMsgs = Array.isArray(store.workspaceSnapshot.messages) ? store.workspaceSnapshot.messages : [];
  store.workspaceSnapshot.messages = mergeArraysById(existingMsgs, [finalMsg]);

  if (Array.isArray(store.workspaceSnapshot.threads)) {
    store.workspaceSnapshot.threads = store.workspaceSnapshot.threads.map((t) =>
      t.id === tId ? { ...t, lastActivity: 'Just now' } : t
    );
  }

  await persistStore(store);
  return res.status(201).json({ ok: true, message: finalMsg, version: store.version, savedAt: new Date().toISOString() });
});

// Durable Full-Website State Sync with lightweight version delta checks
app.get('/api/state', async (req, res) => {
  await syncStoreFromCloud(false);
  const since = req.query?.since ? Number(req.query.since) : null;
  const driver = getStorageDriver();
  if (since && since === Number(store.version)) {
    return res.json({
      unchanged: true,
      version: store.version,
      storage: driver,
      cloudPersistent: isCloudPersistent(),
      blobSuspended,
    });
  }

  let safeSnapshot = store.workspaceSnapshot || null;
  if (safeSnapshot && typeof safeSnapshot === 'object' && Array.isArray(safeSnapshot.verifications)) {
    safeSnapshot = {
      ...safeSnapshot,
      verifications: stripHeavyVerificationDocs(safeSnapshot.verifications),
    };
  }

  return res.json({
    unchanged: false,
    version: store.version,
    snapshot: safeSnapshot,
    registeredMembers: Object.values(store.authUsers).map(sanitizePublicAccount),
    verificationsCount: Object.keys(store.verifications || {}).length,
    auditCount: (store.auditTrail || []).length,
    storage: driver,
    cloudPersistent: isCloudPersistent(),
    blobSuspended,
  });
});

app.put('/api/state', async (req, res) => {
  const { snapshot } = req.body || {};
  if (!snapshot || typeof snapshot !== 'object') {
    return res.status(400).json({ error: 'Invalid state snapshot payload.' });
  }
  await syncStoreFromCloud(false);

  const prev = store.workspaceSnapshot && typeof store.workspaceSnapshot === 'object' ? store.workspaceSnapshot : {};
  const {
    currentUserId: _cid,
    activeCollegeId: _acid,
    authToken: _tok,
    isSignedOut: _so,
    deletedPostIds: incomingDeletedPosts,
    ...sharedIncoming
  } = snapshot;

  if (Array.isArray(incomingDeletedPosts) && incomingDeletedPosts.length > 0) {
    store.deletedPostIds = Array.from(new Set([...(store.deletedPostIds || []), ...incomingDeletedPosts])).slice(-200);
  }

  // Merge verification statuses carefully without storing heavy private ID base64 strings inside public snapshot
  const mergedVerifs = mergeArraysById(
    stripHeavyVerificationDocs(prev.verifications),
    stripHeavyVerificationDocs(sharedIncoming.verifications)
  ).map((v) => {
    const authMatch = Object.values(store.authUsers).find((u) => u.userId === v.userId);
    const serverVault = store.verifications?.[v.userId];
    const authoritativeStatus = serverVault?.status || authMatch?.verificationStatus || v.status;
    return { ...v, status: authoritativeStatus };
  });

  store.workspaceSnapshot = {
    ...prev,
    ...sharedIncoming,
    colleges: mergeArraysById(prev.colleges, sharedIncoming.colleges),
    users: mergeArraysById(prev.users, sharedIncoming.users),
    verifications: mergedVerifs,
    posts: mergePostsById(prev.posts, sharedIncoming.posts, store.deletedPostIds),
    stories: mergeArraysById(prev.stories, sharedIncoming.stories),
    hackathons: mergeArraysById(prev.hackathons, sharedIncoming.hackathons),
    hackathonEvents: mergeArraysById(prev.hackathonEvents, sharedIncoming.hackathonEvents),
    learningHubs: mergeArraysById(prev.learningHubs, sharedIncoming.learningHubs),
    announcements: mergeArraysById(prev.announcements, sharedIncoming.announcements),
    odRequests: mergeArraysById(prev.odRequests, sharedIncoming.odRequests),
    opportunities: mergeArraysById(prev.opportunities, sharedIncoming.opportunities),
    safetyCheckIns: mergeArraysById(prev.safetyCheckIns, sharedIncoming.safetyCheckIns),
    nearbyPresences: mergeArraysById(prev.nearbyPresences, sharedIncoming.nearbyPresences),
    notifications: mergeArraysById(prev.notifications, sharedIncoming.notifications),
    auditLogs: mergeArraysById(prev.auditLogs, sharedIncoming.auditLogs),
    reminders: mergeArraysById(prev.reminders, sharedIncoming.reminders),
    quizzes: mergeArraysById(prev.quizzes, sharedIncoming.quizzes),
    threads: mergeArraysById(prev.threads, sharedIncoming.threads),
    messages: mergeArraysById(prev.messages, sharedIncoming.messages),
  };

  await persistStore(store);
  return res.json({
    ok: true,
    version: store.version,
    savedAt: new Date().toISOString(),
    storage: getStorageDriver(),
    cloudPersistent: isCloudPersistent(),
  });
});

// Admin Overview Endpoint (Tenant-Isolated Student Directory & Private Verifications)
app.get('/api/admin/overview', async (req, res) => {
  await syncStoreFromCloud(true);
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Admin authorization required.' });
  }
  const role = session.role;
  const collegeId = session.collegeId;

  if (!['college_admin', 'hod', 'admin', 'principal', 'super_admin'].includes(role)) {
    return res.status(403).json({ error: 'Admin authorization required.' });
  }

  const allAccounts = Object.values(store.authUsers).map(sanitizePublicAccount);
  const scopedAccounts =
    role === 'super_admin' ? allAccounts : allAccounts.filter((a) => a.collegeId === collegeId);

  const vaultVerifications = Object.values(store.verifications || {});
  const snapVerifs = Array.isArray(store.workspaceSnapshot?.verifications)
    ? store.workspaceSnapshot.verifications
    : [];
  const combinedVerifications = mergeArraysById(snapVerifs, vaultVerifications);
  const scopedVerifications =
    role === 'super_admin'
      ? combinedVerifications
      : combinedVerifications.filter((v) => v.collegeId === collegeId);

  return res.json({
    accounts: scopedAccounts,
    verifications: scopedVerifications,
    auditTrail: store.auditTrail,
    storage: getStorageDriver(),
    cloudPersistent: isCloudPersistent(),
    blobSuspended,
  });
});

// Serve built React frontend (dist/) in standalone Node production deployments (Vercel CDN handles static dist/)
const distDir = path.resolve(process.cwd(), 'dist');
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Safe global error handler so malformed or oversized requests return crisp JSON instead of HTML 500
app.use((err, _req, res, _next) => {
  console.error('Server error:', err?.message || err);
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({ error: 'Uploaded images are too large. Please pick smaller photos.' });
  }
  return res.status(err?.status || 500).json({ error: 'Internal server error. Please try again.' });
});

export { app };
export default app;

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
  app.listen(PORT, host, () => {
    console.log(`CampusVerse Secure API running on http://${host}:${PORT}`);
  });
}
