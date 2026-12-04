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

const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:3099',
  'http://127.0.0.1:3099',
  'https://campusverse-five.vercel.app',
  ...(process.env.APP_BASE_URL
    ? (() => {
        try {
          return [new URL(process.env.APP_BASE_URL).origin];
        } catch {
          return [];
        }
      })()
    : []),
]);

function isAllowedCorsOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  return /^https:\/\/campusverse(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin);
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedCorsOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin denied'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  })
);
app.use(express.json({ limit: '10mb' }));

// Security hardening headers (mirrored in vercel.json)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  if (!req.path.startsWith('/api/')) {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' https:; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'"
    );
  }
  next();
});

function sanitizeTextInput(value, maxLen = 400) {
  return String(value || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeSafeUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (raw.startsWith('/')) return raw;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(raw)) return raw;
  try {
    const u = new URL(raw);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    return '';
  }
  return '';
}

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

const AUTH_COOKIE_NAME = 'campusverse_sid';
const SHORT_SESSION_TTL_MS = 12 * 3600_000;
const REMEMBER_SESSION_TTL_MS = 30 * 86400_000;
const PASSWORD_RESET_TTL_MS = 30 * 60_000;

export const ALLOWED_RESET_ORIGINS = Array.from(
  new Set([
    'http://localhost:5173',
    'https://campusverse-five.vercel.app',
    ...(process.env.APP_BASE_URL
      ? (() => {
          try {
            return [new URL(process.env.APP_BASE_URL).origin];
          } catch {
            return [];
          }
        })()
      : []),
  ])
);

export function signSessionToken(payload, ttlMs = 86400_000 * 7) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + ttlMs })).toString('base64url');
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

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmailFormat(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function validatePasswordStrength(password) {
  const pw = String(password || '');
  if (pw.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[a-z]/.test(pw)) return 'Password must include at least one lowercase letter.';
  if (!/[A-Z]/.test(pw)) return 'Password must include at least one uppercase letter.';
  if (!/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw)) {
    return 'Password must include at least one number or special character.';
  }
  return null;
}

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function isSecureRequest(req) {
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.VERCEL);
}

