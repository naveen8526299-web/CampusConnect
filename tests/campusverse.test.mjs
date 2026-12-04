import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

const testDbPath = path.join(os.tmpdir(), `campusverse-test-${Date.now()}.json`);
process.env.CAMPUSVERSE_DB_PATH = testDbPath;

const {
  ALLOWED_RESET_ORIGINS,
  app,
  getLatestResetTokenForTests,
  hashPassword,
  normalizePhone,
  signSessionToken,
  validatePasswordStrength,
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
    const { demoOtp, otpToken } = await otpRes.json();
    assert.ok(otpToken);

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: uniquePhone,
        otp: demoOtp,
        otpToken,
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

    // Verify newly registered student can immediately log in again with SAME mobile (even +91 formatted) & password
    const reloginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: `+91 ${uniquePhone}`, password: 'MySecretPassword1!' }),
    });
    assert.equal(reloginRes.status, 200);
    const reloginData = await reloginRes.json();
    assert.equal(reloginData.user.userId, regData.user.userId);
    assert.equal(reloginData.user.fullName, 'Test Student');

    const sessAfterReg = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: `Bearer ${reloginData.token}` },
    });
    assert.equal(sessAfterReg.status, 200);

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

    // Verify Admin overview receives student's FULL selfie + ID Front/Back docs while public /api/state hides raw IDs
    const horizonOverviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${horizonAdmin.token}` },
    });
    assert.equal(horizonOverviewRes.status, 200);
    const horizonOverview = await horizonOverviewRes.json();
    const submittedDoc = horizonOverview.verifications.find((v) => v.userId === regData.user.userId);
    assert.ok(submittedDoc);
    assert.equal(submittedDoc.selfieDataUrl, 'data:image/jpeg;base64,testselfie');
    assert.equal(submittedDoc.idFrontDataUrl, 'data:image/jpeg;base64,testfront');
    assert.equal(submittedDoc.idBackDataUrl, 'data:image/jpeg;base64,testback');

    const publicStateAfterReg = await (await fetch(`${baseUrl}/api/state`)).json();
    assert.ok(publicStateAfterReg.snapshot.users.some((u) => u.id === regData.user.userId));
    const publicVerif = publicStateAfterReg.snapshot.verifications.find((v) => v.userId === regData.user.userId);
    assert.ok(publicVerif);
    assert.equal(publicVerif.idFrontDataUrl, undefined);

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

    // Public /api/state excludes heavy idFrontDataUrl/idBackDataUrl docs & supports versioned delta check
    assert.ok(typeof stateData.version === 'number');
    const latestState = await (await fetch(`${baseUrl}/api/state`)).json();
    const unchangedRes = await fetch(`${baseUrl}/api/state?since=${latestState.version}`);
    const unchangedData = await unchangedRes.json();
    assert.equal(unchangedData.unchanged, true);

    // Concurrent PUT /api/state merges posts & stories by ID instead of overwriting
    await fetch(`${baseUrl}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        snapshot: {
          posts: [{ id: 'post-phone-a', caption: 'Post from Phone A', comments: [], likes: 1 }],
          stories: [{ id: 'st-phone-a', title: 'Story A' }],
        },
      }),
    });
    await fetch(`${baseUrl}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        snapshot: {
          posts: [{ id: 'post-phone-b', caption: 'Post from Phone B', comments: [], likes: 2 }],
          stories: [{ id: 'st-phone-b', title: 'Story B' }],
        },
      }),
    });
    const mergedState = await (await fetch(`${baseUrl}/api/state`)).json();
    assert.ok(mergedState.snapshot.posts.some((p) => p.id === 'post-phone-a'));
    assert.ok(mergedState.snapshot.posts.some((p) => p.id === 'post-phone-b'));
    assert.ok(mergedState.snapshot.stories.some((s) => s.id === 'st-phone-a'));
    assert.ok(mergedState.snapshot.stories.some((s) => s.id === 'st-phone-b'));

    // Atomic thread creation endpoint works cleanly
    const thRes = await fetch(`${baseUrl}/api/chat/threads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        thread: {
          id: 'th-test-sync',
          type: 'direct',
          title: 'Rathinam Peer DM',
          participantIds: ['usr-aarav', 'usr-maya'],
        },
      }),
    });
    assert.equal(thRes.status, 201);
  });
});

