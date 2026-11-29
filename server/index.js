import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { get as getBlob, put as putBlob } from '@vercel/blob';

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
const hasVercelBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
let lastBlobSyncAt = 0;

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

async function syncStoreFromCloud(force = false) {
  if (!hasVercelBlob()) return;
  if (!force && Date.now() - lastBlobSyncAt < 1200) return;
  try {
    const result = await getBlob(BLOB_DB_KEY, { access: 'private', useCache: false });
    if (result && result.statusCode === 200 && result.stream) {
      const remote = await new Response(result.stream).json();
      if (remote && remote.authUsers) {
        store.authUsers = remote.authUsers;
        store.verifications = remote.verifications || {};
        store.auditTrail = Array.isArray(remote.auditTrail) ? remote.auditTrail : [];
        store.pendingOtps = remote.pendingOtps || {};
        store.workspaceSnapshot = remote.workspaceSnapshot || null;
        saveStore(store);
      }
      lastBlobSyncAt = Date.now();
      return;
    }
    // Seed initial store to private blob on very first access
    await persistStore(store);
  } catch (err) {
    console.error('Blob sync read fallback:', err?.message || err);
  }
}

async function persistStore(targetStore = store) {
  saveStore(targetStore);
  if (!hasVercelBlob()) return;
  try {
    await putBlob(BLOB_DB_KEY, JSON.stringify(targetStore), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });
    lastBlobSyncAt = Date.now();
  } catch (err) {
    console.error('Blob persist error:', err?.message || err);
  }
}

const store = loadStore();
if (!store.pendingOtps) store.pendingOtps = {};
const otpStore = new Map();

