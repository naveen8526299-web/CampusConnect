import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  SEED_ANNOUNCEMENTS,
  SEED_AUDIT_LOGS,
  SEED_COLLEGES,
  SEED_HACKATHONS,
  SEED_HACKATHON_EVENTS,
  SEED_LEARNING_HUBS,
  SEED_MESSAGES,
  SEED_NEARBY_PRESENCES,
  SEED_NOTIFICATIONS,
  SEED_OD_REQUESTS,
  SEED_OPPORTUNITIES,
  SEED_POSTS,
  SEED_QUIZZES,
  SEED_REMINDERS,
  SEED_SAFETY_CHECKINS,
  SEED_STORIES,
  SEED_THREADS,
  SEED_USERS,
  SEED_VERIFICATIONS,
} from '../data/seedData';
import {
  type AuthUserSummary,
  createChatThreadApi,
  createHackathonInviteApi,
  drawHackathonWinnerApi,
  fetchAdminOverviewApi,
  fetchHackathonCampaignApi,
  fetchServerSync,
  fetchSessionUserApi,
  likeHackathonCampaignApi,
  logInstitutionalAudit,
  logoutApi,
  pushServerStateSnapshot,
  replyHackathonInviteApi,
  reviewVerificationApi,
  sendChatMessageApi,
  sendHackathonConnectApi,
  toggleJoinHackathonHubApi,
} from '../lib/api';
import type {
  AcademicReminder,
  Announcement,
  AppNotification,
  AuditLogEntry,
  CampusOpportunity,
  CampusQuiz,
  CampusUser,
  College,
  DirectMessage,
  FeedPost,
  HackathonCampaign,
  HackathonEventListing,
  HackathonMilestone,
  HackathonTeam,
  LearningHub,
  MessageThread,
  NavTab,
  NearbyPresence,
  ODRequest,
  PrivacySettings,
  SafetyCheckIn,
  SnapVisibilityMode,
  StoryItem,
  VerificationStatus,
  VerificationSubmission,
} from '../types/campus';

