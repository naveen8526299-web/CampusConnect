import type { HackathonCampaign } from '../types/campus';

export interface AiAssistResponse {
  reply: string;
  interactionId: string | null;
  model: string;
  live: boolean;
  isAiGenerated: boolean;
  privacyNotice: string;
}

export async function requestOtpApi(
  phone: string
): Promise<{ sent: boolean; demoOtp?: string; otpToken?: string; error?: string }> {
  try {
    const res = await fetch('/api/auth/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { sent: false, error: data.error || 'Failed to send OTP' };
    return data;
  } catch {
    return { sent: false, error: 'Could not reach OTP verification server. Check your connection.' };
  }
}

export interface AuthUserSummary {
  userId: string;
  fullName: string;
  email?: string;
  handle?: string;
  role: string;
  collegeId: string;
  department?: string;
  degree?: string;
  academicYear?: string;
  section?: string;
  rollNumber?: string;
  verificationStatus: string;
}

export async function loginWithPhoneApi(
  identifierOrPhone: string,
  password: string,
  otp?: string,
  otpToken?: string,
  rememberMe = false
) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: identifierOrPhone,
      phone: identifierOrPhone,
      password,
      rememberMe,
      otp,
      otpToken,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Login failed (HTTP ${res.status})`);
  return data as { token: string; user: AuthUserSummary; rememberMe?: boolean };
}

export async function registerVerifiedStudentApi(payload: {
  signupMode?: 'verified' | 'standard';
  email?: string;
  phone?: string;
  otp?: string;
  otpToken?: string;
  password: string;
  rememberMe?: boolean;
  fullName: string;
  handle?: string;
  collegeId: string;
  department: string;
  degree?: string;
  academicYear?: string;
  section?: string;
  rollNumber?: string;
  selfieDataUrl?: string;
  idFrontDataUrl?: string;
  idBackDataUrl?: string;
}) {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Registration failed (HTTP ${res.status})`);
  return data as { token: string; user: AuthUserSummary; rememberMe?: boolean };
}

export async function logoutApi(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function requestPasswordResetApi(email: string): Promise<{
  ok: boolean;
  rateLimited?: boolean;
  message: string;
  cooldownSeconds?: number;
}> {
  try {
    const redirectOrigin =
      typeof window !== 'undefined' ? window.location.origin : 'https://campusverse-five.vercel.app';
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, redirectOrigin }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) {
      return {
        ok: false,
        rateLimited: true,
        message: data.error || 'Too many reset requests. Please wait before retrying.',
        cooldownSeconds: Number(data.retryAfterSeconds || 60),
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        message: data.error || 'Please enter a valid email address.',
      };
    }
    return {
      ok: true,
      message: data.message || 'If an account exists, we sent a reset link.',
      cooldownSeconds: Number(data.cooldownSeconds || 60),
    };
  } catch {
    return { ok: false, message: 'Network error while requesting password reset link.' };
  }
}

export async function validateResetTokenApi(token: string): Promise<{
  valid: boolean;
  reason?: 'invalid' | 'used' | 'expired';
  error?: string;
  expiresAt?: number;
}> {
  try {
    const res = await fetch(`/api/auth/reset-password/validate?token=${encodeURIComponent(token)}`, {
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    return {
      valid: Boolean(res.ok && data?.valid),
      reason: data?.reason,
      error: data?.error,
      expiresAt: data?.expiresAt,
    };
  } catch {
    return { valid: false, reason: 'invalid', error: 'Unable to validate reset link right now.' };
  }
}

export async function completePasswordResetApi(
  token: string,
  newPassword: string
): Promise<{ ok: boolean; reason?: 'invalid' | 'used' | 'expired'; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        reason: data?.reason,
        error: data?.error || 'Could not reset password.',
      };
    }
    return {
      ok: true,
      message: data?.message || 'Password updated successfully.',
    };
  } catch {
    return { ok: false, error: 'Network error while resetting password.' };
  }
}