function setAuthSessionCookie(res, req, token, rememberMe = false) {
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
  ];
  if (rememberMe) {
    parts.push(`Max-Age=${Math.floor(REMEMBER_SESSION_TTL_MS / 1000)}`);
  }
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAuthSessionCookie(res, req) {
  const parts = [
    `${AUTH_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=0',
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function findAccountByIdentifier(identifier) {
  const raw = String(identifier || '').trim();
  if (!raw) return null;
  if (raw.includes('@')) {
    const cleanEmail = normalizeEmail(raw);
    return (
      Object.values(store.authUsers).find((u) => u && normalizeEmail(u.email) === cleanEmail) || null
    );
  }
  const cleanPhone = normalizePhone(raw);
  if (cleanPhone.length >= 10 && store.authUsers[cleanPhone]) {
    return store.authUsers[cleanPhone];
  }
  return (
    Object.values(store.authUsers).find((u) => u && normalizePhone(u.phone) === cleanPhone) || null
  );
}

function resolveAllowedResetOrigin(requestedOrigin) {
  if (requestedOrigin && typeof requestedOrigin === 'string') {
    try {
      const origin = new URL(requestedOrigin).origin;
      if (ALLOWED_RESET_ORIGINS.includes(origin)) return origin;
    } catch {
      // Ignore malformed origin
    }
  }
  return process.env.VERCEL ? 'https://campusverse-five.vercel.app' : 'http://localhost:5173';
}

const latestResetPreviewByEmail = new Map();
export function getLatestResetTokenForTests(email) {
  return latestResetPreviewByEmail.get(normalizeEmail(email)) || null;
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
        email: 'aarav.menon@rathinam.edu',
        passwordHash: hashPassword('Campus@123'),
        sessionVersion: 1,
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
        email: 'vikram.sethi@rathinam.edu',
        passwordHash: hashPassword('Admin@123'),
        sessionVersion: 1,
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
        email: 'meera.krishnan@rathinam.edu',
        passwordHash: hashPassword('Faculty@123'),
        sessionVersion: 1,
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
        email: 'elena.roy@campusverse.app',
        passwordHash: hashPassword('Super@123'),
        sessionVersion: 1,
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
        email: 'admin@rathinam.edu',
        passwordHash: hashPassword(process.env.RATHINAM_ADMIN_PASS || 'Rathinam@2026'),
        sessionVersion: 1,
        role: 'college_admin',
        collegeId: 'col-rathinam',
        fullName: 'Rathinam Campus Admin',
        handle: 'admin.rathinam',
        department: 'Administration',
        verificationStatus: 'approved',
      },
    },
    verifications: {},
    passwordResetTokens: {},
    auditTrail: [],
    workspaceSnapshot: null,
    hackathonCampaign: createDefaultHackathonCampaign(),
  };
}

function createDefaultHackathonCampaign() {
  return {
    id: 'campusverse-buildathon-2026',
    title: 'CampusVerse 48H Smart Campus Buildathon',
    subtitle: 'Coimbatore Inter-College 3D, AI & IoT Sprint',
    alertBanner:
      'Hackathon alert: Live sprint closes Dec 14, 2026 — verified student likes enter the ₹5,00,000 + Dev Kit prize draw!',
    endDateIso: '2026-12-14T18:00:00.000Z',
    prizePool: '₹5,00,000 + Meta & AI Hardware Kits',
    location: 'Rathinam Techzone Arena, Coimbatore • Hybrid',
    hostUserId: 'usr-aarav',
    hostName: 'Aarav Menon',
    hostCollegeShort: 'Rathinam College',
    hubId: 'hub-hackathon-2026',
    hubName: 'Buildathon Arena Hub',
    likedEntries: [
      {
        userId: 'usr-maya',
        fullName: 'Maya Deshmukh',
        handle: 'maya.ux3d',
        collegeId: 'col-aurora',
        likedAt: '2026-12-01T10:15:00.000Z',
      },
      {
        userId: 'usr-rohan',
        fullName: 'Rohan Kulkarni',
        handle: 'rohan.robotics',
        collegeId: 'col-apex',
        likedAt: '2026-12-01T11:20:00.000Z',
      },
      {
        userId: 'usr-ananya',
        fullName: 'Ananya Rao',
        handle: 'ananya.ai',
        collegeId: 'col-rathinam',
        likedAt: '2026-12-02T09:30:00.000Z',
      },
      {
        userId: 'usr-kabir',
        fullName: 'Kabir Verma',
        handle: 'kabir.iot',
        collegeId: 'col-apex',
        likedAt: '2026-12-02T14:45:00.000Z',
      },
    ],
    winner: null,
    drawHistory: [],
    hubMemberIds: ['usr-maya', 'usr-rohan', 'usr-ananya', 'usr-kabir', 'usr-sneha'],
    connectRequests: [
      {
        id: 'creq-seed-1',
        fromUserId: 'usr-maya',
        fromName: 'Maya Deshmukh',
        targetUserId: 'usr-aarav',
        targetName: 'Aarav Menon',
        note: 'Let us team up on the 3D spatial frontend track!',
        status: 'pending',
        createdAt: '2026-12-02T12:10:00.000Z',
      },
    ],
    teamInvites: [
      {
        id: 'tinv-seed-1',
        senderId: 'usr-maya',
        senderName: 'Maya Deshmukh',
        senderCollege: 'AURA',
        recipientId: 'usr-all',
        recipientName: 'Open Squad Invite',
        roleOffered: '3D UI / React Three Fiber Lead',
        message:
          'Building a spatial campus AR wayfinder for the 48h buildathon — looking for 1 backend/AI teammate!',
        replies: [
          {
            id: 'trep-seed-1',
            authorId: 'usr-rohan',
            authorName: 'Rohan Kulkarni',
            text: 'Count me in! Handling WebSockets + IoT node telemetry.',
            isQuickReply: false,
            createdAt: '2026-12-02T16:10:00.000Z',
          },
        ],
        createdAt: '2026-12-02T15:50:00.000Z',
      },
      {
        id: 'tinv-seed-2',
        senderId: 'usr-ananya',
        senderName: 'Ananya Rao',
        senderCollege: 'RCAS',
        recipientId: 'usr-all',
        recipientName: 'Open Squad Invite',
        roleOffered: 'AI / Gemini Agent Architect',
        message:
          'Looking for a UI designer and hardware builder near Rathinam Techzone for Track 1!',
        replies: [],
        createdAt: '2026-12-03T08:30:00.000Z',
      },
    ],
  };
}

function ensureHackathonCampaign(targetStore) {
  const defaults = createDefaultHackathonCampaign();
  const cur = targetStore.hackathonCampaign && typeof targetStore.hackathonCampaign === 'object'
    ? targetStore.hackathonCampaign
    : {};
  targetStore.hackathonCampaign = {
    ...defaults,
    ...cur,
    likedEntries: Array.isArray(cur.likedEntries) ? cur.likedEntries : defaults.likedEntries,
    drawHistory: Array.isArray(cur.drawHistory) ? cur.drawHistory : defaults.drawHistory,
    hubMemberIds: Array.isArray(cur.hubMemberIds) ? cur.hubMemberIds : defaults.hubMemberIds,
    connectRequests: Array.isArray(cur.connectRequests) ? cur.connectRequests : defaults.connectRequests,
    teamInvites: Array.isArray(cur.teamInvites) ? cur.teamInvites : defaults.teamInvites,
  };
  return targetStore.hackathonCampaign;
}

function ensureBootstrapAccounts(targetStore) {
  if (!targetStore.authUsers) targetStore.authUsers = {};
  if (!targetStore.passwordResetTokens) targetStore.passwordResetTokens = {};
  const defaultEmails = {
    '9876543210': 'aarav.menon@rathinam.edu',
    '9876500001': 'vikram.sethi@rathinam.edu',
    '9876500002': 'meera.krishnan@rathinam.edu',
    '9876500099': 'elena.roy@campusverse.app',
    '9876500101': 'admin@rathinam.edu',
  };
  for (const [phoneKey, emailVal] of Object.entries(defaultEmails)) {
    if (targetStore.authUsers[phoneKey] && !targetStore.authUsers[phoneKey].email) {
      targetStore.authUsers[phoneKey].email = emailVal;
    }
  }
  if (!targetStore.authUsers['9876500101']) {
    targetStore.authUsers['9876500101'] = {
      userId: 'usr-rathinam-admin',
      phone: '9876500101',
      email: 'admin@rathinam.edu',
      passwordHash: hashPassword(process.env.RATHINAM_ADMIN_PASS || 'Rathinam@2026'),
      sessionVersion: 1,
      role: 'college_admin',
      collegeId: 'col-rathinam',
      fullName: 'Rathinam Campus Admin',
      handle: 'admin.rathinam',
      department: 'Administration',
      verificationStatus: 'approved',
    };
  }
  ensureHackathonCampaign(targetStore);
  return targetStore;
}

function loadStore() {
  const candidates = process.env.CAMPUSVERSE_DB_PATH ? [DB_PATH] : [DB_PATH, BUNDLED_DB_PATH];
  for (const candidate of candidates) {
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
  targetStore.passwordResetTokens = remote.passwordResetTokens || {};
  targetStore.auditTrail = Array.isArray(remote.auditTrail) ? remote.auditTrail : [];
  targetStore.pendingOtps = remote.pendingOtps || {};
  targetStore.workspaceSnapshot = remote.workspaceSnapshot || null;
  targetStore.deletedPostIds = Array.isArray(remote.deletedPostIds) ? remote.deletedPostIds : [];
  if (remote.hackathonCampaign && typeof remote.hackathonCampaign === 'object') {
    targetStore.hackathonCampaign = remote.hackathonCampaign;
  }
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
    email: acc.email || undefined,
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

function buildAuthSessionToken(account, rememberMe = false) {
  const ttlMs = rememberMe ? REMEMBER_SESSION_TTL_MS : SHORT_SESSION_TTL_MS;
  return signSessionToken(
    {
      ...sanitizePublicAccount(account),
      phone: account.phone,
      sessionVersion: Number(account.sessionVersion || 1),
      rememberMe: Boolean(rememberMe),
    },
    ttlMs
  );
}

function getClientIp(req) {
  return String(req.ip || req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
}

async function sendPasswordResetEmail(toEmail, fullName, resetUrl) {
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (process.env.RESET_FROM_EMAIL || 'CampusVerse <onboarding@resend.dev>').trim();
  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          subject: 'Reset your CampusVerse password',
          text: `Hi ${sanitizeTextInput(fullName || 'Student', 80)},\n\nUse this single-use link (valid for 30 minutes) to set a new CampusVerse password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
        }),
      });
      if (!res.ok) {
        console.error(`Reset email provider HTTP ${res.status}`);
      }
      return;
    } catch (err) {
      console.error('Reset email provider failed:', err?.message || err);
    }
  }
  if (!process.env.VERCEL && process.env.NODE_ENV !== 'test') {
    process.stdout.write(`[CampusVerse Reset Mailer] Generated single-use reset token for ${toEmail}\n`);
  }
}