interface CampusContextValue {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  authToken: string | null;
  setAuthToken: (token: string | null) => void;
  authReady: boolean;
  isSignedOut: boolean;
  signOut: () => void;
  openLoginFlow: (redirectPath?: string) => void;
  colleges: College[];
  activeCollegeId: string;
  setActiveCollegeId: (id: string) => void;
  activeCollege: College;
  users: CampusUser[];
  currentUser: CampusUser;
  loginSuccessApply: (payload: {
    token: string;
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
    verificationStatus?: string;
  }) => void;
  exportMyData: () => void;
  resetLocalWorkspace: () => void;
  submitStudentRegistration: (input: {
    userId?: string;
    token?: string;
    fullName: string;
    handle: string;
    maskedPhone: string;
    collegeId: string;
    department: string;
    degree: string;
    academicYear: string;
    section: string;
    rollNumber: string;
    selfieDataUrl: string;
    idFrontDataUrl: string;
    idBackDataUrl: string;
    skills: string[];
  }) => void;
  resubmitVerification: (input: { selfieDataUrl: string; idFrontDataUrl: string; idBackDataUrl: string }) => void;
  verifications: VerificationSubmission[];
  reviewVerification: (submissionId: string, status: Exclude<VerificationStatus, 'pending_verification'>, reason?: string) => void;
  registerNewCollege: (input: {
    name: string;
    shortName: string;
    code: string;
    city: string;
    domain: string;
    departments: string[];
  }) => void;
  connectedUserIds: string[];
  toggleConnectUser: (targetId: string) => void;
  friendIds: string[];
  toggleFriendUser: (targetId: string) => void;
  nearbyPresences: NearbyPresence[];
  updateMySnapPresence: (input: {
    approxZone: string;
    xPct: number;
    yPct: number;
    moodStatus: string;
    visibilityScope: SnapVisibilityMode;
    durationMinutes: number;
  }) => void;
  sendMeetupWave: (targetUserId: string, customNote?: string) => void;
  stories: StoryItem[];
  markStorySeen: (storyId: string) => void;
  addStory: (input: { title: string; subtitle: string; mediaUrl: string; category: StoryItem['category'] }) => void;
  posts: FeedPost[];
  toggleLikePost: (postId: string, forceLike?: boolean) => void;
  toggleSavePost: (postId: string) => void;
  reportPost: (postId: string) => void;
  dismissPostReport: (postId: string) => void;
  deletePost: (postId: string) => void;
  addComment: (postId: string, text: string, replyToHandle?: string) => void;
  blockedUserIds: string[];
  toggleBlockUser: (userId: string) => void;
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;
  addPost: (input: {
    postType: FeedPost['postType'];
    caption: string;
    mediaUrl: string;
    projectTitle?: string;
    repoUrl?: string;
    tags: string[];
    visibility: FeedPost['visibility'];
    locationLabel?: string;
  }) => void;
  learningHubs: LearningHub[];
  toggleJoinHub: (hubId: string) => void;
  sendHubMessage: (hubId: string, channel: string, body: string) => void;
  voteHubPoll: (hubId: string, optionId: string) => void;
  toggleHubTask: (hubId: string, taskId: string) => void;
  toggleBookmarkHubResource: (hubId: string, resourceId: string) => void;
  createLearningHub: (input: {
    name: string;
    category: string;
    accessType: LearningHub['accessType'];
    description: string;
  }) => void;
  odRequests: ODRequest[];
  submitODRequest: (input: { subjectCode: string; eventName: string; eventDate: string; hours: number }) => void;
  reviewODRequest: (odId: string, status: 'approved' | 'rejected') => void;
  announcements: Announcement[];
  publishAnnouncement: (input: {
    title: string;
    body: string;
    category: Announcement['category'];
    targetDepartment?: string;
    targetYear?: string;
  }) => void;
  hackathons: HackathonTeam[];
  hackathonEvents: HackathonEventListing[];
  hackathonCampaign: HackathonCampaign;
  refreshHackathonCampaign: () => Promise<void>;
  enterCampaignPrizeDraw: () => Promise<{ ok: boolean; alreadyEntered?: boolean; requiresAuth?: boolean; error?: string }>;
  drawCampaignWinner: (redraw?: boolean) => Promise<{ ok: boolean; error?: string }>;
  toggleJoinCampaignHub: () => Promise<void>;
  sendCampaignConnectRequest: (targetUserId: string, note?: string) => Promise<boolean>;
  withdrawCampaignConnectRequest: (targetUserId: string) => Promise<boolean>;
  acceptCampaignConnectRequest: (fromUserId: string, requestId?: string) => Promise<boolean>;
  sendCampaignTeamInvite: (payload: {
    recipientId: string;
    recipientName: string;
    roleOffered: string;
    message: string;
  }) => Promise<boolean>;
  replyToCampaignInvite: (inviteId: string, text: string, isQuickReply?: boolean) => Promise<boolean>;
  toggleSaveHackathonEvent: (eventId: string) => void;
  createHackathonTeam: (input: {
    title: string;
    hackathonName: string;
    pitch: string;
    officialUrl?: string;
    requirementsChecklist?: string[];
    requiredSkills: string[];
    rolesNeeded: string[];
    crossCollegeOpen: boolean;
    maxMembers: number;
    deadline: string;
    prizePool: string;
  }) => void;
  applyToHackathon: (teamId: string, rolePitch: string) => void;
  reviewHackathonApplication: (teamId: string, appId: string, status: 'accepted' | 'declined') => void;
  toggleMilestone: (teamId: string, milestoneId: string) => void;
  updateHackathonMilestone: (
    teamId: string,
    milestoneId: string,
    updates: Partial<Pick<HackathonMilestone, 'done' | 'dueDate' | 'submissionUrl' | 'submittedBy' | 'title'>>
  ) => void;
  addHackathonMilestone: (teamId: string, title: string, dueDate: string) => void;
  addHackathonDeadlineReminder: (teamId: string) => void;
  reminders: AcademicReminder[];
  addReminder: (input: { title: string; category: AcademicReminder['category']; dueDate: string }) => void;
  toggleReminder: (id: string) => void;
  deleteReminder: (id: string) => void;
  quietHoursEnabled: boolean;
  setQuietHoursEnabled: (v: boolean) => void;
  quizzes: CampusQuiz[];
  saveQuizResult: (quizId: string, scoreLabel: string) => void;
  addCustomQuiz: (quiz: CampusQuiz) => void;
  threads: MessageThread[];
  messages: DirectMessage[];
  activeThreadId: string;
  setActiveThreadId: (id: string) => void;
  sendMessage: (
    threadId: string,
    body: string,
    attachment?: DirectMessage['attachment'],
    needType?: DirectMessage['needType']
  ) => void;
  retrySendMessage: (messageId: string) => void;
  reactToMessage: (messageId: string, emoji: string) => void;
  togglePinMessage: (messageId: string) => void;
  toggleMuteThread: (threadId: string) => void;
  openDirectChatWithUser: (userId: string, initialMessage?: string) => void;
  createGroupDiscussion: (input: {
    title: string;
    type: MessageThread['type'];
    participantIds: string[];
    needsTags?: string[];
    hubId?: string;
    hackathonName?: string;
    teamId?: string;
  }) => string;
  openHubChat: (hubId: string) => void;
  openHackathonAllChat: (hackathonName: string) => void;
  createTeamFromChat: (threadId: string, teamTitle: string, hackathonName: string) => void;
  opportunities: CampusOpportunity[];
  toggleRegisterOpportunity: (oppId: string) => void;
  safetyCheckIns: SafetyCheckIn[];
  createSafetyCheckIn: (input: {
    zoneName: string;
    xPct: number;
    yPct: number;
    isEmergency: boolean;
    sharedWithIds: string[];
    durationMinutes: number;
  }) => void;
  stopSafetySharing: () => void;
  updateMyPrivacy: (updates: Partial<PrivacySettings>) => void;
  updateMyProfile: (updates: Partial<CampusUser>) => void;
  auditLogs: AuditLogEntry[];
  cloudStatus: { storage: string; cloudPersistent: boolean; blobSuspended: boolean };
  serverHydrated: boolean;
  serverSyncError: boolean;
  retryServerSync: () => Promise<void>;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  syncAdminOverview: () => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  viewingStoryId: string | null;
  setViewingStoryId: (id: string | null) => void;
  isCreateModalOpen: boolean;
  setIsCreateModalOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  switchAccountFlow: (redirectPath?: string) => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

const STORAGE_KEY = 'campusverse_state_v5';
const SESSION_KEY = 'campusverse_session_v1';

const TAB_TO_PATH: Record<NavTab, string> = {
  feed: '/feed',
  explore: '/connect',
  world_map: '/world-map',
  reels: '/reels',
  hubs: '/hubs',
  messages: '/messages',
  hackathon: '/hackathon',
  hackathons: '/hackathons',
  study: '/study',
  campus_hub: '/campus-hub',
  gemini_ai: '/gemini',
  profile: '/profile',
  login: '/login',
  signup: '/signup',
  forgot_password: '/forgot-password',
  reset_password: '/reset-password',
};

const PATH_TO_TAB: Record<string, NavTab> = Object.fromEntries(
  Object.entries(TAB_TO_PATH).map(([tab, path]) => [path, tab as NavTab])
);

function enrichHackathons(list: HackathonTeam[]): HackathonTeam[] {
  return list.map((team) => {
    const seedMatch = SEED_HACKATHONS.find((s) => s.id === team.id);
    return {
      ...team,
      officialUrl: team.officialUrl || seedMatch?.officialUrl || 'https://sih.gov.in',
      requirementsChecklist:
        team.requirementsChecklist && team.requirementsChecklist.length > 0
          ? team.requirementsChecklist
          : seedMatch?.requirementsChecklist || [
              'Problem Abstract PDF',
              'Working Prototype GitHub Repo',
              'Pitch Deck & Live Demo Video',
            ],
      milestones: team.milestones.map((m, idx) => {
        const seedMs = seedMatch?.milestones.find((sm) => sm.id === m.id) || seedMatch?.milestones[idx];
        return {
          ...m,
          dueDate: m.dueDate || seedMs?.dueDate || team.deadline || 'TBD',
          submissionUrl: m.submissionUrl || seedMs?.submissionUrl,
          submittedBy: m.submittedBy || seedMs?.submittedBy,
        };
      }),
    };
  });
}

function enrichEvents(list: HackathonEventListing[]): HackathonEventListing[] {
  return list.map((ev) => {
    const seedMatch = SEED_HACKATHON_EVENTS.find((s) => s.id === ev.id);
    return {
      ...ev,
      officialUrl: ev.officialUrl || seedMatch?.officialUrl || 'https://sih.gov.in',
      requirementsChecklist:
        ev.requirementsChecklist && ev.requirementsChecklist.length > 0
          ? ev.requirementsChecklist
          : seedMatch?.requirementsChecklist || ['2–4 Members', 'Proposal PDF', 'Prototype + Demo'],
    };
  });
}

const DEFAULT_HACKATHON_CAMPAIGN: HackathonCampaign = {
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
  likesCount: 4,
  likedByMe: false,
  winner: null,
  drawHistory: [],
  hubMemberIds: ['usr-maya', 'usr-rohan', 'usr-ananya', 'usr-kabir', 'usr-sneha'],
  hubMemberCount: 5,
  joinedHubByMe: false,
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

function mergeSeedThreads(list: MessageThread[]): MessageThread[] {
  const existingIds = new Set(list.map((t) => t.id));
  const missing = SEED_THREADS.filter((s) => !existingIds.has(s.id));
  return missing.length > 0 ? [...list, ...missing] : list;
}

function mergeSeedMessages(list: DirectMessage[]): DirectMessage[] {
  const existingIds = new Set(list.map((m) => m.id));
  const missing = SEED_MESSAGES.filter((s) => !existingIds.has(s.id));
  return missing.length > 0 ? [...list, ...missing] : list;
}

export const CampusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const activeTab: NavTab = PATH_TO_TAB[normalizedPath] || 'feed';
  const setActiveTab = (tab: NavTab) => {
    navigate(TAB_TO_PATH[tab] || '/feed');
  };
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isSignedOut, setIsSignedOut] = useState<boolean>(true);
  const [colleges, setColleges] = useState<College[]>(SEED_COLLEGES);
  const [users, setUsers] = useState<CampusUser[]>(SEED_USERS);
  const [currentUserId, setCurrentUserId] = useState<string>('usr-aarav');
  const [activeCollegeId, setActiveCollegeId] = useState<string>('col-rathinam');
  const [verifications, setVerifications] = useState<VerificationSubmission[]>(SEED_VERIFICATIONS);
  const [connectedUserIds, setConnectedUserIds] = useState<string[]>([
    'usr-maya',
    'usr-rohan',
    'usr-ananya',
    'usr-ishaan',
    'usr-sneha',
    'usr-dr-meera',
  ]);
  const [friendIds, setFriendIds] = useState<string[]>([
    'usr-maya',
    'usr-ananya',
    'usr-ishaan',
  ]);
  const [nearbyPresences, setNearbyPresences] = useState<NearbyPresence[]>(SEED_NEARBY_PRESENCES);
  const [stories, setStories] = useState<StoryItem[]>(SEED_STORIES);
  const [posts, setPosts] = useState<FeedPost[]>(SEED_POSTS);
  const [learningHubs, setLearningHubs] = useState<LearningHub[]>(SEED_LEARNING_HUBS);
  const [odRequests, setOdRequests] = useState<ODRequest[]>(SEED_OD_REQUESTS);
  const [announcements, setAnnouncements] = useState<Announcement[]>(SEED_ANNOUNCEMENTS);
  const [hackathons, setHackathons] = useState<HackathonTeam[]>(SEED_HACKATHONS);
  const [hackathonEvents, setHackathonEvents] = useState<HackathonEventListing[]>(SEED_HACKATHON_EVENTS);
  const [hackathonCampaign, setHackathonCampaign] = useState<HackathonCampaign>(DEFAULT_HACKATHON_CAMPAIGN);
  const [reminders, setReminders] = useState<AcademicReminder[]>(SEED_REMINDERS);
  const [quietHoursEnabled, setQuietHoursEnabled] = useState<boolean>(false);
  const [quizzes, setQuizzes] = useState<CampusQuiz[]>(SEED_QUIZZES);
  const [threads, setThreads] = useState<MessageThread[]>(SEED_THREADS);
  const [messages, setMessages] = useState<DirectMessage[]>(SEED_MESSAGES);
  const [activeThreadId, setActiveThreadId] = useState<string>('th-1');
  const [opportunities, setOpportunities] = useState<CampusOpportunity[]>(SEED_OPPORTUNITIES);
  const [safetyCheckIns, setSafetyCheckIns] = useState<SafetyCheckIn[]>(SEED_SAFETY_CHECKINS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(SEED_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<AppNotification[]>(SEED_NOTIFICATIONS);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [deletedPostIds, setDeletedPostIds] = useState<string[]>([]);
  const [cloudStatus, setCloudStatus] = useState<{
    storage: string;
    cloudPersistent: boolean;
    blobSuspended: boolean;
  }>({ storage: 'checking', cloudPersistent: true, blobSuspended: false });
  const [serverHydrated, setServerHydrated] = useState<boolean>(false);
  const [serverSyncError, setServerSyncError] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('campusverse_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const localWriteLockUntilRef = useRef<number>(0);
  const lastServerVersionRef = useRef<number | null>(null);
  const skipNextCloudPushRef = useRef<boolean>(false);
  const currentUserIdRef = useRef<string>(currentUserId);
  currentUserIdRef.current = currentUserId;

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [viewingStoryId, setViewingStoryId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpenState] = useState<boolean>(false);

  const openLoginFlow = (redirectPath?: string) => {
    const target = redirectPath || `${location.pathname}${location.search}` || '/feed';
    const isAuthRoute = ['/login', '/signup', '/forgot-password', '/reset-password'].includes(
      location.pathname
    );
    const dest =
      !isAuthRoute && target && target !== '/feed'
        ? `/login?redirect=${encodeURIComponent(target)}`
        : '/login';
    navigate(dest);
  };

  const setIsAuthModalOpen = (open: boolean) => {
    if (open) {
      openLoginFlow();
    } else {
      setIsAuthModalOpenState(false);
    }
  };

  const mergeRegisteredMembersIntoUsers = (
    baseUsers: CampusUser[],
    registeredMembers: AuthUserSummary[] = []
  ): CampusUser[] => {
    if (!registeredMembers || registeredMembers.length === 0) return baseUsers;
    const byId = new Map(baseUsers.map((u) => [u.id, u]));
    for (const acc of registeredMembers) {
      if (!acc || !acc.userId) continue;
      const existing = byId.get(acc.userId);
      if (existing) {
        byId.set(acc.userId, {
          ...existing,
          verificationStatus: (acc.verificationStatus as VerificationStatus) || existing.verificationStatus,
          verified: acc.verificationStatus === 'approved' ? true : existing.verified,
        });
      } else {
        byId.set(acc.userId, {
          id: acc.userId,
          collegeId: acc.collegeId || 'col-rathinam',
          role: (acc.role as CampusUser['role']) || 'student',
          verificationStatus: (acc.verificationStatus as VerificationStatus) || 'pending_verification',
          fullName: acc.fullName,
          handle: acc.handle || acc.fullName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14),
          avatarUrl:
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
          coverGradient: 'from-fuchsia-600 via-violet-600 to-cyan-500',
          department: acc.department || 'AI & DS',
          degree: acc.degree || 'B.Tech',
          academicYear: acc.academicYear || '1st Year',
          section: acc.section || 'A',
          rollNumber: acc.rollNumber || '',
          bio: `${acc.degree || 'B.Tech'} ${acc.department || 'Campus'} member on CampusVerse.`,
          skills: [acc.department || 'Coding', 'Collaboration'],
          interests: ['Hackathons', 'Campus Community'],
          internshipInterests: ['Software Engineering'],
          certifications: [],
          hackathonCount: 0,
          projects: [],
          openToHackathons: true,
          verified: acc.verificationStatus === 'approved',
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
        });
      }
    }
    return Array.from(byId.values());
  };

  const mergeCollegesById = (list: College[]): College[] => {
    const byId = new Map(SEED_COLLEGES.map((c) => [c.id, c]));
    for (const col of list) {
      if (col && col.id) byId.set(col.id, col);
    }
    return Array.from(byId.values());
  };

  const mergeUsersWithSeed = (list: CampusUser[]): CampusUser[] => {
    const byId = new Map(SEED_USERS.map((u) => [u.id, u]));
    for (const u of list) {
      if (u && u.id) byId.set(u.id, u);
    }
    return Array.from(byId.values());
  };

  const mergeVerificationSummaries = (
    existing: VerificationSubmission[],
    incoming: VerificationSubmission[]
  ): VerificationSubmission[] => {
    const byUser = new Map<string, VerificationSubmission>();
    for (const v of existing) {
      if (v && v.userId) byUser.set(v.userId, v);
    }
    for (const inc of incoming) {
      if (!inc || !inc.userId) continue;
      const prev = byUser.get(inc.userId);
      byUser.set(
        inc.userId,
        prev
          ? {
              ...prev,
              ...inc,
              selfieDataUrl: inc.selfieDataUrl || prev.selfieDataUrl || '',
              idFrontDataUrl: inc.idFrontDataUrl || prev.idFrontDataUrl || '',
              idBackDataUrl: inc.idBackDataUrl || prev.idBackDataUrl || '',
            }
          : inc
      );
    }
    return Array.from(byUser.values());
  };

  const stripHeavyDocData = (list: VerificationSubmission[]): VerificationSubmission[] =>
    list.map((v) => ({
      ...v,
      selfieDataUrl: '',
      idFrontDataUrl: '',
      idBackDataUrl: '',
    }));

  const saveLightweightSession = () => {
    // Session token stays strictly in server HttpOnly cookie; remove any legacy JS session storage key
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage error
    }
  };

  const applySharedSnapshot = (s: Record<string, any> | null, registeredMembers: AuthUserSummary[] = []) => {
    skipNextCloudPushRef.current = true;
    if (s) {
      if (Array.isArray(s.colleges)) setColleges(mergeCollegesById(s.colleges));
      if (Array.isArray(s.users)) {
        setUsers((prev) => {
          const merged = mergeRegisteredMembersIntoUsers(mergeUsersWithSeed(s.users), registeredMembers);
          const activeId = currentUserIdRef.current;
          const activeLocal = prev.find((u) => u.id === activeId);
          if (activeLocal && !merged.some((u) => u.id === activeId)) {
            return [activeLocal, ...merged];
          }
          return merged;
        });
      } else if (registeredMembers.length > 0) {
        setUsers((prev) => mergeRegisteredMembersIntoUsers(prev, registeredMembers));
      }
      if (Array.isArray(s.verifications)) {
        setVerifications((prev) => mergeVerificationSummaries(prev, s.verifications));
      }
      if (Array.isArray(s.posts)) setPosts(s.posts);
      if (Array.isArray(s.stories)) setStories(s.stories);
      if (Array.isArray(s.learningHubs)) setLearningHubs(s.learningHubs);
      if (Array.isArray(s.odRequests)) setOdRequests(s.odRequests);
      if (Array.isArray(s.announcements)) setAnnouncements(s.announcements);
      if (Array.isArray(s.hackathons)) setHackathons(enrichHackathons(s.hackathons));
      if (Array.isArray(s.hackathonEvents)) setHackathonEvents(enrichEvents(s.hackathonEvents));
      if (Array.isArray(s.reminders)) setReminders(s.reminders);
      if (Array.isArray(s.quizzes)) setQuizzes(s.quizzes);
      if (Array.isArray(s.threads)) setThreads(mergeSeedThreads(s.threads));
      if (Array.isArray(s.messages)) setMessages(mergeSeedMessages(s.messages));
      if (Array.isArray(s.opportunities)) setOpportunities(s.opportunities);
      if (Array.isArray(s.safetyCheckIns)) setSafetyCheckIns(s.safetyCheckIns);
      if (Array.isArray(s.nearbyPresences) && s.nearbyPresences.length > 0) {
        const byUser = new Map(SEED_NEARBY_PRESENCES.map((p) => [p.userId, p]));
        for (const p of s.nearbyPresences) {
          if (p && p.userId) byUser.set(p.userId, p);
        }
        setNearbyPresences(Array.from(byUser.values()));
      } else {
        setNearbyPresences(SEED_NEARBY_PRESENCES);
      }
      if (Array.isArray(s.notifications)) setNotifications(s.notifications);
      if (Array.isArray(s.auditLogs)) setAuditLogs(s.auditLogs);
    } else if (registeredMembers.length > 0) {
      setUsers((prev) => mergeRegisteredMembersIntoUsers(prev, registeredMembers));
    }
  };

  const syncAdminOverview = async () => {
    if (isSignedOut) return;
    const overview = await fetchAdminOverviewApi(authToken);
    if (!overview) return;
    skipNextCloudPushRef.current = true;
    setCloudStatus({
      storage: overview.storage || cloudStatus.storage,
      cloudPersistent: overview.cloudPersistent ?? cloudStatus.cloudPersistent,
      blobSuspended: Boolean(overview.blobSuspended),
    });
    if (Array.isArray(overview.accounts)) {
      setUsers((prev) => mergeRegisteredMembersIntoUsers(prev, overview.accounts));
    }
    if (Array.isArray(overview.verifications)) {
      const serverVerifs = overview.verifications as unknown as VerificationSubmission[];
      setVerifications((prev) => mergeVerificationSummaries(prev, serverVerifs));
    }
  };

  useEffect(() => {
    skipNextCloudPushRef.current = true;

    try {
      // Scrub any legacy client-side auth token storage cleanly; session auth relies on HttpOnly cookie
      localStorage.removeItem(SESSION_KEY);
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;

      if (parsed) {
        if (parsed.colleges) setColleges(mergeCollegesById(parsed.colleges));
        if (parsed.users) setUsers(mergeUsersWithSeed(parsed.users));
        if (parsed.verifications) setVerifications(parsed.verifications);
        if (parsed.connectedUserIds) setConnectedUserIds(parsed.connectedUserIds);
        if (parsed.friendIds) setFriendIds(parsed.friendIds);
        if (parsed.nearbyPresences && Array.isArray(parsed.nearbyPresences) && parsed.nearbyPresences.length > 0) {
          const byUser = new Map(SEED_NEARBY_PRESENCES.map((p) => [p.userId, p]));
          for (const p of parsed.nearbyPresences) {
            if (p && p.userId) byUser.set(p.userId, p);
          }
          setNearbyPresences(Array.from(byUser.values()));
        }
        if (parsed.posts) setPosts(parsed.posts);
        if (parsed.stories) setStories(parsed.stories);
        if (parsed.learningHubs) setLearningHubs(parsed.learningHubs);
        if (parsed.odRequests) setOdRequests(parsed.odRequests);
        if (parsed.announcements) setAnnouncements(parsed.announcements);
        if (parsed.hackathons) setHackathons(enrichHackathons(parsed.hackathons));
        if (parsed.hackathonEvents) setHackathonEvents(enrichEvents(parsed.hackathonEvents));
        if (parsed.reminders) setReminders(parsed.reminders);
        if (parsed.quizzes) setQuizzes(parsed.quizzes);
        if (parsed.threads) setThreads(mergeSeedThreads(parsed.threads));
        if (parsed.messages) setMessages(mergeSeedMessages(parsed.messages));
        if (parsed.opportunities) setOpportunities(parsed.opportunities);
        if (parsed.safetyCheckIns) setSafetyCheckIns(parsed.safetyCheckIns);
        if (parsed.auditLogs) setAuditLogs(parsed.auditLogs);
        if (parsed.notifications) setNotifications(parsed.notifications);
        if (parsed.blockedUserIds) setBlockedUserIds(parsed.blockedUserIds);
        if (parsed.deletedPostIds) setDeletedPostIds(parsed.deletedPostIds);
      }
    } catch {
      // Ignore malformed storage
    }

    // Check active HttpOnly cookie session directly on server
    void fetchSessionUserApi().then((sessionUser) => {
      if (!sessionUser) {
        setAuthToken(null);
        setIsSignedOut(true);
        saveLightweightSession();
        setAuthReady(true);
        return;
      }
      setIsSignedOut(false);
      setIsAuthModalOpenState(false);
      setCurrentUserId(sessionUser.userId);
      setActiveCollegeId(sessionUser.collegeId);
      setUsers((prev) => {
        const exists = prev.some((u) => u.id === sessionUser.userId);
        if (exists) {
          return prev.map((u) =>
            u.id === sessionUser.userId
              ? {
                  ...u,
                  verificationStatus: sessionUser.verificationStatus as VerificationStatus,
                  verified: sessionUser.verificationStatus === 'approved',
                }
              : u
          );
        }
        return [
          {
            id: sessionUser.userId,
            collegeId: sessionUser.collegeId || 'col-rathinam',
            role: (sessionUser.role as CampusUser['role']) || 'student',
            verificationStatus: (sessionUser.verificationStatus as VerificationStatus) || 'pending_verification',
            fullName: sessionUser.fullName,
            handle: sessionUser.handle || sessionUser.fullName.toLowerCase().replace(/[^a-z0-9]/g, ''),
            avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
            coverGradient: 'from-fuchsia-600 via-violet-600 to-cyan-500',
            department: sessionUser.department || 'CSE',
            degree: sessionUser.degree || 'B.Tech',
            academicYear: sessionUser.academicYear || '1st Year',
            section: sessionUser.section || 'A',
            rollNumber: sessionUser.rollNumber || '',
            bio: `${sessionUser.degree || 'B.Tech'} ${sessionUser.department || 'Campus'} member.`,
            skills: ['Collaboration'],
            interests: ['Campus Community'],
            internshipInterests: [],
            certifications: [],
            hackathonCount: 0,
            projects: [],
            openToHackathons: true,
            verified: sessionUser.verificationStatus === 'approved',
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
          },
          ...prev,
        ];
      });
      setAuthReady(true);
    }).finally(() => {
      // Hydrate durable store after session verification so auth-gated views unlock immediately on slow links
      void fetchServerSync(undefined, currentUserIdRef.current).then((sync) => {
        if (sync) {
          setServerSyncError(false);
          if (typeof sync.version === 'number') lastServerVersionRef.current = sync.version;
          setCloudStatus({
            storage: sync.storage || 'local-json-file',
            cloudPersistent: sync.cloudPersistent !== false,
            blobSuspended: Boolean(sync.blobSuspended),
          });
          if (!sync.unchanged) {
            applySharedSnapshot(sync.snapshot as Record<string, any> | null, sync.registeredMembers);
            if (sync.hackathonCampaign) setHackathonCampaign(sync.hackathonCampaign);
          }
        } else {
          setServerSyncError(true);
        }
        setServerHydrated(true);
      });
    });
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    void fetchHackathonCampaignApi(authToken, currentUserId).then((camp) => {
      if (active && camp) setHackathonCampaign(camp);
    });
    return () => {
      active = false;
    };
  }, [authToken, currentUserId]);

  useEffect(() => {
    try {
      localStorage.setItem('campusverse_theme', theme);
      document.documentElement.setAttribute('data-theme', theme);
      if (theme === 'light') document.documentElement.classList.remove('dark');
      else document.documentElement.classList.add('dark');
    } catch {
      // Ignore storage access failure
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const retryServerSync = async () => {
    setServerSyncError(false);
    const sync = await fetchServerSync(undefined, currentUserId);
    if (sync) {
      if (typeof sync.version === 'number') lastServerVersionRef.current = sync.version;
      setCloudStatus({
        storage: sync.storage || 'local-json-file',
        cloudPersistent: sync.cloudPersistent !== false,
        blobSuspended: Boolean(sync.blobSuspended),
      });
      if (!sync.unchanged) {
        applySharedSnapshot(sync.snapshot as Record<string, any> | null, sync.registeredMembers);
        if (sync.hackathonCampaign) setHackathonCampaign(sync.hackathonCampaign);
      }
      showToast('Synced with CampusVerse server');
    } else {
      setServerSyncError(true);
      showToast('Could not reach CampusVerse backend right now.');
    }
  };

  // Multi-mobile live cross-device sync (delta version check avoids zero-change re-renders!)
  useEffect(() => {
    if (!serverHydrated) return;
    const pollIntervalMs =
      location.pathname === '/messages' || location.pathname === '/hackathon' ? 4500 : 12000;
    const interval = setInterval(() => {
      if (document.hidden || Date.now() < localWriteLockUntilRef.current) return;
      void fetchServerSync(lastServerVersionRef.current, currentUserIdRef.current).then((sync) => {
        if (!sync || Date.now() < localWriteLockUntilRef.current) return;
        if (typeof sync.version === 'number') lastServerVersionRef.current = sync.version;
        if (sync.unchanged) return;
        setCloudStatus({
          storage: sync.storage || 'local-json-file',
          cloudPersistent: sync.cloudPersistent !== false,
          blobSuspended: Boolean(sync.blobSuspended),
        });
        applySharedSnapshot(sync.snapshot as Record<string, any> | null, sync.registeredMembers);
        if (sync.hackathonCampaign) setHackathonCampaign(sync.hackathonCampaign);
      });
    }, pollIntervalMs);
    return () => clearInterval(interval);
  }, [serverHydrated, location.pathname]);

  useEffect(() => {
    saveLightweightSession();
  }, [authToken, currentUserId, activeCollegeId, isSignedOut]);

  useEffect(() => {
    const compactVerifs = stripHeavyDocData(verifications);
    const localPayload = {
      colleges,
      users,
      verifications: compactVerifs,
      connectedUserIds,
      friendIds,
      nearbyPresences,
      posts,
      stories,
      learningHubs,
      odRequests,
      announcements,
      hackathons,
      hackathonEvents,
      reminders,
      quizzes,
      threads,
      messages,
      opportunities,
      safetyCheckIns,
      auditLogs,
      notifications,
      blockedUserIds,
      deletedPostIds,
    };
    if (!isSignedOut) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(localPayload));
      } catch {
        // Ignore quota exceeded
      }
    }

    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    if (!serverHydrated || isSignedOut) return;

    const sharedSnapshot = {
      colleges,
      users,
      verifications: compactVerifs,
      connectedUserIds,
      friendIds,
      nearbyPresences,
      posts,
      stories,
      learningHubs,
      odRequests,
      announcements,
      hackathons,
      hackathonEvents,
      reminders,
      quizzes,
      threads,
      messages,
      opportunities,
      safetyCheckIns,
      auditLogs,
      notifications,
      blockedUserIds,
      deletedPostIds,
    };
    localWriteLockUntilRef.current = Date.now() + 2500;
    const timer = setTimeout(() => {
      void pushServerStateSnapshot(sharedSnapshot);
    }, 350);
    return () => clearTimeout(timer);
  }, [
    serverHydrated,
    colleges,
    users,
    authToken,
    isSignedOut,
    verifications,
    connectedUserIds,
    friendIds,
    nearbyPresences,
    posts,
    stories,
    learningHubs,
    odRequests,
    announcements,
    hackathons,
    hackathonEvents,
    reminders,
    quizzes,
    threads,
    messages,
    opportunities,
    safetyCheckIns,
    auditLogs,
    notifications,
    blockedUserIds,
    deletedPostIds,
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || users[0],
    [users, currentUserId]
  );

  const activeCollege = useMemo(
    () => colleges.find((c) => c.id === activeCollegeId) || colleges[0],
    [colleges, activeCollegeId]
  );

  const appendAudit = (action: string, targetResource: string) => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      collegeId: activeCollegeId,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      action,
      targetResource,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • Today',
    };
    setAuditLogs((prev) => [entry, ...prev]);
    void logInstitutionalAudit({
      collegeId: activeCollegeId,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      action,
      targetResource,
    });
  };

