import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

const testDbPath = path.join(os.tmpdir(), `campusverse-test-${Date.now()}.json`);
process.env.CAMPUSVERSE_DB_PATH = testDbPath;

const {
  app,
  hashPassword,
  normalizePhone,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} = await import('../server/index.js');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  try {
    fs.unlinkSync(testDbPath);
  } catch {
    // ignore
  }
});

describe('CampusVerse Security & Crypto', () => {
  it('hashes and verifies passwords with per-user scrypt salts', () => {
    const h1 = hashPassword('Campus@2026');
    const h2 = hashPassword('Campus@2026');
    assert.notEqual(h1, h2);
    assert.equal(verifyPassword('Campus@2026', h1), true);
    assert.equal(verifyPassword('WrongPass', h1), false);
  });

  it('signs and verifies session tokens and rejects tampered tokens', () => {
    const token = signSessionToken({ userId: 'usr-1', role: 'student', collegeId: 'col-horizon' });
    const parsed = verifySessionToken(token);
    assert.equal(parsed?.userId, 'usr-1');
    assert.equal(verifySessionToken(`${token}tamper`), null);
  });

  it('normalizes formatted phone numbers cleanly', () => {
    assert.equal(normalizePhone('+91 98765-43210'), '9876543210');
  });
});

describe('Auth, Tenant Isolation & AI API Integration', () => {
  it('logs in via phone + password and excludes passwordHash and ID docs', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9876543210', password: 'Campus@123' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token);
    assert.equal(data.user.userId, 'usr-aarav');
    assert.equal(data.user.passwordHash, undefined);
    assert.equal(data.user.idFrontDataUrl, undefined);

    const sessRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: `Bearer ${data.token}` },
    });
    assert.equal(sessRes.status, 200);
  });

  it('registers a verified student with OTP + selfie + ID front/back and blocks cross-college admin review', async () => {
    const uniquePhone = `99${String(Date.now()).slice(-8)}`;
    const otpRes = await fetch(`${baseUrl}/api/auth/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: uniquePhone }),
    });
    assert.equal(otpRes.status, 200);
    const { demoOtp } = await otpRes.json();

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: uniquePhone,
        otp: demoOtp,
        password: 'MySecretPassword1!',
        fullName: 'Test Student',
        collegeId: 'col-horizon',
        department: 'CSE',
        degree: 'B.Tech',
        academicYear: '2nd Year',
        section: 'A',
        rollNumber: 'NITH25TEST1',
        selfieDataUrl: 'data:image/jpeg;base64,testselfie',
        idFrontDataUrl: 'data:image/jpeg;base64,testfront',
        idBackDataUrl: 'data:image/jpeg;base64,testback',
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.equal(regData.user.verificationStatus, 'pending_verification');
    assert.equal(regData.user.selfieDataUrl, undefined);

    // Forged unauthenticated admin review must fail with 401
    const unauthReview = await fetch(`${baseUrl}/api/admin/verifications/${regData.user.userId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'approved',
        actorRole: 'college_admin',
        actorCollegeId: 'col-horizon',
      }),
    });
    assert.equal(unauthReview.status, 401);

    // Log in as Student -> must fail with 403
    const stuLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9876543210', password: 'Campus@123' }),
    });
    const stuLogin = await stuLoginRes.json();
    const stuReview = await fetch(`${baseUrl}/api/admin/verifications/${regData.user.userId}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${stuLogin.token}`,
      },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(stuReview.status, 403);

    // Log in as Rathinam College Admin (col-rathinam) -> cross-college review on col-horizon student must fail with 403
    const rathinamLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9876500101', password: process.env.RATHINAM_ADMIN_PASS || 'Rathinam@2026' }),
    });
    assert.equal(rathinamLoginRes.status, 200);
    const rathinamLogin = await rathinamLoginRes.json();
    assert.equal(rathinamLogin.user.collegeId, 'col-rathinam');

    const crossReview = await fetch(`${baseUrl}/api/admin/verifications/${regData.user.userId}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${rathinamLogin.token}`,
      },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(crossReview.status, 403);

    // Same-college admin (col-horizon) succeeds with Bearer token
    const horizonAdminRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9876500001', password: 'Admin@123' }),
    });
    assert.equal(horizonAdminRes.status, 200);
    const horizonAdmin = await horizonAdminRes.json();

    const validReview = await fetch(`${baseUrl}/api/admin/verifications/${regData.user.userId}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${horizonAdmin.token}`,
      },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(validReview.status, 200);

    // Student changes password and verifies login with the new password
    const badChange = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
      },
      body: JSON.stringify({ currentPassword: 'WrongPassword', newPassword: 'UpdatedCampus@99' }),
    });
    assert.equal(badChange.status, 401);

    const goodChange = await fetch(`${baseUrl}/api/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regData.token}`,
      },
      body: JSON.stringify({ currentPassword: 'MySecretPassword1!', newPassword: 'UpdatedCampus@99' }),
    });
    assert.equal(goodChange.status, 200);

    const oldPassLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: uniquePhone, password: 'MySecretPassword1!' }),
    });
    assert.equal(oldPassLogin.status, 401);

    const newPassLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: uniquePhone, password: 'UpdatedCampus@99' }),
    });
    assert.equal(newPassLogin.status, 200);
  });

  it('rejects empty Gemini prompt and handles valid prompt gracefully', async () => {
    const badRes = await fetch(`${baseUrl}/api/ai/assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: '   ' }),
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/ai/assist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'hackathon_problem', prompt: 'Campus waste sorting IoT bin' }),
    });
    assert.equal(okRes.status, 200);
    const okData = await okRes.json();
    assert.equal(okData.isAiGenerated, true);
    assert.ok(okData.reply.length > 20);
  });

  it('persists full workspace state snapshot and restricts /api/admin/overview to authenticated admins', async () => {
    const putRes = await fetch(`${baseUrl}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ snapshot: { testFlag: 'persisted-v1', postsCount: 4 } }),
    });
    assert.equal(putRes.status, 200);

    const getRes = await fetch(`${baseUrl}/api/state`);
    assert.equal(getRes.status, 200);
    const stateData = await getRes.json();
    assert.equal(stateData.snapshot?.testFlag, 'persisted-v1');
    assert.ok(Array.isArray(stateData.registeredMembers));
    assert.ok(stateData.registeredMembers.some((m) => m.fullName === 'Test Student'));
    assert.ok(stateData.registeredMembers.every((m) => m.passwordHash === undefined));

    const msgRes = await fetch(`${baseUrl}/api/chat/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId: 'th-1', senderId: 'usr-aarav', body: 'Hello from Phone A!' }),
    });
    assert.equal(msgRes.status, 201);

    const afterMsgState = await (await fetch(`${baseUrl}/api/state`)).json();
    assert.ok(afterMsgState.snapshot?.messages?.some((m) => m.body === 'Hello from Phone A!'));

    // Forged unauthenticated query string must fail with 401
    const unauthAdmin = await fetch(`${baseUrl}/api/admin/overview?role=college_admin&collegeId=col-horizon`);
    assert.equal(unauthAdmin.status, 401);

    // Non-admin student token must fail with 403
    const stuLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9876543210', password: 'Campus@123' }),
    });
    const stuLogin = await stuLoginRes.json();
    const forbiddenAdmin = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${stuLogin.token}` },
    });
    assert.equal(forbiddenAdmin.status, 403);

    // Authenticated Rathinam Admin receives only col-rathinam accounts
    const rathinamAdminRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9876500101', password: process.env.RATHINAM_ADMIN_PASS || 'Rathinam@2026' }),
    });
    const rathinamAdmin = await rathinamAdminRes.json();
    const okAdmin = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${rathinamAdmin.token}` },
    });
    assert.equal(okAdmin.status, 200);
    const adminData = await okAdmin.json();
    assert.ok(Array.isArray(adminData.accounts));
    assert.ok(adminData.accounts.some((a) => a.collegeId === 'col-rathinam'));
    assert.ok(adminData.accounts.every((a) => a.collegeId === 'col-rathinam'));
  });
});