function getResetTokenValidation(rawToken) {
  const token = String(rawToken || '').trim();
  if (!token || token.length < 16) {
    return { valid: false, status: 400, reason: 'invalid', error: 'This password reset link is invalid or incomplete.' };
  }
  if (!store.passwordResetTokens) store.passwordResetTokens = {};
  const entry = store.passwordResetTokens[hashResetToken(token)];
  if (!entry) {
    return { valid: false, status: 400, reason: 'invalid', error: 'This password reset link is invalid or has already been removed.' };
  }
  if (entry.usedAt) {
    return { valid: false, status: 410, reason: 'used', error: 'This password reset link has already been used. Please request a new link.' };
  }
  if (Date.now() > Number(entry.expiresAt || 0)) {
    return { valid: false, status: 410, reason: 'expired', error: 'This password reset link has expired (valid for 30 minutes). Please request a new link.' };
  }
  return { valid: true, status: 200, entry };
}

app.post('/api/auth/register', async (req, res) => {
  if (!checkRateLimit(`register-ip:${getClientIp(req)}`, 15, 10 * 60_000)) {
    return res.status(429).json({ error: 'Too many registration attempts. Please wait a few minutes.' });
  }
  await syncStoreFromCloud(true);
  const {
    phone: rawPhone,
    email: rawEmail,
    otp,
    otpToken,
    password,
    fullName,
    handle,
    collegeId = 'col-rathinam',
    department = 'CSE',
    degree,
    academicYear,
    section,
    rollNumber,
    selfieDataUrl,
    idFrontDataUrl,
    idBackDataUrl,
    signupMode,
    rememberMe,
  } = req.body || {};

  const isStandardSignup = signupMode === 'standard';
  const cleanEmail = rawEmail ? normalizeEmail(rawEmail) : '';
  const phone = rawPhone ? normalizePhone(rawPhone) : '';

  if (isStandardSignup) {
    if (!cleanEmail || !isValidEmailFormat(cleanEmail)) {
      return res.status(400).json({ error: 'Valid student email address is required.' });
    }
    if (phone && phone.length < 10) {
      return res.status(400).json({ error: 'Enter a valid 10-digit mobile number or leave optional mobile blank.' });
    }
  } else {
    if (phone.length < 10) {
      return res.status(400).json({ error: 'Valid 10-digit mobile number is required.' });
    }
    if (cleanEmail && !isValidEmailFormat(cleanEmail)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
  }

  const strengthError = validatePasswordStrength(password);
  if (strengthError) {
    return res.status(400).json({ error: strengthError });
  }
  if (!fullName || !collegeId || !department) {
    return res.status(400).json({ error: 'Full name, college, and department are required.' });
  }

  if (!isStandardSignup) {
    if (!selfieDataUrl || !idFrontDataUrl || !idBackDataUrl) {
      return res.status(400).json({ error: 'Selfie, ID front, and ID back uploads are required for verification.' });
    }
    if (!verifyOtpChallenge(phone, otp, otpToken)) {
      return res.status(401).json({ error: 'Invalid or expired OTP code. Request a fresh OTP.' });
    }
  }

  if (phone && store.authUsers[phone]) {
    return res.status(409).json({ error: 'An account with this mobile number already exists. Please sign in.' });
  }
  if (
    cleanEmail &&
    Object.values(store.authUsers).some((u) => u && normalizeEmail(u.email) === cleanEmail)
  ) {
    return res.status(409).json({ error: 'An account with this email address already exists. Please sign in.' });
  }

  const userId = `usr-${Date.now()}`;
  const cleanName = sanitizeTextInput(fullName, 80);
  const cleanHandle = sanitizeTextInput((handle || cleanName.split(' ')[0]).replace(/^@/, ''), 28).toLowerCase() + Math.floor(Math.random() * 90 + 10);
  const storageKey = phone || `email:${cleanEmail}`;

  const account = {
    userId,
    phone: phone || undefined,
    email: cleanEmail || undefined,
    passwordHash: hashPassword(String(password)),
    sessionVersion: 1,
    role: 'student',
    collegeId: sanitizeTextInput(collegeId, 48),
    fullName: cleanName,
    handle: cleanHandle,
    department: sanitizeTextInput(department, 48),
    degree: sanitizeTextInput(degree || 'B.Tech', 32),
    academicYear: sanitizeTextInput(academicYear || '1st Year', 24),
    section: sanitizeTextInput(section || 'A', 12),
    rollNumber: sanitizeTextInput(rollNumber || 'PENDING', 32),
    verificationStatus: 'pending_verification',
  };

  store.authUsers[storageKey] = account;
  if (phone) {
    otpStore.delete(phone);
    if (store.pendingOtps) delete store.pendingOtps[phone];
  }

  const verEntry = selfieDataUrl && idFrontDataUrl && idBackDataUrl
    ? {
        id: `ver-${Date.now()}`,
        userId,
        collegeId,
        fullName: account.fullName,
        maskedPhone: phone ? `••••••${phone.slice(-4)}` : 'Email Auth',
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
      }
    : null;
  if (verEntry) {
    store.verifications[userId] = verEntry;
  }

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
    avatarUrl:
      selfieDataUrl ||
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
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
    verifications: verEntry
      ? mergeArraysById(existingVerifs, stripHeavyVerificationDocs([verEntry]))
      : existingVerifs,
  };

  recordAudit(
    collegeId,
    account.fullName,
    'student',
    verEntry ? 'SUBMITTED_ID_VERIFICATION' : 'ACCOUNT_REGISTERED',
    `${account.department} • ${account.rollNumber}`
  );
  await persistStore(store);

  const token = buildAuthSessionToken(account, Boolean(rememberMe));
  setAuthSessionCookie(res, req, token, Boolean(rememberMe));
  return res.status(201).json({
    token,
    user: sanitizePublicAccount(account),
    rememberMe: Boolean(rememberMe),
    storage: getStorageDriver(),
    cloudPersistent: isCloudPersistent(),
  });
});