describe('Hackathon Campaign, Verified Prize Draw, Hub & Team Invites', () => {
  it('enforces one prize-draw like per verified user, picks winner server-side, and persists hub/connect/invites', async () => {
    const initialRes = await fetch(`${baseUrl}/api/hackathon/campaign`);
    assert.equal(initialRes.status, 200);
    const { campaign: initialCampaign } = await initialRes.json();
    assert.ok(initialCampaign.endDateIso);
    assert.match(initialCampaign.alertBanner, /Hackathon alert/i);

    // Unauthenticated like must fail with 401
    const unauthLike = await fetch(`${baseUrl}/api/hackathon/campaign/like`, {
      method: 'POST',
    });
    assert.equal(unauthLike.status, 401);

    // Pending (unverified) newly registered student cannot enter prize draw (403)
    const pendingPhone = `98${String(Date.now()).slice(-8)}`;
    const otpData = await (
      await fetch(`${baseUrl}/api/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: pendingPhone }),
      })
    ).json();
    const pendingReg = await (
      await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: pendingPhone,
          otp: otpData.demoOtp,
          otpToken: otpData.otpToken,
          password: 'PendingUser1!',
          fullName: 'Pending Builder',
          collegeId: 'col-horizon',
          department: 'CSE',
          degree: 'B.Tech',
          academicYear: '2nd Year',
          section: 'B',
          rollNumber: 'NITH26PEND1',
          selfieDataUrl: 'data:image/jpeg;base64,s',
          idFrontDataUrl: 'data:image/jpeg;base64,f',
          idBackDataUrl: 'data:image/jpeg;base64,b',
        }),
      })
    ).json();

    const pendingLikeRes = await fetch(`${baseUrl}/api/hackathon/campaign/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${pendingReg.token}` },
    });
    assert.equal(pendingLikeRes.status, 403);

    // Approved verified student enters prize draw once (201), duplicate blocked (409)
    const verifiedLogin = await (
      await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '9876543210', password: 'Campus@123' }),
      })
    ).json();

    const firstLikeRes = await fetch(`${baseUrl}/api/hackathon/campaign/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${verifiedLogin.token}` },
    });
    assert.equal(firstLikeRes.status, 201);
    const firstLikeData = await firstLikeRes.json();
    assert.equal(firstLikeData.campaign.likedByMe, true);
    assert.equal(firstLikeData.campaign.likesCount, initialCampaign.likesCount + 1);

    const dupLikeRes = await fetch(`${baseUrl}/api/hackathon/campaign/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${verifiedLogin.token}` },
    });
    assert.equal(dupLikeRes.status, 409);
    const dupLikeData = await dupLikeRes.json();
    assert.equal(dupLikeData.alreadyEntered, true);
    assert.equal(dupLikeData.campaign.likesCount, initialCampaign.likesCount + 1);

    // Non-host non-admin cannot draw winner (403)
    const unauthDraw = await fetch(`${baseUrl}/api/hackathon/campaign/draw-winner`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pendingReg.token}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(unauthDraw.status, 403);

    // Admin picks winner strictly server-side
    const adminLogin = await (
      await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '9876500001', password: 'Admin@123' }),
      })
    ).json();
    const drawRes = await fetch(`${baseUrl}/api/hackathon/campaign/draw-winner`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminLogin.token}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(drawRes.status, 200);
    const drawData = await drawRes.json();
    assert.ok(drawData.winner?.userId);
    assert.equal(drawData.winner.method, 'server-csprng-randomInt');
    assert.ok(
      drawData.campaign.likedEntries.some((entry) => entry.userId === drawData.winner.userId)
    );

    // Join hub updates live member count in DB
    const joinRes = await fetch(`${baseUrl}/api/hackathon/campaign/hub/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${verifiedLogin.token}`,
      },
      body: JSON.stringify({ action: 'join' }),
    });
    assert.equal(joinRes.status, 200);
    const joinData = await joinRes.json();
    assert.equal(joinData.joined, true);
    assert.ok(joinData.campaign.hubMemberIds.includes('usr-aarav'));

    // Connect request send, withdraw, and accept persist cleanly
    const connectRes = await fetch(`${baseUrl}/api/hackathon/campaign/connect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${verifiedLogin.token}`,
      },
      body: JSON.stringify({
        targetUserId: 'usr-maya',
        targetName: 'Maya Deshmukh',
        note: 'Excited to build together!',
      }),
    });
    assert.equal(connectRes.status, 201);

    const withdrawRes = await fetch(`${baseUrl}/api/hackathon/campaign/connect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${verifiedLogin.token}`,
      },
      body: JSON.stringify({
        action: 'withdraw',
        targetUserId: 'usr-maya',
      }),
    });
    assert.equal(withdrawRes.status, 200);
    const withdrawData = await withdrawRes.json();
    assert.equal(withdrawData.withdrawn, true);

    const acceptRes = await fetch(`${baseUrl}/api/hackathon/campaign/connect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${verifiedLogin.token}`,
      },
      body: JSON.stringify({
        action: 'accept',
        fromUserId: 'usr-maya',
        targetUserId: 'usr-aarav',
      }),
    });
    assert.equal(acceptRes.status, 200);
    const acceptData = await acceptRes.json();
    assert.equal(acceptData.accepted, true);

    // Optional session bootstrap returns 200 authenticated:false cleanly (zero DevTools 401 noise)
    const optSess = await fetch(`${baseUrl}/api/auth/session?optional=1`);
    assert.equal(optSess.status, 200);
    const optData = await optSess.json();
    assert.equal(optData.authenticated, false);

    const inviteRes = await fetch(`${baseUrl}/api/hackathon/campaign/invites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${verifiedLogin.token}`,
      },
      body: JSON.stringify({
        recipientId: 'usr-all',
        recipientName: 'Open Squad Invite',
        roleOffered: 'AI Engineer',
        message: 'Looking for an ML partner for Track 1!',
      }),
    });
    assert.equal(inviteRes.status, 201);
    const { invite } = await inviteRes.json();

    const replyRes = await fetch(
      `${baseUrl}/api/hackathon/campaign/invites/${encodeURIComponent(invite.id)}/reply`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId: 'usr-maya',
          authorName: 'Maya Deshmukh',
          text: "I'm in! Let's team up",
          isQuickReply: true,
        }),
      }
    );
    assert.equal(replyRes.status, 201);
    const replyData = await replyRes.json();
    assert.equal(replyData.invite.replies.length, 1);
    assert.equal(replyData.invite.replies[0].isQuickReply, true);
  });
});

describe('Email Signup, HttpOnly Cookie Sessions, Rate Limit & Password Reset', () => {
  it('enforces password strength rules and configures both reset redirect URLs', () => {
    assert.ok(validatePasswordStrength('short1A'));
    assert.ok(validatePasswordStrength('alllowercase1!'));
    assert.equal(validatePasswordStrength('StrongPass1!'), null);
    assert.ok(ALLOWED_RESET_ORIGINS.includes('http://localhost:5173'));
    assert.ok(ALLOWED_RESET_ORIGINS.includes('https://campusverse-five.vercel.app'));
  });

  it('registers via email, sets HttpOnly cookie, handles Remember Me & logout, and executes single-use hashed password reset', async () => {
    const email = `priya.${Date.now()}@rathinam.edu`;
    const initialPass = 'CampusBuild1!';
    const nextPass = 'CampusReset2@';

    // Standard email signup sets HttpOnly session cookie
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        signupMode: 'standard',
        email,
        fullName: 'Priya Nair',
        collegeId: 'col-rathinam',
        department: 'CSE',
        password: initialPass,
        rememberMe: true,
      }),
    });
    assert.equal(regRes.status, 201);
    const regCookie = regRes.headers.get('set-cookie') || '';
    assert.match(regCookie, /campusverse_sid=/);
    assert.match(regCookie, /HttpOnly/i);
    assert.match(regCookie, /Max-Age=2592000/i);

    const regCookiePair = regCookie.split(';')[0];

    // Wrong password rejected (401)
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: email, password: 'WrongPassword99!' }),
    });
    assert.equal(badLogin.status, 401);

    // Cookie authenticates /api/auth/session cleanly
    const sessRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Cookie: regCookiePair },
    });
    assert.equal(sessRes.status, 200);
    const sessData = await sessRes.json();
    assert.equal(sessData.user.email, email);

    // Logout clears cookie cleanly
    const outRes = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
    assert.equal(outRes.status, 200);
    assert.match(outRes.headers.get('set-cookie') || '', /Max-Age=0/i);

    // Non-existent email returns identical neutral response as existing email (zero enumeration)
    const missingForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'does.not.exist@rathinam.edu',
        redirectOrigin: 'https://evil.example',
      }),
    });
    assert.equal(missingForgot.status, 200);
    const missingJson = await missingForgot.json();
    assert.equal(missingJson.message, 'If an account exists, we sent a reset link.');

    // Existing email returns identical message and falls back untrusted origin safely
    const validForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        redirectOrigin: 'https://campusverse-five.vercel.app',
      }),
    });
    assert.equal(validForgot.status, 200);
    const validJson = await validForgot.json();
    assert.equal(validJson.message, missingJson.message);

    const preview = getLatestResetTokenForTests(email);
    assert.ok(preview?.rawToken);
    assert.ok(preview.resetUrl.startsWith('https://campusverse-five.vercel.app/reset-password?token='));

    // Disk store holds only SHA-256 token hash, never raw token or plaintext password
    const savedDisk = JSON.parse(fs.readFileSync(testDbPath, 'utf8'));
    const diskText = JSON.stringify(savedDisk);
    assert.equal(diskText.includes(preview.rawToken), false);
    assert.equal(diskText.includes(initialPass), false);
    assert.ok(savedDisk.passwordResetTokens[preview.tokenHash]);

    // Validate invalid & valid reset tokens
    const invalidVal = await fetch(`${baseUrl}/api/auth/reset-password/validate?token=badtoken1234567890`);
    assert.equal(invalidVal.status, 400);
    const goodVal = await fetch(
      `${baseUrl}/api/auth/reset-password/validate?token=${encodeURIComponent(preview.rawToken)}`
    );
    assert.equal(goodVal.status, 200);

    // Complete password reset
    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: preview.rawToken, newPassword: nextPass }),
    });
    assert.equal(resetRes.status, 200);

    // Single-use token rejects second attempt (410)
    const replayRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: preview.rawToken, newPassword: 'AnotherPass1!' }),
    });
    assert.equal(replayRes.status, 410);

    // Old session invalidated & old password rejected; new password succeeds without Remember Me (session cookie)
    const staleCookieRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Cookie: regCookiePair },
    });
    assert.equal(staleCookieRes.status, 401);

    const oldPwLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: email, password: initialPass }),
    });
    assert.equal(oldPwLogin.status, 401);

    const newPwLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: email, password: nextPass, rememberMe: false }),
    });
    assert.equal(newPwLogin.status, 200);
    const newSetCookie = newPwLogin.headers.get('set-cookie') || '';
    assert.match(newSetCookie, /HttpOnly/i);
    assert.equal(/Max-Age=2592000/i.test(newSetCookie), false);

    // Rate limiting kicks in after repeated forgot-password hits for same email (limit 3 in 5m)
    await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const throttled = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    assert.equal(throttled.status, 429);
  });
});