  const awardXP = (xpDelta: number, coinsDelta = 0) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== currentUser.id) return u;
        const nextXp = u.xp + xpDelta;
        return {
          ...u,
          xp: nextXp,
          coins: u.coins + coinsDelta,
          level: Math.max(1, Math.floor(nextXp / 220) + 1),
        };
      })
    );
  };

  const switchAccountFlow = (redirectPath?: string) => {
    skipNextCloudPushRef.current = true;
    void logoutApi();
    setAuthToken(null);
    setIsSignedOut(true);
    setIsAuthModalOpenState(false);
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.clear();
    } catch {
      // Ignore storage error
    }
    const target = redirectPath || `${location.pathname}${location.search}` || '/feed';
    const dest = target && target !== '/feed' ? `/login?redirect=${encodeURIComponent(target)}` : '/login';
    navigate(dest);
  };

  const signOut = () => {
    skipNextCloudPushRef.current = true;
    void logoutApi();
    setAuthToken(null);
    setIsSignedOut(true);
    setIsAuthModalOpenState(false);
    setCurrentUserId('usr-aarav');
    setActiveCollegeId('col-rathinam');
    setVerifications(SEED_VERIFICATIONS);
    setNotifications(SEED_NOTIFICATIONS);
    setAuditLogs(SEED_AUDIT_LOGS);
    setMessages(SEED_MESSAGES);
    setThreads(SEED_THREADS);
    setPosts(SEED_POSTS);
    setHackathonCampaign(DEFAULT_HACKATHON_CAMPAIGN);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('campusverse_state_v2');
      sessionStorage.clear();
    } catch {
      // Ignore storage error
    }
    navigate('/login');
    showToast('Signed out securely and cleared cached session data');
  };

  const loginSuccessApply: CampusContextValue['loginSuccessApply'] = (payload) => {
    setAuthToken(payload.token);
    setIsSignedOut(false);
    const existing = users.find((u) => u.id === payload.userId);
    if (existing) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === existing.id && payload.verificationStatus
            ? {
                ...u,
                verificationStatus: payload.verificationStatus as VerificationStatus,
                verified: payload.verificationStatus === 'approved',
              }
            : u
        )
      );
      setCurrentUserId(existing.id);
      setActiveCollegeId(existing.collegeId);
    } else {
      const hydrated: CampusUser = {
        id: payload.userId,
        collegeId: payload.collegeId,
        role: (payload.role as CampusUser['role']) || 'student',
        verificationStatus: (payload.verificationStatus as VerificationStatus) || 'pending_verification',
        fullName: payload.fullName,
        handle: payload.handle || payload.fullName.split(' ')[0].toLowerCase(),
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
        coverGradient: 'from-fuchsia-500 via-violet-600 to-cyan-500',
        department: payload.department || 'CSE',
        degree: payload.degree || 'B.Tech',
        academicYear: payload.academicYear || '1st Year',
        section: payload.section || 'A',
        rollNumber: payload.rollNumber,
        bio: 'Verified CampusVerse student profile.',
        skills: ['Learning', 'Collaboration'],
        interests: ['Projects'],
        internshipInterests: [],
        certifications: [],
        hackathonCount: 0,
        projects: [],
        openToHackathons: true,
        verified: payload.verificationStatus === 'approved',
        followersCount: 0,
        followingCount: 0,
        isOnline: true,
        xp: 100,
        coins: 50,
        level: 1,
        privacy: {
          showEmail: false,
          showPhone: false,
          showLocation: false,
          allowCrossCollegeConnect: true,
          showProjectsPublicly: true,
        },
      };
      setUsers((prev) => [hydrated, ...prev]);
      setCurrentUserId(hydrated.id);
      setActiveCollegeId(hydrated.collegeId);
    }
    showToast(`Authenticated securely as ${payload.fullName}`);
  };

  const exportMyData = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      profile: currentUser,
      college: activeCollege,
      myPosts: posts.filter((p) => p.authorId === currentUser.id),
      reminders,
      odRequests: odRequests.filter((o) => o.studentId === currentUser.id),
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campusverse-${currentUser.handle}-export.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported your CampusVerse data archive (JSON)');
  };

  const resetLocalWorkspace = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SESSION_KEY);
    try {
      sessionStorage.clear();
    } catch {
      // Ignore
    }
    window.location.href = '/feed';
  };

  const submitStudentRegistration: CampusContextValue['submitStudentRegistration'] = (input) => {
    const id = input.userId || `usr-${Date.now()}`;
    const newUser: CampusUser = {
      id,
      collegeId: input.collegeId,
      role: 'student',
      verificationStatus: 'pending_verification',
      fullName: input.fullName,
      handle: input.handle.replace(/^@/, '').toLowerCase(),
      avatarUrl: input.selfieDataUrl,
      coverGradient: 'from-fuchsia-500 via-violet-600 to-cyan-500',
      department: input.department,
      degree: input.degree,
      academicYear: input.academicYear,
      section: input.section,
      rollNumber: input.rollNumber,
      bio: `${input.degree} ${input.department} student • Pending college verification.`,
      skills: input.skills.length > 0 ? input.skills : ['Learning', 'Collaboration'],
      interests: ['Campus Projects', 'Learning Hubs'],
      internshipInterests: [],
      certifications: [],
      hackathonCount: 0,
      projects: [],
      openToHackathons: true,
      verified: false,
      followersCount: 0,
      followingCount: 0,
      isOnline: true,
      xp: 100,
      coins: 50,
      level: 1,
      privacy: {
        showEmail: false,
        showPhone: false,
        showLocation: false,
        allowCrossCollegeConnect: true,
        showProjectsPublicly: true,
      },
    };
    const submission: VerificationSubmission = {
      id: `ver-${Date.now()}`,
      userId: id,
      collegeId: input.collegeId,
      fullName: input.fullName,
      maskedPhone: input.maskedPhone,
      department: input.department,
      degree: input.degree,
      academicYear: input.academicYear,
      section: input.section,
      rollNumber: input.rollNumber,
      selfieDataUrl: input.selfieDataUrl,
      idFrontDataUrl: input.idFrontDataUrl,
      idBackDataUrl: input.idBackDataUrl,
      status: 'pending_verification',
      submittedAt: 'Just now',
    };
    setUsers((prev) => [newUser, ...prev]);
    setVerifications((prev) => [submission, ...prev]);
    setCurrentUserId(id);
    setActiveCollegeId(input.collegeId);
    if (input.token) setAuthToken(input.token);
    setIsSignedOut(false);
    appendAudit('STUDENT_VERIFICATION_SUBMITTED', `${input.fullName} (${input.rollNumber})`);
    showToast('Application submitted! Awaiting College Administrator ID verification.');
  };

  const resubmitVerification: CampusContextValue['resubmitVerification'] = (input) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, verificationStatus: 'pending_verification' } : u))
    );
    setVerifications((prev) =>
      prev.map((v) =>
        v.userId === currentUser.id
          ? {
              ...v,
              selfieDataUrl: input.selfieDataUrl,
              idFrontDataUrl: input.idFrontDataUrl,
              idBackDataUrl: input.idBackDataUrl,
              status: 'pending_verification',
              rejectionReason: undefined,
              submittedAt: 'Resubmitted just now',
            }
          : v
      )
    );
    appendAudit('RESUBMITTED_ID_DOCS', currentUser.fullName);
    showToast('Updated ID documents submitted for re-review.');
  };

  const reviewVerification: CampusContextValue['reviewVerification'] = (submissionId, status, reason) => {
    const sub = verifications.find((v) => v.id === submissionId);
    if (!sub) return;
    if (currentUser.role !== 'super_admin' && sub.collegeId !== currentUser.collegeId) {
      showToast('Access denied: Cannot review students from another institution.');
      return;
    }
    setVerifications((prev) =>
      prev.map((v) =>
        v.id === submissionId
          ? { ...v, status, rejectionReason: status === 'rejected' ? reason || 'Unclear ID card photo — please resubmit.' : undefined }
          : v
      )
    );
    setUsers((prev) =>
      prev.map((u) =>
        u.id === sub.userId
          ? { ...u, verificationStatus: status, verified: status === 'approved' }
          : u
      )
    );
    void reviewVerificationApi(sub.userId, status, reason, currentUser.role, currentUser.collegeId, authToken).then(
      (res) => {
        if (!res.ok && res.error) {
          showToast(res.error);
        }
      }
    );
    appendAudit(`VERIFICATION_${status.toUpperCase()}`, `${sub.fullName} (${sub.rollNumber})`);
    showToast(`Student ${sub.fullName} marked as ${status.replace('_', ' ')}`);
  };

  const registerNewCollege: CampusContextValue['registerNewCollege'] = (input) => {
    const id = `col-${Date.now()}`;
    const newCol: College = {
      id,
      code: input.code.toUpperCase(),
      name: input.name,
      shortName: input.shortName,
      city: input.city,
      domain: input.domain,
      verified: true,
      accentGradient: 'from-cyan-400 via-blue-500 to-purple-600',
      departments: input.departments,
      studentsCount: 1,
      facultyCount: 1,
    };
    setColleges((prev) => [...prev, newCol]);
    setActiveCollegeId(id);
    appendAudit('REGISTERED_CAMPUS_WORKSPACE', `${newCol.name} (${newCol.code})`);
    showToast(`Verified Campus "${newCol.shortName}" created!`);
  };

  const toggleConnectUser = (targetId: string) => {
    if (targetId === currentUser.id) return;
    const exists = connectedUserIds.includes(targetId);
    const targetUser = users.find((u) => u.id === targetId);
    setConnectedUserIds((prev) => (exists ? prev.filter((id) => id !== targetId) : [...prev, targetId]));
    setUsers((prev) =>
      prev.map((u) =>
        u.id === targetId
          ? { ...u, followersCount: Math.max(0, u.followersCount + (exists ? -1 : 1)) }
          : u.id === currentUser.id
          ? { ...u, followingCount: Math.max(0, u.followingCount + (exists ? -1 : 1)) }
          : u
      )
    );
    if (!exists) {
      awardXP(15, 5);
      showToast(`Connected with ${targetUser?.fullName || 'peer'}! (+15 XP)`);
    } else {
      showToast(`Removed connection with ${targetUser?.fullName || 'peer'}`);
    }
  };

  const markStorySeen = (storyId: string) => {
    setStories((prev) => prev.map((s) => (s.id === storyId ? { ...s, seen: true } : s)));
  };

  const addStory: CampusContextValue['addStory'] = (input) => {
    const newStory: StoryItem = {
      id: `st-${Date.now()}`,
      authorId: currentUser.id,
      collegeId: currentUser.collegeId,
      title: input.title,
      subtitle: input.subtitle,
      mediaUrl: input.mediaUrl,
      category: input.category,
      timestamp: 'Just now',
      seen: false,
    };
    setStories((prev) => [newStory, ...prev]);
    awardXP(25, 10);
    showToast('Campus Story published for 24h! (+25 XP)');
  };

  const toggleLikePost = (postId: string, forceLike?: boolean) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextLiked = forceLike !== undefined ? forceLike : !p.likedByMe;
        if (nextLiked === Boolean(p.likedByMe)) return p;
        return {
          ...p,
          likedByMe: nextLiked,
          likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
        };
      })
    );
  };

  const toggleSavePost = (postId: string) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, savedByMe: !p.savedByMe } : p)));
    showToast('Updated saved bookmarks');
  };

  const reportPost = (postId: string) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, reported: true } : p)));
    appendAudit('REPORTED_CONTENT', `Post ${postId} flagged for moderation`);
    showToast('Post flagged for campus moderation review');
  };

  const dismissPostReport = (postId: string) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, reported: false } : p)));
    appendAudit('DISMISSED_REPORT', `Post ${postId} cleared by admin`);
    showToast('Report dismissed and post cleared');
  };

  const deletePost = (postId: string) => {
    setDeletedPostIds((prev) => Array.from(new Set([...prev, postId])).slice(-200));
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    appendAudit('DELETED_POST', `Post ${postId} removed`);
    showToast('Post removed');
  };

  const toggleBlockUser = (userId: string) => {
    if (userId === currentUser.id) return;
    const isBlocked = blockedUserIds.includes(userId);
    const target = users.find((u) => u.id === userId);
    setBlockedUserIds((prev) => (isBlocked ? prev.filter((id) => id !== userId) : [...prev, userId]));
    showToast(isBlocked ? `Unblocked ${target?.fullName || 'user'}` : `Blocked ${target?.fullName || 'user'}`);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const addComment = (postId: string, text: string, replyToHandle?: string) => {
    if (!text.trim()) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `c-${Date.now()}`,
                  authorId: currentUser.id,
                  text: text.trim(),
                  replyToHandle,
                  createdAt: 'Just now',
                },
              ],
            }
          : p
      )
    );
    setNotifications((prev) => [
      {
        id: `not-${Date.now()}`,
        kind: 'reply',
        title: `${currentUser.fullName} ${replyToHandle ? `replied to @${replyToHandle}` : 'commented'}`,
        body: text.trim().slice(0, 80),
        createdAt: 'Just now',
        read: false,
        targetTab: 'feed',
      },
      ...prev.slice(0, 24),
    ]);
    awardXP(10, 2);
  };

  const addPost: CampusContextValue['addPost'] = (input) => {
    const newPost: FeedPost = {
      id: `post-${Date.now()}`,
      authorId: currentUser.id,
      collegeId: currentUser.collegeId,
      postType: input.postType,
      caption: input.caption,
      mediaUrl: input.mediaUrl,
      projectTitle: input.projectTitle,
      repoUrl: input.repoUrl,
      videoDuration: input.postType === 'reel' ? '0:28' : undefined,
      tags: input.tags,
      visibility: input.visibility,
      likes: 1,
      likedByMe: true,
      savedByMe: false,
      comments: [],
      createdAt: 'Just now',
      locationLabel: input.locationLabel || activeCollege.shortName,
    };
    setPosts((prev) => [newPost, ...prev]);
    awardXP(40, 15);
    showToast('Published to CampusVerse Feed! (+40 XP)');
  };

  // Learning Hubs
  const toggleJoinHub = (hubId: string) => {
    setLearningHubs((prev) =>
      prev.map((hub) => {
        if (hub.id !== hubId) return hub;
        const isMember = hub.memberIds.includes(currentUser.id);
        return {
          ...hub,
          memberIds: isMember
            ? hub.memberIds.filter((id) => id !== currentUser.id)
            : [...hub.memberIds, currentUser.id],
        };
      })
    );
    showToast('Updated Learning Hub membership');
  };

  const sendHubMessage = (hubId: string, channel: string, body: string) => {
    if (!body.trim()) return;
    setLearningHubs((prev) =>
      prev.map((hub) =>
        hub.id === hubId
          ? {
              ...hub,
              messages: [
                ...hub.messages,
                {
                  id: `hm-${Date.now()}`,
                  channel,
                  authorId: currentUser.id,
                  body: body.trim(),
                  timestamp: 'Just now',
                },
              ],
            }
          : hub
      )
    );
    awardXP(10, 2);
  };

  const voteHubPoll = (hubId: string, optionId: string) => {
    setLearningHubs((prev) =>
      prev.map((hub) => {
        if (hub.id !== hubId || hub.poll.votedOptionId) return hub;
        return {
          ...hub,
          poll: {
            ...hub.poll,
            votedOptionId: optionId,
            options: hub.poll.options.map((o) =>
              o.id === optionId ? { ...o, votes: o.votes + 1 } : o
            ),
          },
        };
      })
    );
    showToast('Poll vote recorded!');
  };

  const toggleHubTask = (hubId: string, taskId: string) => {
    setLearningHubs((prev) =>
      prev.map((hub) =>
        hub.id === hubId
          ? {
              ...hub,
              tasks: hub.tasks.map((t) =>
                t.id === taskId
                  ? { ...t, status: t.status === 'done' ? 'todo' : t.status === 'todo' ? 'doing' : 'done' }
                  : t
              ),
            }
          : hub
      )
    );
  };

  const toggleBookmarkHubResource = (hubId: string, resourceId: string) => {
    setLearningHubs((prev) =>
      prev.map((hub) =>
        hub.id === hubId
          ? {
              ...hub,
              resources: hub.resources.map((r) =>
                r.id === resourceId ? { ...r, bookmarked: !r.bookmarked } : r
              ),
            }
          : hub
      )
    );
  };

  const createLearningHub: CampusContextValue['createLearningHub'] = (input) => {
    const newHub: LearningHub = {
      id: `hub-${Date.now()}`,
      creatorId: currentUser.id,
      collegeId: currentUser.collegeId,
      name: input.name,
      category: input.category,
      accessType: input.accessType,
      description: input.description,
      accentGradient: 'from-fuchsia-500 via-purple-500 to-cyan-400',
      memberIds: [currentUser.id],
      channels: ['general', 'doubt-clearing', 'resources'],
      resources: [],
      messages: [
        {
          id: `hm-${Date.now()}`,
          channel: 'general',
          authorId: currentUser.id,
          body: `Welcome to ${input.name}! Introduce yourself and share what you are building or studying.`,
          timestamp: 'Just now',
        },
      ],
      poll: {
        id: `poll-${Date.now()}`,
        question: 'First live study session timing?',
        options: [
          { id: 'o1', label: 'Weekday Evening 6 PM', votes: 1 },
          { id: 'o2', label: 'Saturday Morning 11 AM', votes: 0 },
        ],
      },
      tasks: [{ id: `ht-${Date.now()}`, title: 'Pin syllabus & starter notes', assignee: currentUser.fullName.split(' ')[0], status: 'todo' }],
    };
    setLearningHubs((prev) => [newHub, ...prev]);
    awardXP(45, 15);
    showToast(`Created Learning Hub "${input.name}"!`);
  };

  const submitODRequest: CampusContextValue['submitODRequest'] = (input) => {
    const req: ODRequest = {
      id: `od-${Date.now()}`,
      studentId: currentUser.id,
      studentName: currentUser.fullName,
      collegeId: currentUser.collegeId,
      subjectCode: input.subjectCode,
      eventName: input.eventName,
      eventDate: input.eventDate,
      hours: input.hours,
      status: 'pending',
    };
    setOdRequests((prev) => [req, ...prev]);
    appendAudit('SUBMITTED_OD_REQUEST', `${input.subjectCode} • ${input.eventName}`);
    showToast('OD request submitted to Faculty/Admin portal');
  };

  const reviewODRequest = (odId: string, status: 'approved' | 'rejected') => {
    const target = odRequests.find((o) => o.id === odId);
    if (!target || target.status !== 'pending') return;
    setOdRequests((prev) => prev.map((o) => (o.id === odId ? { ...o, status } : o)));
    appendAudit(`OD_${status.toUpperCase()}`, `${target.studentName} (${target.subjectCode})`);
    showToast(`OD Request ${status} for ${target.studentName}`);
  };

  const publishAnnouncement: CampusContextValue['publishAnnouncement'] = (input) => {
    const next: Announcement = {
      id: `ann-${Date.now()}`,
      collegeId: activeCollegeId,
      authorName: currentUser.fullName,
      authorRole: currentUser.role,
      title: input.title,
      body: input.body,
      category: input.category,
      targetDepartment: input.targetDepartment,
      targetYear: input.targetYear,
      pinned: input.category === 'emergency',
      createdAt: 'Just now',
    };
    setAnnouncements((prev) => [next, ...prev]);
    appendAudit('PUBLISHED_ANNOUNCEMENT', `${input.category.toUpperCase()}: ${input.title}`);
    showToast('Institutional announcement broadcast!');
  };

  const toggleSaveHackathonEvent = (eventId: string) => {
    setHackathonEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, saved: !ev.saved } : ev))
    );
    showToast('Updated saved hackathons');
  };

  const createHackathonTeam: CampusContextValue['createHackathonTeam'] = (input) => {
    const teamId = `hack-${Date.now()}`;
    const newTeam: HackathonTeam = {
      id: teamId,
      creatorId: currentUser.id,
      collegeId: currentUser.collegeId,
      title: input.title,
      hackathonName: input.hackathonName,
      pitch: input.pitch,
      officialUrl: input.officialUrl || 'https://sih.gov.in',
      requirementsChecklist:
        input.requirementsChecklist && input.requirementsChecklist.length > 0
          ? input.requirementsChecklist
          : ['Problem Abstract PDF', 'Working Prototype Repo', 'Pitch Deck & Demo Video'],
      requiredSkills: input.requiredSkills,
      rolesNeeded: input.rolesNeeded,
      memberIds: [currentUser.id],
      maxMembers: input.maxMembers,
      crossCollegeOpen: input.crossCollegeOpen,
      deadline: input.deadline,
      prizePool: input.prizePool,
      milestones: [
        { id: `ms-${Date.now()}-1`, title: 'Problem Abstract & Architecture', done: false, dueDate: input.deadline },
        { id: `ms-${Date.now()}-2`, title: 'Working Prototype & Demo Video', done: false, dueDate: input.deadline },
      ],
      applications: [],
    };
    setHackathons((prev) => [newTeam, ...prev]);
    setThreads((prev) => [
      {
        id: `th-${teamId}`,
        type: 'squad',
        title: `${input.title.split('—')[0].trim()} Squad`,
        participantIds: [currentUser.id],
        teamId,
        hackathonName: input.hackathonName,
        unreadCount: 0,
        lastActivity: 'Just now',
      },
      ...prev,
    ]);
    awardXP(60, 20);
    showToast('Hackathon Team & Squad Chat created! (+60 XP)');
  };

  const applyToHackathon = (teamId: string, rolePitch: string) => {
    setHackathons((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? {
              ...t,
              applications: [
                ...t.applications,
                { id: `app-${Date.now()}`, applicantId: currentUser.id, rolePitch, status: 'pending', createdAt: 'Just now' },
              ],
            }
          : t
      )
    );
    awardXP(20, 5);
    showToast('Application sent to team lead! (+20 XP)');
  };

  const reviewHackathonApplication = (teamId: string, appId: string, status: 'accepted' | 'declined') => {
    setHackathons((prev) =>
      prev.map((team) => {
        if (team.id !== teamId) return team;
        const app = team.applications.find((a) => a.id === appId);
        const nextMembers =
          status === 'accepted' && app && !team.memberIds.includes(app.applicantId)
            ? [...team.memberIds, app.applicantId]
            : team.memberIds;
        return {
          ...team,
          memberIds: nextMembers,
          applications: team.applications.map((a) => (a.id === appId ? { ...a, status } : a)),
        };
      })
    );
    showToast(status === 'accepted' ? 'Teammate accepted into squad!' : 'Application declined');
  };

  const toggleMilestone = (teamId: string, milestoneId: string) => {
    setHackathons((prev) =>
      prev.map((team) =>
        team.id === teamId
          ? {
              ...team,
              milestones: team.milestones.map((m) =>
                m.id === milestoneId
                  ? { ...m, done: !m.done, submittedBy: !m.done ? currentUser.fullName : undefined }
                  : m
              ),
            }
          : team
      )
    );
  };

  const updateHackathonMilestone: CampusContextValue['updateHackathonMilestone'] = (teamId, milestoneId, updates) => {
    setHackathons((prev) =>
      prev.map((team) =>
        team.id === teamId
          ? {
              ...team,
              milestones: team.milestones.map((m) => (m.id === milestoneId ? { ...m, ...updates } : m)),
            }
          : team
      )
    );
    showToast('Updated hackathon submission tracker');
  };

  const addHackathonMilestone = (teamId: string, msTitle: string, dueDate: string) => {
    if (!msTitle.trim()) return;
    setHackathons((prev) =>
      prev.map((team) =>
        team.id === teamId
          ? {
              ...team,
              milestones: [
                ...team.milestones,
                { id: `ms-${Date.now()}`, title: msTitle.trim(), done: false, dueDate: dueDate || team.deadline },
              ],
            }
          : team
      )
    );
    showToast('Deliverable added to hackathon tracker');
  };

  const addHackathonDeadlineReminder = (teamId: string) => {
    const team = hackathons.find((h) => h.id === teamId);
    if (!team) return;
    const pending = team.milestones.filter((m) => !m.done);
    const nextItem = pending[0];
    const summaryTitle = nextItem
      ? `${team.hackathonName}: Submit "${nextItem.title}" (${pending.length} left${team.officialUrl ? ` • ${team.officialUrl}` : ''})`
      : `${team.hackathonName}: Final Submission Check (${team.officialUrl || 'Portal'})`;
    const due = nextItem?.dueDate || team.deadline;
    setReminders((prev) => {
      if (prev.some((r) => r.title === summaryTitle)) return prev;
      return [
        { id: `rem-hack-${Date.now()}`, title: summaryTitle, category: 'hackathon', dueDate: due, completed: false },
        ...prev,
      ];
    });
    const notifTitle = `Reminder set: ${team.hackathonName}`;
    setNotifications((prev) => {
      if (prev.some((n) => n.title === notifTitle)) return prev;
      return [
        {
          id: `not-hack-${Date.now()}`,
          kind: 'hackathon',
          title: notifTitle,
          body: nextItem
            ? `Next due (${due}): ${nextItem.title}. ${pending.length} deliverables remaining.`
            : `Final deadline ${team.deadline} scheduled.`,
          createdAt: 'Just now',
          read: false,
          targetTab: 'study',
        },
        ...prev,
      ];
    });
    showToast(`Reminder saved for ${due} (check Study & Quizzes)!`);
  };

  const addReminder: CampusContextValue['addReminder'] = (input) => {
    setReminders((prev) => [
      { id: `rem-${Date.now()}`, title: input.title, category: input.category, dueDate: input.dueDate, completed: false },
      ...prev,
    ]);
    showToast('Academic reminder scheduled');
  };

  const toggleReminder = (id: string) => {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)));
  };

  const deleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const saveQuizResult = (quizId: string, scoreLabel: string) => {
    setQuizzes((prev) => prev.map((q) => (q.id === quizId ? { ...q, lastScore: scoreLabel } : q)));
    awardXP(35, 15);
    showToast(`Quiz completed (${scoreLabel})! (+35 XP)`);
  };

  const addCustomQuiz = (quiz: CampusQuiz) => {
    setQuizzes((prev) => [quiz, ...prev]);
    showToast(`Added quiz "${quiz.title}"`);
  };

  const sendMessage = (
    threadId: string,
    body: string,
    attachment?: DirectMessage['attachment'],
    needType: DirectMessage['needType'] = 'general'
  ) => {
    if (!body.trim() && !attachment) return;
    const msg: DirectMessage = {
      id: `msg-${Date.now()}`,
      threadId,
      senderId: currentUser.id,
      body: body.trim() || `Shared ${attachment?.name}`,
      needType,
      attachment,
      deliveryStatus: 'sending',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, msg]);
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, lastActivity: 'Just now', unreadCount: 0 } : t))
    );
    void sendChatMessageApi(threadId, { ...msg, deliveryStatus: 'sent' } as unknown as Record<string, unknown>).then(
      (ok) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, deliveryStatus: ok ? 'sent' : 'failed' } : m))
        );
      }
    );
  };

  const retrySendMessage = (messageId: string) => {
    const target = messages.find((m) => m.id === messageId);
    if (!target) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, deliveryStatus: 'sending' } : m))
    );
    void sendChatMessageApi(target.threadId, {
      ...target,
      deliveryStatus: 'sent',
    } as unknown as Record<string, unknown>).then((ok) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, deliveryStatus: ok ? 'sent' : 'failed' } : m))
      );
      if (ok) showToast('Message sent!');
    });
  };

  const reactToMessage = (messageId: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              reactions: m.reactions?.includes(emoji)
                ? m.reactions.filter((r) => r !== emoji)
                : [...(m.reactions || []), emoji],
            }
          : m
      )
    );
  };

  const togglePinMessage = (messageId: string) => {
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, pinned: !m.pinned } : m)));
  };

  const toggleMuteThread = (threadId: string) => {
    setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, muted: !t.muted } : t)));
    showToast('Updated thread mute settings');
  };

  const openDirectChatWithUser = (userId: string, initialMessage?: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const existing = threads.find(
      (t) => t.type === 'direct' && t.participantIds.includes(currentUser.id) && t.participantIds.includes(userId)
    );
    let targetThreadId = existing?.id;
    if (existing) {
      setActiveThreadId(existing.id);
    } else {
      const newId = `th-${Date.now()}`;
      targetThreadId = newId;
      const newThread: MessageThread = {
        id: newId,
        type: 'direct',
        title: target.fullName,
        participantIds: [currentUser.id, userId],
        unreadCount: 0,
        lastActivity: initialMessage ? 'Just now' : 'New chat',
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(newId);
      void createChatThreadApi(newThread as unknown as Record<string, unknown>);
    }
    if (initialMessage?.trim() && targetThreadId) {
      sendMessage(targetThreadId, initialMessage.trim());
    }
    setActiveTab('messages');
  };

  const createGroupDiscussion: CampusContextValue['createGroupDiscussion'] = (input) => {
    const newId = `th-grp-${Date.now()}`;
    const members = Array.from(new Set([currentUser.id, ...input.participantIds]));
    const newThread: MessageThread = {
      id: newId,
      type: input.type,
      title: input.title,
      participantIds: members,
      needsTags: input.needsTags,
      hubId: input.hubId,
      hackathonName: input.hackathonName,
      teamId: input.teamId,
      unreadCount: 0,
      lastActivity: 'Just now',
    };
    const introMsg: DirectMessage = {
      id: `msg-init-${Date.now()}`,
      threadId: newId,
      senderId: currentUser.id,
      needType: 'general',
      body: `Started ${input.title} (${members.length} members). Share what you need, resources, or ideas here!`,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setThreads((prev) => [newThread, ...prev]);
    setMessages((prev) => [...prev, introMsg]);
    setActiveThreadId(newId);
    void createChatThreadApi(newThread as unknown as Record<string, unknown>);
    void sendChatMessageApi(newId, introMsg as unknown as Record<string, unknown>);
    showToast(`Created "${input.title}"`);
    return newId;
  };

  const openHubChat = (hubId: string) => {
    const hub = learningHubs.find((h) => h.id === hubId);
    if (!hub) return;
    const existing = threads.find((t) => t.type === 'hub_room' && t.hubId === hubId);
    if (existing) {
      setActiveThreadId(existing.id);
    } else {
      createGroupDiscussion({
        title: `${hub.name} Chat`,
        type: 'hub_room',
        participantIds: hub.memberIds,
        hubId: hub.id,
        needsTags: [hub.category, 'Study Notes', 'Doubts'],
      });
    }
    setActiveTab('messages');
  };

  const openHackathonAllChat = (hackathonName: string) => {
    const clean = hackathonName.trim();
    const existing = threads.find(
      (t) => t.type === 'hackathon_all' && (t.hackathonName || '').toLowerCase() === clean.toLowerCase()
    );
    if (existing) {
      setActiveThreadId(existing.id);
    } else {
      const matchingMembers = hackathons
        .filter((h) => h.hackathonName.toLowerCase() === clean.toLowerCase())
        .flatMap((h) => h.memberIds);
      createGroupDiscussion({
        title: `${clean} — All Squads`,
        type: 'hackathon_all',
        participantIds: matchingMembers.length > 0 ? matchingMembers : users.slice(0, 5).map((u) => u.id),
        hackathonName: clean,
        needsTags: ['Team Roles Needed', 'Rules & Deadlines', 'Submission Help'],
      });
    }
    setActiveTab('messages');
  };

  const createTeamFromChat = (threadId: string, teamTitle: string, hackName: string) => {
    const thread = threads.find((t) => t.id === threadId);
    if (!thread) return;
    const teamId = `hack-${Date.now()}`;
    const members = Array.from(new Set([currentUser.id, ...thread.participantIds]));
    const newTeam: HackathonTeam = {
      id: teamId,
      creatorId: currentUser.id,
      collegeId: currentUser.collegeId,
      title: teamTitle.trim() || `${thread.title} Build Squad`,
      hackathonName: hackName.trim() || 'Smart Campus GreenGrid Hack',
      pitch: `Formed directly from CampusVerse chat "${thread.title}". Collaborating across skills to ship before deadline.`,
      officialUrl: 'https://sih.gov.in',
      requirementsChecklist: ['Abstract PDF', 'GitHub Repo + Prototype', 'Pitch Deck & Video'],
      requiredSkills: ['React', 'Node.js', 'AI/ML'],
      rolesNeeded: ['Presenter'],
      memberIds: members,
      maxMembers: Math.max(4, members.length),
      crossCollegeOpen: true,
      deadline: 'Dec 18, 2026',
      prizePool: '₹3,00,000',
      milestones: [
        { id: `ms-${Date.now()}-1`, title: 'Problem Abstract & Tech Plan', done: false, dueDate: 'Dec 10, 2026' },
        { id: `ms-${Date.now()}-2`, title: 'Working Prototype & Demo Video', done: false, dueDate: 'Dec 17, 2026' },
      ],
      applications: [],
    };
    setHackathons((prev) => [newTeam, ...prev]);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, teamId, hackathonName: newTeam.hackathonName, type: 'squad' } : t
      )
    );
    awardXP(50, 15);
    showToast(`Team "${newTeam.title}" created from chat! (+50 XP)`);
  };

  const toggleRegisterOpportunity = (oppId: string) => {
    setOpportunities((prev) =>
      prev.map((o) => {
        if (o.id !== oppId) return o;
        const nextReg = !o.registered;
        return {
          ...o,
          registered: nextReg,
          spotsLeft: o.spotsLeft !== undefined ? Math.max(0, o.spotsLeft + (nextReg ? -1 : 1)) : undefined,
        };
      })
    );
    awardXP(25, 10);
    showToast('Updated event / opportunity registration! (+25 XP)');
  };

  const createSafetyCheckIn: CampusContextValue['createSafetyCheckIn'] = (input) => {
    const checkIn: SafetyCheckIn = {
      id: `chk-${Date.now()}`,
      userId: currentUser.id,
      collegeId: activeCollegeId,
      zoneName: input.zoneName,
      xPct: input.xPct,
      yPct: input.yPct,
      isEmergency: input.isEmergency,
      sharedWithIds: input.sharedWithIds,
      expiresAtLabel: `Expires in ${input.durationMinutes}m`,
      active: true,
    };
    setSafetyCheckIns((prev) => [checkIn, ...prev.filter((c) => c.userId !== currentUser.id)]);
    appendAudit(
      input.isEmergency ? 'EMERGENCY_SOS_SHARE' : 'OPT_IN_SAFETY_CHECKIN',
      `${input.zoneName} (${input.sharedWithIds.length} trusted contacts)`
    );
    showToast(
      input.isEmergency
        ? 'Emergency location alert shared with trusted contacts & Campus Safety!'
        : `Voluntary check-in active at ${input.zoneName}`
    );
  };

  const stopSafetySharing = () => {
    setSafetyCheckIns((prev) => prev.filter((c) => c.userId !== currentUser.id));
    showToast('Live location sharing stopped immediately.');
  };

  const toggleFriendUser = (targetId: string) => {
    if (targetId === currentUser.id) return;
    const isFriend = friendIds.includes(targetId);
    const target = users.find((u) => u.id === targetId);
    if (!connectedUserIds.includes(targetId)) {
      setConnectedUserIds((prev) => [...prev, targetId]);
    }
    setFriendIds((prev) =>
      isFriend ? prev.filter((id) => id !== targetId) : [...prev, targetId]
    );
    showToast(
      isFriend
        ? `Removed ${target?.fullName || 'peer'} from Close Friends`
        : `Added ${target?.fullName || 'peer'} as Close Friend!`
    );
  };

  const updateMySnapPresence: CampusContextValue['updateMySnapPresence'] = (input) => {
    setNearbyPresences((prev) => {
      const rest = prev.filter((p) => p.userId !== currentUser.id);
      if (input.visibilityScope === 'ghost') {
        return rest;
      }
      const next: NearbyPresence = {
        userId: currentUser.id,
        collegeId: currentUser.collegeId,
        approxZone: input.approxZone,
        approxCity: activeCollege.city,
        approxCountry: 'India',
        approxDistanceMeters: 0,
        xPct: input.xPct,
        yPct: input.yPct,
        worldX: 71.5,
        worldY: 42.8,
        indiaX: 32.5,
        indiaY: 78.5,
        googleMapsQuery: activeCollege.googleMapsQuery || `${activeCollege.city}, India`,
        moodStatus: input.moodStatus || 'On Campus',
        visibilityScope: input.visibilityScope,
        expiresAtLabel: `Active • ${input.durationMinutes}m left`,
        updatedAt: 'Just now',
      };
      return [next, ...rest];
    });
    appendAudit(
      'UPDATED_SNAP_PRESENCE',
      input.visibilityScope === 'ghost'
        ? 'Ghost Mode (Location Hidden)'
        : `${input.approxZone} (${input.visibilityScope})`
    );
    showToast(
      input.visibilityScope === 'ghost'
        ? 'Ghost Mode enabled — your campus location is hidden.'
        : `Snap Radar active at ${input.approxZone} (${input.durationMinutes}m)`
    );
  };

  const sendMeetupWave = (targetUserId: string, customNote?: string) => {
    const target = users.find((u) => u.id === targetUserId);
    if (!target) return;
    const note = customNote || `👋 Waved at you from Campus Snap Radar! Want to meet up around ${activeCollege.shortName}?`;
    const existing = threads.find(
      (t) =>
        t.type === 'direct' &&
        t.participantIds.includes(currentUser.id) &&
        t.participantIds.includes(targetUserId)
    );
    if (existing) {
      sendMessage(existing.id, note);
    } else {
      const newId = `th-${Date.now()}`;
      setThreads((prev) => [
        {
          id: newId,
          type: 'direct',
          title: target.fullName,
          participantIds: [currentUser.id, targetUserId],
          unreadCount: 0,
          lastActivity: 'Just now',
        },
        ...prev,
      ]);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          threadId: newId,
          senderId: currentUser.id,
          body: note,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }
    awardXP(10, 5);
    showToast(`Sent 👋 Meetup Wave to ${target.fullName}! (+10 XP)`);
  };

  const updateMyPrivacy = (updates: Partial<PrivacySettings>) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, privacy: { ...u.privacy, ...updates } } : u))
    );
    appendAudit('UPDATED_PRIVACY_CONSENT', Object.keys(updates).join(', '));
    showToast('Privacy & consent preferences saved');
  };

  const updateMyProfile = (updates: Partial<CampusUser>) => {
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u)));
    showToast('Profile updated');
  };

  const refreshHackathonCampaign = async () => {
    const camp = await fetchHackathonCampaignApi(authToken, currentUser.id);
    if (camp) setHackathonCampaign(camp);
  };

  const enterCampaignPrizeDraw: CampusContextValue['enterCampaignPrizeDraw'] = async () => {
    if (isSignedOut) {
      openLoginFlow('/hackathon');
      showToast('Sign in with a verified student account to enter the 1-like prize draw.');
      return { ok: false, requiresAuth: true, error: 'Sign in required' };
    }
    const res = await likeHackathonCampaignApi(authToken);
    if (res.campaign) setHackathonCampaign(res.campaign);
    if (res.requiresAuth) {
      openLoginFlow('/hackathon');
      showToast(res.error || 'Please sign in to enter the prize draw.');
      return { ok: false, requiresAuth: true, error: res.error };
    }
    if (res.alreadyEntered) {
      showToast('Already entered! One verified like per student counts.');
      return { ok: false, alreadyEntered: true, error: res.error };
    }
    if (!res.ok) {
      showToast(res.error || 'Could not enter prize draw right now.');
      return { ok: false, error: res.error };
    }
    awardXP(35, 15);
    showToast('Entered Hackathon Prize Draw! (+35 XP)');
    return { ok: true };
  };

  const drawCampaignWinner: CampusContextValue['drawCampaignWinner'] = async (redraw = false) => {
    if (isSignedOut) {
      openLoginFlow('/hackathon');
      showToast('Sign in as Buildathon Host or Campus Admin to draw winner.');
      return { ok: false, error: 'Authentication required' };
    }
    const res = await drawHackathonWinnerApi(authToken, redraw);
    if (res.campaign) setHackathonCampaign(res.campaign);
    if (!res.ok) {
      showToast(res.error || 'Winner draw could not complete.');
      return { ok: false, error: res.error };
    }
    if (res.campaign?.winner) {
      showToast(`Server Prize Winner Picked: ${res.campaign.winner.fullName}!`);
    }
    return { ok: true };
  };

  const toggleJoinCampaignHub = async () => {
    const wasJoined =
      hackathonCampaign.joinedHubByMe || hackathonCampaign.hubMemberIds.includes(currentUser.id);
    localWriteLockUntilRef.current = Date.now() + 2500;
    setHackathonCampaign((prev) => {
      const nextIds = wasJoined
        ? prev.hubMemberIds.filter((id) => id !== currentUser.id)
        : Array.from(new Set([...prev.hubMemberIds, currentUser.id]));
      return {
        ...prev,
        hubMemberIds: nextIds,
        hubMemberCount: nextIds.length,
        joinedHubByMe: !wasJoined,
      };
    });
    const res = await toggleJoinHackathonHubApi(
      authToken,
      currentUser.id,
      wasJoined ? 'leave' : 'join'
    );
    if (res.campaign) setHackathonCampaign(res.campaign);
    if (!wasJoined) awardXP(25, 10);
    showToast(wasJoined ? 'Left Buildathon Arena Hub' : 'Joined Buildathon Arena Hub! (+25 XP)');
  };

  const sendCampaignConnectRequest = async (targetUserId: string, note?: string) => {
    if (targetUserId === currentUser.id) return false;
    const targetUser = users.find((u) => u.id === targetUserId);
    const targetName = targetUser?.fullName || hackathonCampaign.hostName || 'Buildathon Host';
    const res = await sendHackathonConnectApi(authToken, {
      action: 'send',
      fromUserId: currentUser.id,
      fromName: currentUser.fullName,
      targetUserId,
      targetName,
      note,
    });
    if (res.campaign) setHackathonCampaign(res.campaign);
    if (res.ok) {
      showToast(
        res.alreadyRequested
          ? `Connect request already active with ${targetName}`
          : `Connect request sent to ${targetName}!`
      );
      return true;
    }
    showToast(res.error || 'Could not send connect request.');
    return false;
  };

  const withdrawCampaignConnectRequest = async (targetUserId: string) => {
    if (targetUserId === currentUser.id) return false;
    const targetUser = users.find((u) => u.id === targetUserId);
    const targetName = targetUser?.fullName || hackathonCampaign.hostName || 'Peer';
    const res = await sendHackathonConnectApi(authToken, {
      action: 'withdraw',
      fromUserId: currentUser.id,
      targetUserId,
    });
    if (res.campaign) setHackathonCampaign(res.campaign);
    if (res.ok) {
      showToast(`Withdrew connect request to ${targetName}`);
      return true;
    }
    showToast(res.error || 'Could not withdraw connect request.');
    return false;
  };

  const acceptCampaignConnectRequest = async (fromUserId: string, requestId?: string) => {
    if (fromUserId === currentUser.id) return false;
    const peer = users.find((u) => u.id === fromUserId);
    const res = await sendHackathonConnectApi(authToken, {
      action: 'accept',
      requestId,
      fromUserId,
      targetUserId: currentUser.id,
    });
    if (res.campaign) setHackathonCampaign(res.campaign);
    if (!connectedUserIds.includes(fromUserId)) {
      setConnectedUserIds((prev) => Array.from(new Set([...prev, fromUserId])));
    }
    if (res.ok) {
      showToast(`Accepted connect request from ${peer?.fullName || 'peer'}!`);
      return true;
    }
    showToast(res.error || 'Could not accept connect request.');
    return false;
  };

  const sendCampaignTeamInvite: CampusContextValue['sendCampaignTeamInvite'] = async (payload) => {
    const res = await createHackathonInviteApi(authToken, {
      senderId: currentUser.id,
      senderName: currentUser.fullName,
      senderCollege: activeCollege.code || activeCollege.shortName,
      recipientId: payload.recipientId,
      recipientName: payload.recipientName,
      roleOffered: payload.roleOffered,
      message: payload.message,
    });
    if (res.campaign) setHackathonCampaign(res.campaign);
    if (!res.ok) {
      showToast(res.error || 'Could not post team-up invite.');
      return false;
    }
    awardXP(20, 5);
    showToast(`Team-up invite sent to ${payload.recipientName}! (+20 XP)`);
    return true;
  };

  const replyToCampaignInvite: CampusContextValue['replyToCampaignInvite'] = async (
    inviteId,
    text,
    isQuickReply = false
  ) => {
    const res = await replyHackathonInviteApi(authToken, inviteId, {
      authorId: currentUser.id,
      authorName: currentUser.fullName,
      text,
      isQuickReply,
    });
    if (res.campaign) setHackathonCampaign(res.campaign);
    if (!res.ok) {
      showToast(res.error || 'Could not send invite reply.');
      return false;
    }
    awardXP(10, 2);
    showToast('Team reply delivered!');
    return true;
  };

  return (
    <CampusContext.Provider
      value={{
        activeTab,
        setActiveTab,
        authToken,
        setAuthToken,
        authReady,
        isSignedOut,
        signOut,
        openLoginFlow,
        colleges,
        activeCollegeId,
        setActiveCollegeId,
        activeCollege,
        users,
        currentUser,
        loginSuccessApply,
        exportMyData,
        resetLocalWorkspace,
        submitStudentRegistration,
        resubmitVerification,
        verifications,
        reviewVerification,
        registerNewCollege,
        connectedUserIds,
        toggleConnectUser,
        friendIds,
        toggleFriendUser,
        nearbyPresences,
        updateMySnapPresence,
        sendMeetupWave,
        stories,
        markStorySeen,
        addStory,
        posts,
        toggleLikePost,
        toggleSavePost,
        reportPost,
        dismissPostReport,
        deletePost,
        addComment,
        blockedUserIds,
        toggleBlockUser,
        notifications,
        markAllNotificationsRead,
        addPost,
        learningHubs,
        toggleJoinHub,
        sendHubMessage,
        voteHubPoll,
        toggleHubTask,
        toggleBookmarkHubResource,
        createLearningHub,
        odRequests,
        submitODRequest,
        reviewODRequest,
        announcements,
        publishAnnouncement,
        hackathons,
        hackathonEvents,
        hackathonCampaign,
        refreshHackathonCampaign,
        enterCampaignPrizeDraw,
        drawCampaignWinner,
        toggleJoinCampaignHub,
        sendCampaignConnectRequest,
        withdrawCampaignConnectRequest,
        acceptCampaignConnectRequest,
        sendCampaignTeamInvite,
        replyToCampaignInvite,
        toggleSaveHackathonEvent,
        createHackathonTeam,
        applyToHackathon,
        reviewHackathonApplication,
        toggleMilestone,
        updateHackathonMilestone,
        addHackathonMilestone,
        addHackathonDeadlineReminder,
        reminders,
        addReminder,
        toggleReminder,
        deleteReminder,
        quietHoursEnabled,
        setQuietHoursEnabled,
        quizzes,
        saveQuizResult,
        addCustomQuiz,
        threads,
        messages,
        activeThreadId,
        setActiveThreadId,
        sendMessage,
        retrySendMessage,
        reactToMessage,
        togglePinMessage,
        toggleMuteThread,
        openDirectChatWithUser,
        createGroupDiscussion,
        openHubChat,
        openHackathonAllChat,
        createTeamFromChat,
        opportunities,
        toggleRegisterOpportunity,
        safetyCheckIns,
        createSafetyCheckIn,
        stopSafetySharing,
        updateMyPrivacy,
        updateMyProfile,
        auditLogs,
        cloudStatus,
        serverHydrated,
        serverSyncError,
        retryServerSync,
        theme,
        toggleTheme,
        syncAdminOverview,
        toastMessage,
        showToast,
        viewingStoryId,
        setViewingStoryId,
        isCreateModalOpen,
        setIsCreateModalOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        switchAccountFlow,
      }}
    >
      {children}
    </CampusContext.Provider>
  );
};

export function useCampus() {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus must be used inside CampusProvider');
  return ctx;
}