app.post('/api/auth/login', async (req, res) => {
  await syncStoreFromCloud(true);
  const identifier = String(req.body?.identifier || req.body?.email || req.body?.phone || '').trim();
  const password = String(req.body?.password || '');
  const rememberMe = Boolean(req.body?.rememberMe);
  const otp = String(req.body?.otp || '').trim();
  const otpToken = req.body?.otpToken;

  const rateKey = identifier ? normalizeEmail(identifier) : 'anon';
  if (!checkRateLimit(`login:${rateKey}`, 25, 60_000)) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
  }

  const account = findAccountByIdentifier(identifier);
  if (!account) {
    recordAudit('platform', 'guest', 'guest', 'LOGIN_FAILED', 'Account lookup miss');
    await persistStore(store);
    return res.status(401).json({
      error: isCloudPersistent()
        ? 'Invalid email/mobile number or password.'
        : 'Account not found on this server instance because Vercel cloud database storage is disconnected (Blob quota suspended). Connect Neon Postgres, Upstash Redis, or Supabase in Vercel Storage.',
    });
  }

  if (!verifyPassword(password, account.passwordHash)) {
    recordAudit('platform', account.fullName || 'guest', 'guest', 'LOGIN_FAILED', 'Invalid password');
    await persistStore(store);
    return res.status(401).json({ error: 'Invalid email/mobile number or password.' });
  }

  const phoneKey = account.phone || normalizePhone(identifier);
  if (otp && !verifyOtpChallenge(phoneKey, otp, otpToken)) {
    return res.status(401).json({ error: 'Invalid or expired OTP verification code.' });
  }
  if (phoneKey) {
    otpStore.delete(phoneKey);
    if (store.pendingOtps) delete store.pendingOtps[phoneKey];
  }

  const token = buildAuthSessionToken(account, rememberMe);
  setAuthSessionCookie(res, req, token, rememberMe);

  recordAudit(account.collegeId, account.fullName, account.role, 'AUTH_LOGIN_SUCCESS', 'HttpOnly session issued');
  await persistStore(store);
  return res.json({
    token,
    user: sanitizePublicAccount(account),
    rememberMe,
    storage: getStorageDriver(),
    cloudPersistent: isCloudPersistent(),
  });
});

