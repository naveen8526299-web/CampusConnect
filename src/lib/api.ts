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
    const data = await res.json();
    if (!res.ok) return { sent: false, error: data.error || 'Failed to send OTP' };
    return data;
  } catch {
    return { sent: false, error: 'Could not reach OTP verification server. Check your connection.' };
  }
}

export interface AuthUserSummary {
  userId: string;
  fullName: string;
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
  phone: string,
  password: string,
  otp?: string,
  otpToken?: string
) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, password, otp, otpToken }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data as { token: string; user: AuthUserSummary };
}

export async function registerVerifiedStudentApi(payload: {
  phone: string;
  otp: string;
  otpToken?: string;
  password: string;
  fullName: string;
  handle?: string;
  collegeId: string;
  department: string;
  degree: string;
  academicYear: string;
  section: string;
  rollNumber: string;
  selfieDataUrl: string;
  idFrontDataUrl: string;
  idBackDataUrl: string;
}) {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  return data as { token: string; user: AuthUserSummary };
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
  registeredMembers: AuthUserSummary[];
  storage?: string;
  cloudPersistent?: boolean;
  blobSuspended?: boolean;
}

export async function fetchServerSync(sinceVersion?: number | null): Promise<ServerStateSyncResult | null> {
  try {
    const query = sinceVersion ? `?since=${encodeURIComponent(String(sinceVersion))}` : '';
    const res = await fetch(`/api/state${query}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      unchanged: Boolean(data?.unchanged),
      version: typeof data?.version === 'number' ? data.version : undefined,
      snapshot: data?.snapshot || null,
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

export async function fetchAdminOverviewApi(token: string): Promise<{
  accounts: AuthUserSummary[];
  verifications: Array<Record<string, unknown>>;
  auditTrail: Array<Record<string, unknown>>;
  storage?: string;
  cloudPersistent?: boolean;
  blobSuspended?: boolean;
} | null> {
  try {
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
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

export async function fetchSessionUserApi(token: string): Promise<AuthUserSummary | null> {
  try {
    const res = await fetch('/api/auth/session', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.user || null;
  } catch {
    return null;
  }
}

export async function changePasswordApi(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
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