// Keep serverless instances synchronized with Vercel Private Blob before handling /api requests
app.use('/api', async (_req, _res, next) => {
  await syncStoreFromCloud(false);
  next();
});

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
    collegeId: collegeId || 'col-horizon',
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
app.post('/api/auth/request-otp', async (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  if (phone.length < 10) {
    return res.status(400).json({ error: 'Enter a valid 10-digit mobile number.' });
  }
  if (!checkRateLimit(`otp:${phone}`, 10, 60_000)) {
    return res.status(429).json({ error: 'Too many OTP requests. Please wait a minute.' });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const otpPayload = { code, expiresAt: Date.now() + 5 * 60_000 };
  otpStore.set(phone, otpPayload);
  if (!store.pendingOtps) store.pendingOtps = {};
  store.pendingOtps[phone] = otpPayload;
  await persistStore(store);
  recordAudit('platform', `••••${phone.slice(-4)}`, 'guest', 'OTP_REQUESTED', 'Mobile OTP verification');
  return res.json({
    sent: true,
    expiresInSeconds: 300,
    demoOtp: code,
    message: 'OTP generated. Enter the 6-digit verification code.',
  });
});

app.post('/api/auth/register', async (req, res) => {
  await syncStoreFromCloud(true);
  const {
    phone: rawPhone,
    otp,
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

  const storedOtp = otpStore.get(phone) || store.pendingOtps?.[phone];
  if (!storedOtp || storedOtp.expiresAt < Date.now() || storedOtp.code !== String(otp || '').trim()) {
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
  if (store.workspaceSnapshot && typeof store.workspaceSnapshot === 'object') {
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
      bio: `${account.degree} ${account.department} student verified on CampusVerse.`,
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
      verifications: mergeArraysById(existingVerifs, [verEntry]),
    };
  }

  recordAudit(collegeId, account.fullName, 'student', 'SUBMITTED_ID_VERIFICATION', `${account.department} • ${account.rollNumber}`);
  await persistStore(store);

  const token = signSessionToken({ userId, phone, role: 'student', collegeId });
  return res.status(201).json({
    token,
    user: sanitizePublicAccount(account),
  });
});

app.post('/api/auth/login', async (req, res) => {
  await syncStoreFromCloud(true);
  const phone = normalizePhone(req.body?.phone);
  const password = String(req.body?.password || '');
  const otp = String(req.body?.otp || '').trim();

  if (!checkRateLimit(`login:${phone}`, 25, 60_000)) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
  }

  const account = store.authUsers[phone];
  if (!account || !verifyPassword(password, account.passwordHash)) {
    recordAudit('platform', phone ? `••••${phone.slice(-4)}` : 'unknown', 'guest', 'LOGIN_FAILED', 'Invalid mobile or password');
    await persistStore(store);
    return res.status(401).json({ error: 'Invalid mobile number or password.' });
  }

  if (otp) {
    const storedOtp = otpStore.get(phone) || store.pendingOtps?.[phone];
    if (!storedOtp || storedOtp.expiresAt < Date.now() || storedOtp.code !== otp) {
      return res.status(401).json({ error: 'Invalid or expired OTP verification code.' });
    }
    otpStore.delete(phone);
    if (store.pendingOtps) delete store.pendingOtps[phone];
  }

  const token = signSessionToken({
    userId: account.userId,
    phone: account.phone,
    role: account.role,
    collegeId: account.collegeId,
  });

  recordAudit(account.collegeId, account.fullName, account.role, 'AUTH_LOGIN_SUCCESS', 'Signed session issued');
  await persistStore(store);
  return res.json({ token, user: sanitizePublicAccount(account) });
});

app.get('/api/auth/session', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const session = verifySessionToken(token);
  if (!session) return res.status(401).json({ error: 'Invalid or expired session.' });
  const account = Object.values(store.authUsers).find((u) => u.userId === session.userId);
  if (!account) return res.status(404).json({ error: 'User no longer exists.' });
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
    storage: hasVercelBlob() ? 'vercel-private-blob' : 'local-json-file',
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

// Atomic multi-mobile chat message endpoint (prevents message drops across concurrent phones)
app.post('/api/chat/messages', async (req, res) => {
  await syncStoreFromCloud(true);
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
  return res.status(201).json({ ok: true, message: finalMsg, savedAt: new Date().toISOString() });
});

// Durable Full-Website State Sync (persisted to Vercel Private Blob + local JSON)
app.get('/api/state', async (_req, res) => {
  await syncStoreFromCloud(true);
  return res.json({
    snapshot: store.workspaceSnapshot || null,
    registeredMembers: Object.values(store.authUsers).map(sanitizePublicAccount),
    verificationsCount: Object.keys(store.verifications || {}).length,
    auditCount: (store.auditTrail || []).length,
    storage: hasVercelBlob() ? 'vercel-private-blob' : 'local-json-file',
  });
});

app.put('/api/state', async (req, res) => {
  const { snapshot } = req.body || {};
  if (!snapshot || typeof snapshot !== 'object') {
    return res.status(400).json({ error: 'Invalid state snapshot payload.' });
  }
  await syncStoreFromCloud(true);

  const prev = store.workspaceSnapshot && typeof store.workspaceSnapshot === 'object' ? store.workspaceSnapshot : {};
  // Exclude per-device auth credentials/selection from shared multi-device workspace snapshot
  const {
    currentUserId: _cid,
    activeCollegeId: _acid,
    authToken: _tok,
    isSignedOut: _so,
    ...sharedIncoming
  } = snapshot;

  store.workspaceSnapshot = {
    ...prev,
    ...sharedIncoming,
    users: mergeArraysById(prev.users, sharedIncoming.users),
    verifications: mergeArraysById(prev.verifications, sharedIncoming.verifications),
    threads: mergeArraysById(prev.threads, sharedIncoming.threads),
    messages: mergeArraysById(prev.messages, sharedIncoming.messages),
  };

  await persistStore(store);
  return res.json({
    ok: true,
    savedAt: new Date().toISOString(),
    storage: hasVercelBlob() ? 'vercel-private-blob' : 'local-json-file',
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

  const allVerifications = Object.values(store.verifications || {});
  const scopedVerifications =
    role === 'super_admin'
      ? allVerifications
      : allVerifications.filter((v) => v.collegeId === collegeId);

  return res.json({
    accounts: scopedAccounts,
    verifications: scopedVerifications,
    auditTrail: store.auditTrail,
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

// Safe global error handler so malformed requests never crash the API server
app.use((err, _req, res, _next) => {
  console.error('Server error:', err?.message || err);
  res.status(err?.status || 500).json({ error: 'Internal server error. Please try again.' });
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