app.post('/api/auth/logout', (req, res) => {
  clearAuthSessionCookie(res, req);
  return res.json({ ok: true });
});

app.post('/api/auth/forgot-password', async (req, res) => {
  await syncStoreFromCloud(true);
  const email = normalizeEmail(req.body?.email);
  if (!email || !isValidEmailFormat(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const ip = String(req.ip || req.headers['x-forwarded-for'] || 'local');
  if (!checkRateLimit(`forgot-ip:${ip}`, 15, 10 * 60_000) || !checkRateLimit(`forgot-email:${email}`, 3, 5 * 60_000)) {
    return res.status(429).json({
      error: 'Too many password reset requests. Please wait a minute before trying again.',
      retryAfterSeconds: 60,
    });
  }

  const account = Object.values(store.authUsers).find(
    (u) => u && normalizeEmail(u.email) === email
  );

  if (account) {
    if (!store.passwordResetTokens) store.passwordResetTokens = {};
    // Invalidate previous active reset tokens for this account cleanly
    for (const entry of Object.values(store.passwordResetTokens)) {
      if (entry && entry.userId === account.userId && !entry.usedAt) {
        entry.usedAt = 'superseded';
      }
    }
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = Date.now() + PASSWORD_RESET_TTL_MS;
    store.passwordResetTokens[tokenHash] = {
      userId: account.userId,
      email,
      createdAt: new Date().toISOString(),
      expiresAt,
      usedAt: null,
    };

    const allowedOrigin = resolveAllowedResetOrigin(req.body?.redirectOrigin || req.headers.origin);
    const resetUrl = `${allowedOrigin}/reset-password?token=${rawToken}`;
    latestResetPreviewByEmail.set(email, { rawToken, resetUrl, expiresAt, tokenHash });

    recordAudit(account.collegeId, account.fullName, account.role, 'PASSWORD_RESET_REQUESTED', email);
    await persistStore(store);
    await sendPasswordResetEmail(email, account.fullName, resetUrl);
  }

  // Strictly identical response regardless of whether account exists (prevents email enumeration)
  return res.json({
    ok: true,
    message: 'If an account exists, we sent a reset link.',
    cooldownSeconds: 60,
  });
});

app.get('/api/auth/reset-password/validate', async (req, res) => {
  if (!checkRateLimit(`reset-val-ip:${getClientIp(req)}`, 40, 10 * 60_000)) {
    return res.status(429).json({ valid: false, error: 'Too many token checks. Wait a few minutes.' });
  }
  await syncStoreFromCloud(false);
  const check = getResetTokenValidation(req.query?.token);
  if (!check.valid) {
    return res.status(check.status).json({ valid: false, reason: check.reason, error: check.error });
  }
  return res.json({
    valid: true,
    expiresAt: check.entry.expiresAt,
  });
});

app.post('/api/auth/reset-password', async (req, res) => {
  if (!checkRateLimit(`reset-ip:${getClientIp(req)}`, 12, 10 * 60_000)) {
    return res.status(429).json({ ok: false, error: 'Too many password reset attempts. Please wait a minute.' });
  }
  await syncStoreFromCloud(true);
  const token = String(req.body?.token || '').trim();
  const newPassword = String(req.body?.newPassword || '');

  const check = getResetTokenValidation(token);
  if (!check.valid) {
    return res.status(check.status).json({ ok: false, reason: check.reason, error: check.error });
  }

  const strengthErr = validatePasswordStrength(newPassword);
  if (strengthErr) {
    return res.status(400).json({ ok: false, error: strengthErr });
  }

  const account = Object.values(store.authUsers).find((u) => u && u.userId === check.entry.userId);
  if (!account) {
    return res.status(400).json({ ok: false, reason: 'invalid', error: 'Account associated with this reset link no longer exists.' });
  }

  // Mark single-use token consumed & rotate session version cleanly
  check.entry.usedAt = new Date().toISOString();
  account.passwordHash = hashPassword(newPassword);
  account.sessionVersion = Number(account.sessionVersion || 1) + 1;
  clearAuthSessionCookie(res, req);

  recordAudit(account.collegeId, account.fullName, account.role, 'PASSWORD_RESET_COMPLETED', account.email || account.userId);
  await persistStore(store);

  return res.json({
    ok: true,
    message: 'Your password has been updated. Please sign in with your new password.',
  });
});

app.get('/api/auth/session', async (req, res) => {
  await syncStoreFromCloud(false);
  const session = extractBearerSession(req);
  if (!session) {
    if (req.query?.optional === '1') {
      return res.status(200).json({ authenticated: false, user: null });
    }
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
  const account = Object.values(store.authUsers).find((u) => u.userId === session.userId);
  if (!account) {
    if (!isCloudPersistent() && session.fullName && session.collegeId) {
      return res.json({ authenticated: true, user: sanitizePublicAccount(session) });
    }
    if (req.query?.optional === '1') {
      return res.status(200).json({ authenticated: false, user: null });
    }
    return res.status(404).json({ error: 'User no longer exists.' });
  }
  return res.json({ authenticated: true, user: sanitizePublicAccount(account) });
});

app.post('/api/auth/change-password', async (req, res) => {
  if (!checkRateLimit(`change-pw-ip:${getClientIp(req)}`, 15, 10 * 60_000)) {
    return res.status(429).json({ error: 'Too many password updates. Please wait a minute.' });
  }
  await syncStoreFromCloud(true);
  const session = extractBearerSession(req);
  if (!session) return res.status(401).json({ error: 'Valid signed session required.' });

  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  const strengthErr = validatePasswordStrength(newPassword);
  if (strengthErr) {
    return res.status(400).json({ error: strengthErr });
  }

  const account = Object.values(store.authUsers).find((u) => u.userId === session.userId);
  if (!account || !verifyPassword(currentPassword, account.passwordHash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  account.passwordHash = hashPassword(newPassword);
  account.sessionVersion = Number(account.sessionVersion || 1) + 1;
  const newToken = buildAuthSessionToken(account, Boolean(session.rememberMe));
  setAuthSessionCookie(res, req, newToken, Boolean(session.rememberMe));
  recordAudit(account.collegeId, account.fullName, account.role, 'PASSWORD_CHANGED', 'Updated account credentials');
  await persistStore(store);
  return res.json({ ok: true });
});

app.post('/api/admin/verifications/:userId/review', async (req, res) => {
  await syncStoreFromCloud(true);
  const session = extractBearerSession(req);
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

  const cleanMsg =
    message && message.id
      ? {
          ...message,
          body: sanitizeTextInput(message.body, 2000),
          attachment: message.attachment
            ? {
                ...message.attachment,
                name: sanitizeTextInput(message.attachment.name, 120),
                previewUrl: message.attachment.previewUrl
                  ? sanitizeSafeUrl(message.attachment.previewUrl)
                  : undefined,
              }
            : undefined,
        }
      : {
          id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          threadId: tId,
          senderId: sanitizeTextInput(senderId || 'usr-aarav', 64),
          body: sanitizeTextInput(body, 2000),
          needType: sanitizeTextInput(needType || 'general', 24) || 'general',
          attachment: attachment
            ? {
                ...attachment,
                name: sanitizeTextInput(attachment.name, 120),
                previewUrl: attachment.previewUrl ? sanitizeSafeUrl(attachment.previewUrl) : undefined,
              }
            : undefined,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
  const finalMsg = cleanMsg;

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

function extractBearerSession(req) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const cookieToken = parseCookies(req.headers.cookie)[AUTH_COOKIE_NAME] || null;
  const token = bearerToken || cookieToken;
  if (!token) return null;
  const session = verifySessionToken(token);
  if (!session) return null;
  const account = Object.values(store.authUsers).find((u) => u.userId === session.userId);
  if (account && Number(account.sessionVersion || 1) !== Number(session.sessionVersion || 1)) {
    return null;
  }
  const effective = account ? { ...sanitizePublicAccount(account) } : sanitizePublicAccount(session);
  return { ...effective, rememberMe: Boolean(session.rememberMe) };
}

function serializeCampaign(campaign, viewerUserId) {
  const likedEntries = Array.isArray(campaign.likedEntries) ? campaign.likedEntries : [];
  const hubMemberIds = Array.isArray(campaign.hubMemberIds) ? campaign.hubMemberIds : [];
  return {
    ...campaign,
    likesCount: likedEntries.length,
    hubMemberCount: hubMemberIds.length,
    likedByMe: viewerUserId ? likedEntries.some((e) => e.userId === viewerUserId) : false,
    joinedHubByMe: viewerUserId ? hubMemberIds.includes(viewerUserId) : false,
  };
}

// ============================================================================
// Hackathon Campaign, Verified Prize Draw, Hub & Team-Up Invite Endpoints
// ============================================================================
app.get('/api/hackathon/campaign', async (req, res) => {
  await syncStoreFromCloud(false);
  const campaign = ensureHackathonCampaign(store);
  const actor = extractBearerSession(req);
  const viewerId = actor?.userId || (typeof req.query?.viewerId === 'string' ? req.query.viewerId : null);
  return res.json({
    campaign: serializeCampaign(campaign, viewerId),
    version: store.version,
    storage: getStorageDriver(),
    cloudPersistent: isCloudPersistent(),
  });
});

app.post('/api/hackathon/campaign/like', async (req, res) => {
  await syncStoreFromCloud(true);
  const campaign = ensureHackathonCampaign(store);
  const actor = extractBearerSession(req);
  if (!actor) {
    return res.status(401).json({
      error: 'Please sign in with a verified student account to enter the prize draw.',
      requiresAuth: true,
    });
  }
  if (actor.verificationStatus !== 'approved') {
    return res.status(403).json({
      error: 'Your student ID verification must be approved before entering the prize draw (1 like per verified user).',
      verificationStatus: actor.verificationStatus,
    });
  }

  const already = campaign.likedEntries.find((entry) => entry.userId === actor.userId);
  if (already) {
    return res.status(409).json({
      error: 'You have already entered the prize draw (one verified like per student).',
      alreadyEntered: true,
      campaign: serializeCampaign(campaign, actor.userId),
    });
  }

  campaign.likedEntries.push({
    userId: actor.userId,
    fullName: actor.fullName,
    handle: actor.handle || actor.userId,
    collegeId: actor.collegeId || 'col-rathinam',
    likedAt: new Date().toISOString(),
  });
  recordAudit(actor.collegeId, actor.fullName, actor.role, 'HACKATHON_PRIZE_DRAW_LIKE', campaign.id);
  await persistStore(store);

  return res.status(201).json({
    ok: true,
    entered: true,
    campaign: serializeCampaign(campaign, actor.userId),
  });
});

app.post('/api/hackathon/campaign/draw-winner', async (req, res) => {
  await syncStoreFromCloud(true);
  const campaign = ensureHackathonCampaign(store);
  const actor = extractBearerSession(req);
  if (!actor) {
    return res.status(401).json({ error: 'Authentication required to trigger server-side prize draw.' });
  }
  const canDraw =
    ['college_admin', 'hod', 'admin', 'principal', 'super_admin'].includes(actor.role) ||
    actor.userId === campaign.hostUserId;
  if (!canDraw) {
    return res.status(403).json({
      error: 'Only a verified College Admin or Buildathon Host can draw the official winner server-side.',
    });
  }
  if (!campaign.likedEntries || campaign.likedEntries.length === 0) {
    return res.status(400).json({ error: 'No verified prize draw entries yet.' });
  }

  const allowRedraw = Boolean(req.body?.redraw);
  if (campaign.winner && !allowRedraw) {
    return res.json({
      ok: true,
      alreadyDrawn: true,
      winner: campaign.winner,
      campaign: serializeCampaign(campaign, actor.userId),
    });
  }

  const pool = campaign.likedEntries;
  const winningIndex = crypto.randomInt(0, pool.length);
  const selected = pool[winningIndex];
  const winnerRecord = {
    drawId: `draw-${crypto.randomUUID().slice(0, 8)}`,
    userId: selected.userId,
    fullName: selected.fullName,
    handle: selected.handle,
    collegeId: selected.collegeId,
    pickedAt: new Date().toISOString(),
    pickedBy: actor.fullName,
    entryCountAtDraw: pool.length,
    method: 'server-csprng-randomInt',
  };

  campaign.winner = winnerRecord;
  campaign.drawHistory = [winnerRecord, ...(campaign.drawHistory || [])].slice(0, 10);
  recordAudit(actor.collegeId, actor.fullName, actor.role, 'HACKATHON_WINNER_DRAWN', selected.fullName);
  await persistStore(store);

  return res.json({
    ok: true,
    winner: winnerRecord,
    campaign: serializeCampaign(campaign, actor.userId),
  });
});

app.post('/api/hackathon/campaign/hub/join', async (req, res) => {
  await syncStoreFromCloud(false);
  const campaign = ensureHackathonCampaign(store);
  const actor = extractBearerSession(req);
  const memberId = actor?.userId || String(req.body?.userId || '').trim();
  if (!memberId) {
    return res.status(400).json({ error: 'Missing member identifier.' });
  }

  const currentlyJoined = campaign.hubMemberIds.includes(memberId);
  const requestedAction = req.body?.action === 'join' || req.body?.action === 'leave' ? req.body.action : 'toggle';
  let joined = currentlyJoined;
  if (requestedAction === 'join' && !currentlyJoined) {
    campaign.hubMemberIds.push(memberId);
    joined = true;
  } else if (requestedAction === 'leave' && currentlyJoined) {
    campaign.hubMemberIds = campaign.hubMemberIds.filter((id) => id !== memberId);
    joined = false;
  } else if (requestedAction === 'toggle') {
    if (currentlyJoined) {
      campaign.hubMemberIds = campaign.hubMemberIds.filter((id) => id !== memberId);
      joined = false;
    } else {
      campaign.hubMemberIds.push(memberId);
      joined = true;
    }
  }
  campaign.hubMemberIds = Array.from(new Set(campaign.hubMemberIds));

  await persistStore(store);
  return res.json({
    ok: true,
    joined,
    memberCount: campaign.hubMemberIds.length,
    campaign: serializeCampaign(campaign, memberId),
  });
});

app.post('/api/hackathon/campaign/connect', async (req, res) => {
  await syncStoreFromCloud(false);
  const campaign = ensureHackathonCampaign(store);
  const actor = extractBearerSession(req);
  const action = String(req.body?.action || 'send').trim();
  const fromUserId = sanitizeTextInput(actor?.userId || req.body?.fromUserId, 64);
  const fromName = sanitizeTextInput(actor?.fullName || req.body?.fromName || 'Verified Student', 80);
  const targetUserId = sanitizeTextInput(req.body?.targetUserId, 64);
  const targetName = sanitizeTextInput(req.body?.targetName || 'Campus Peer', 80);
  const note = sanitizeTextInput(req.body?.note, 280);

  if (action === 'withdraw') {
    if (!fromUserId || !targetUserId) {
      return res.status(400).json({ error: 'fromUserId and targetUserId are required.' });
    }
    campaign.connectRequests = campaign.connectRequests.filter(
      (r) => !(r.fromUserId === fromUserId && r.targetUserId === targetUserId)
    );
    await persistStore(store);
    return res.json({
      ok: true,
      withdrawn: true,
      campaign: serializeCampaign(campaign, fromUserId),
    });
  }

  if (action === 'accept') {
    const requestId = sanitizeTextInput(req.body?.requestId, 80);
    const acceptorId = actor?.userId || targetUserId;
    const senderUserId = sanitizeTextInput(req.body?.fromUserId, 64);
    const match = campaign.connectRequests.find(
      (r) =>
        (requestId && r.id === requestId && (!acceptorId || r.targetUserId === acceptorId)) ||
        (senderUserId && r.fromUserId === senderUserId && (!acceptorId || r.targetUserId === acceptorId))
    );
    if (!match) {
      return res.status(404).json({ error: 'Connect request not found.' });
    }
    match.status = 'accepted';
    await persistStore(store);
    return res.json({
      ok: true,
      accepted: true,
      request: match,
      campaign: serializeCampaign(campaign, acceptorId || senderUserId),
    });
  }

  if (!fromUserId || !targetUserId) {
    return res.status(400).json({ error: 'fromUserId and targetUserId are required.' });
  }
  if (fromUserId === targetUserId) {
    return res.status(400).json({ error: 'Cannot send a connect request to yourself.' });
  }

  const existing = campaign.connectRequests.find(
    (r) => r.fromUserId === fromUserId && r.targetUserId === targetUserId
  );
  if (existing) {
    return res.json({
      ok: true,
      alreadyRequested: true,
      request: existing,
      campaign: serializeCampaign(campaign, fromUserId),
    });
  }

  const newReq = {
    id: `creq-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    fromUserId,
    fromName,
    targetUserId,
    targetName,
    note: note || `Wants to collaborate on ${campaign.title}!`,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  campaign.connectRequests.unshift(newReq);
  await persistStore(store);

  return res.status(201).json({
    ok: true,
    request: newReq,
    campaign: serializeCampaign(campaign, fromUserId),
  });
});

app.post('/api/hackathon/campaign/invites', async (req, res) => {
  await syncStoreFromCloud(false);
  const campaign = ensureHackathonCampaign(store);
  const actor = extractBearerSession(req);
  const senderId = sanitizeTextInput(actor?.userId || req.body?.senderId, 64);
  const senderName = sanitizeTextInput(actor?.fullName || req.body?.senderName || 'Student Builder', 80);
  const senderCollege = sanitizeTextInput(req.body?.senderCollege || 'CAMPUS', 24);
  const recipientId = sanitizeTextInput(req.body?.recipientId || 'usr-all', 64);
  const recipientName = sanitizeTextInput(req.body?.recipientName || 'Open Squad Invite', 80);
  const roleOffered = sanitizeTextInput(req.body?.roleOffered || 'Full-Stack / AI Teammate', 80);
  const message = sanitizeTextInput(req.body?.message, 400);

  if (!senderId || !message) {
    return res.status(400).json({ error: 'Sender and invite message are required.' });
  }

  const newInvite = {
    id: `tinv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    senderId,
    senderName,
    senderCollege,
    recipientId,
    recipientName,
    roleOffered,
    message,
    replies: [],
    createdAt: new Date().toISOString(),
  };
  campaign.teamInvites.unshift(newInvite);
  campaign.teamInvites = campaign.teamInvites.slice(0, 60);
  await persistStore(store);

  return res.status(201).json({
    ok: true,
    invite: newInvite,
    campaign: serializeCampaign(campaign, senderId),
  });
});

app.post('/api/hackathon/campaign/invites/:inviteId/reply', async (req, res) => {
  await syncStoreFromCloud(false);
  const campaign = ensureHackathonCampaign(store);
  const actor = extractBearerSession(req);
  const inviteId = sanitizeTextInput(req.params.inviteId, 80);
  const text = sanitizeTextInput(req.body?.text, 320);
  const isQuickReply = Boolean(req.body?.isQuickReply);
  const authorId = sanitizeTextInput(actor?.userId || req.body?.authorId, 64);
  const authorName = sanitizeTextInput(actor?.fullName || req.body?.authorName || 'Student Peer', 80);

  if (!text || !authorId) {
    return res.status(400).json({ error: 'Reply text and authorId are required.' });
  }

  const invite = campaign.teamInvites.find((inv) => inv.id === inviteId);
  if (!invite) {
    return res.status(404).json({ error: 'Team invite not found.' });
  }

  const reply = {
    id: `trep-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    authorId,
    authorName,
    text,
    isQuickReply,
    createdAt: new Date().toISOString(),
  };
  invite.replies = [...(invite.replies || []), reply];
  await persistStore(store);

  return res.status(201).json({
    ok: true,
    reply,
    invite,
    campaign: serializeCampaign(campaign, authorId),
  });
});

// Durable Full-Website State Sync with lightweight version delta checks
app.get('/api/state', async (req, res) => {
  await syncStoreFromCloud(false);
  const campaign = ensureHackathonCampaign(store);
  const actor = extractBearerSession(req);
  const viewerId = actor?.userId || (typeof req.query?.viewerId === 'string' ? req.query.viewerId : null);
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
    hackathonCampaign: serializeCampaign(campaign, viewerId),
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
  const session = extractBearerSession(req);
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
    process.stdout.write(`CampusVerse Secure API running on http://${host}:${PORT}\n`);
  });
}