export async function reviewVerificationApi(
  userId: string,
  status: 'under_review' | 'approved' | 'rejected',
  reason: string | undefined,
  actorRole: string,
  actorCollegeId: string,
  token?: string | null
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`/api/admin/verifications/${userId}/review`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ status, reason, actorRole, actorCollegeId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: data.error || `Review sync failed (HTTP ${res.status})` };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while syncing review' };
  }
}

export async function askGeminiAssistant(params: {
  prompt: string;
  mode: string;
  previousInteractionId?: string | null;
  context?: {
    collegeName?: string;
    department?: string;
    userName?: string;
  };
}): Promise<AiAssistResponse> {
  try {
    const response = await fetch('/api/ai/assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } catch {
    return {
      reply: [
        `### Gemini Campus Assistant (Offline Preview)`,
        `Got your request: **"${params.prompt}"**`,
        `- **Mode:** \`${params.mode}\``,
        `- Start the Node.js backend (\`npm run dev\`) and add \`GEMINI_API_KEY\` in \`.env\` for live **Gemini 4 Hydrogen** responses.`,
      ].join('\n'),
      interactionId: null,
      model: 'gemini-4-hydrogen (client-fallback)',
      live: false,
      isAiGenerated: true,
      privacyNotice: 'AI-generated preview response. Run backend server for live Gemini API.',
    };
  }
}

export interface ServerStateSyncResult {
  unchanged?: boolean;
  version?: number;
  snapshot: Record<string, unknown> | null;
  hackathonCampaign?: HackathonCampaign | null;
  registeredMembers: AuthUserSummary[];
  storage?: string;
  cloudPersistent?: boolean;
  blobSuspended?: boolean;
}

export async function fetchServerSync(
  sinceVersion?: number | null,
  viewerId?: string | null
): Promise<ServerStateSyncResult | null> {
  try {
    const qs = new URLSearchParams();
    if (sinceVersion) qs.set('since', String(sinceVersion));
    if (viewerId) qs.set('viewerId', viewerId);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await fetch(`/api/state${query}`, { credentials: 'include', cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      unchanged: Boolean(data?.unchanged),
      version: typeof data?.version === 'number' ? data.version : undefined,
      snapshot: data?.snapshot || null,
      hackathonCampaign: (data?.hackathonCampaign as HackathonCampaign) || null,
      registeredMembers: Array.isArray(data?.registeredMembers) ? data.registeredMembers : [],
      storage: data?.storage,
      cloudPersistent: data?.cloudPersistent,
      blobSuspended: data?.blobSuspended,
    };
  } catch {
    return null;
  }
}

export async function fetchServerStateSnapshot(): Promise<Record<string, unknown> | null> {
  const sync = await fetchServerSync();
  return sync?.snapshot || null;
}

export async function createChatThreadApi(thread: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch('/api/chat/threads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ thread }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchAdminOverviewApi(token?: string | null): Promise<{
  accounts: AuthUserSummary[];
  verifications: Array<Record<string, unknown>>;
  auditTrail: Array<Record<string, unknown>>;
  storage?: string;
  cloudPersistent?: boolean;
  blobSuspended?: boolean;
} | null> {
  try {
    const res = await fetch('/api/admin/overview', {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function sendChatMessageApi(threadId: string, message: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch('/api/chat/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId, message }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pushServerStateSnapshot(snapshot: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ snapshot }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchSessionUserApi(token?: string | null): Promise<AuthUserSummary | null> {
  try {
    const res = await fetch('/api/auth/session?optional=1', {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data?.user || null;
  } catch {
    return null;
  }
}

export async function changePasswordApi(
  token: string | null,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'Could not update password' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while updating password' };
  }
}

export async function logInstitutionalAudit(payload: {
  collegeId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetResource: string;
}) {
  try {
    await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Local state preserves audit trail
  }
}

export async function fetchHackathonCampaignApi(
  token?: string | null,
  viewerId?: string | null
): Promise<HackathonCampaign | null> {
  try {
    const query = viewerId ? `?viewerId=${encodeURIComponent(viewerId)}` : '';
    const res = await fetch(`/api/hackathon/campaign${query}`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.campaign as HackathonCampaign) || null;
  } catch {
    return null;
  }
}

export async function likeHackathonCampaignApi(token?: string | null): Promise<{
  ok: boolean;
  requiresAuth?: boolean;
  alreadyEntered?: boolean;
  error?: string;
  campaign?: HackathonCampaign;
}> {
  try {
    const res = await fetch('/api/hackathon/campaign/like', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      requiresAuth: res.status === 401 || Boolean(data?.requiresAuth),
      alreadyEntered: Boolean(data?.alreadyEntered),
      error: data?.error,
      campaign: data?.campaign as HackathonCampaign | undefined,
    };
  } catch {
    return { ok: false, error: 'Network error while entering prize draw.' };
  }
}

export async function drawHackathonWinnerApi(
  token?: string | null,
  redraw = false
): Promise<{
  ok: boolean;
  alreadyDrawn?: boolean;
  error?: string;
  campaign?: HackathonCampaign;
}> {
  try {
    const res = await fetch('/api/hackathon/campaign/draw-winner', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ redraw }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      alreadyDrawn: Boolean(data?.alreadyDrawn),
      error: data?.error,
      campaign: data?.campaign as HackathonCampaign | undefined,
    };
  } catch {
    return { ok: false, error: 'Network error while drawing server prize winner.' };
  }
}

export async function toggleJoinHackathonHubApi(
  token: string | null,
  userId: string,
  action: 'join' | 'leave' | 'toggle' = 'toggle'
): Promise<{ ok: boolean; joined?: boolean; memberCount?: number; campaign?: HackathonCampaign; error?: string }> {
  try {
    const res = await fetch('/api/hackathon/campaign/hub/join', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ userId, action }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      joined: Boolean(data?.joined),
      memberCount: typeof data?.memberCount === 'number' ? data.memberCount : undefined,
      campaign: data?.campaign as HackathonCampaign | undefined,
      error: data?.error,
    };
  } catch {
    return { ok: false, error: 'Network error while updating Hackathon Hub membership.' };
  }
}

export async function sendHackathonConnectApi(
  token: string | null,
  payload: {
    action?: 'send' | 'withdraw' | 'accept';
    requestId?: string;
    fromUserId: string;
    fromName?: string;
    targetUserId: string;
    targetName?: string;
    note?: string;
  }
): Promise<{
  ok: boolean;
  alreadyRequested?: boolean;
  withdrawn?: boolean;
  accepted?: boolean;
  campaign?: HackathonCampaign;
  error?: string;
}> {
  try {
    const res = await fetch('/api/hackathon/campaign/connect', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      alreadyRequested: Boolean(data?.alreadyRequested),
      withdrawn: Boolean(data?.withdrawn),
      accepted: Boolean(data?.accepted),
      campaign: data?.campaign as HackathonCampaign | undefined,
      error: data?.error,
    };
  } catch {
    return { ok: false, error: 'Network error while updating connect request.' };
  }
}

export async function createHackathonInviteApi(
  token: string | null,
  payload: {
    senderId: string;
    senderName: string;
    senderCollege: string;
    recipientId: string;
    recipientName: string;
    roleOffered: string;
    message: string;
  }
): Promise<{ ok: boolean; campaign?: HackathonCampaign; error?: string }> {
  try {
    const res = await fetch('/api/hackathon/campaign/invites', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      campaign: data?.campaign as HackathonCampaign | undefined,
      error: data?.error,
    };
  } catch {
    return { ok: false, error: 'Network error while sending team invite.' };
  }
}

export async function replyHackathonInviteApi(
  token: string | null,
  inviteId: string,
  payload: {
    authorId: string;
    authorName: string;
    text: string;
    isQuickReply?: boolean;
  }
): Promise<{ ok: boolean; campaign?: HackathonCampaign; error?: string }> {
  try {
    const res = await fetch(`/api/hackathon/campaign/invites/${encodeURIComponent(inviteId)}/reply`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      campaign: data?.campaign as HackathonCampaign | undefined,
      error: data?.error,
    };
  } catch {
    return { ok: false, error: 'Network error while sending invite reply.' };
  }
}
