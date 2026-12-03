export type UserRole = 'student' | 'faculty' | 'hod' | 'college_admin' | 'super_admin';

export type VerificationStatus = 'pending_verification' | 'under_review' | 'approved' | 'rejected';

export type NavTab =
  | 'feed'
  | 'explore'
  | 'world_map'
  | 'reels'
  | 'hubs'
  | 'messages'
  | 'hackathon'
  | 'hackathons'
  | 'study'
  | 'campus_hub'
  | 'gemini_ai'
  | 'profile'
  | 'login'
  | 'signup'
  | 'forgot_password'
  | 'reset_password';

export interface College {
  id: string;
  code: string;
  name: string;
  shortName: string;
  city: string;
  domain: string;
  verified: boolean;
  accentGradient: string;
  departments: string[];
  studentsCount: number;
  facultyCount: number;
  lat?: number;
  lng?: number;
  googleMapsQuery?: string;
}

export interface PrivacySettings {
  showEmail: boolean;
  showPhone: boolean;
  showLocation: boolean;
  allowCrossCollegeConnect: boolean;
  showProjectsPublicly: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  summary: string;
  techStack: string[];
  badge?: string;
  repoUrl?: string;
}

export interface CampusUser {
  id: string;
  collegeId: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  fullName: string;
  handle: string;
  avatarUrl: string;
  coverGradient: string;
  department: string;
  degree?: string;
  academicYear?: string;
  section?: string;
  rollNumber?: string;
  designation?: string;
  qualifications?: string;
  subjectsHandled?: string[];
  researchInterests?: string[];
  mentorshipAvailable?: boolean;
  bio: string;
  skills: string[];
  interests: string[];
  internshipInterests: string[];
  certifications: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  hackathonCount: number;
  projects: ProjectItem[];
  openToHackathons: boolean;
  verified: boolean;
  followersCount: number;
  followingCount: number;
  isOnline: boolean;
  xp: number;
  coins: number;
  level: number;
  privacy: PrivacySettings;
}

export interface VerificationSubmission {
  id: string;
  userId: string;
  collegeId: string;
  fullName: string;
  maskedPhone: string;
  department: string;
  degree: string;
  academicYear: string;
  section: string;
  rollNumber: string;
  selfieDataUrl: string;
  idFrontDataUrl: string;
  idBackDataUrl: string;
  status: VerificationStatus;
  rejectionReason?: string;
  submittedAt: string;
}

export interface StoryItem {
  id: string;
  authorId: string;
  collegeId: string;
  title: string;
  subtitle: string;
  mediaUrl: string;
  category: 'campus_life' | 'hackathon' | 'lab_demo' | 'club_event' | 'achievement';
  timestamp: string;
  seen?: boolean;
  isHighlight?: boolean;
}

export interface PostComment {
  id: string;
  authorId: string;
  text: string;
  replyToHandle?: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  collegeId: string;
  postType: 'photo' | 'reel' | 'project' | 'achievement' | 'article';
  caption: string;
  mediaUrl: string;
  videoDuration?: string;
  projectTitle?: string;
  repoUrl?: string;
  tags: string[];
  visibility: 'public_cross_college' | 'campus_only' | 'department_only';
  likes: number;
  likedByMe?: boolean;
  savedByMe?: boolean;
  reported?: boolean;
  comments: PostComment[];
  createdAt: string;
  locationLabel?: string;
}

export interface HubMessage {
  id: string;
  channel: string;
  authorId: string;
  body: string;
  timestamp: string;
}

export interface HubPoll {
  id: string;
  question: string;
  options: { id: string; label: string; votes: number }[];
  votedOptionId?: string;
}

export interface HubTask {
  id: string;
  title: string;
  assignee: string;
  status: 'todo' | 'doing' | 'done';
}

export interface LearningHub {
  id: string;
  collegeId?: string;
  creatorId: string;
  name: string;
  category: string;
  accessType: 'public' | 'private' | 'invite_only';
  description: string;
  accentGradient: string;
  memberIds: string[];
  channels: string[];
  resources: { id: string; title: string; type: 'PDF' | 'Code' | 'Notes' | 'Link'; bookmarked?: boolean }[];
  messages: HubMessage[];
  poll: HubPoll;
  tasks: HubTask[];
}

export interface ODRequest {
  id: string;
  studentId: string;
  studentName: string;
  collegeId: string;
  subjectCode: string;
  eventName: string;
  eventDate: string;
  hours: number;
  status: 'pending' | 'approved' | 'rejected';
}

export interface Announcement {
  id: string;
  collegeId: string;
  authorName: string;
  authorRole: UserRole;
  title: string;
  body: string;
  category: 'college' | 'department' | 'year' | 'faculty' | 'holiday' | 'emergency' | 'exam' | 'workshop';
  targetDepartment?: string;
  targetYear?: string;
  pinned?: boolean;
  createdAt: string;
}

export interface HackathonApplication {
  id: string;
  applicantId: string;
  rolePitch: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface HackathonMilestone {
  id: string;
  title: string;
  done: boolean;
  dueDate?: string;
  submissionUrl?: string;
  submittedBy?: string;
}

export interface HackathonTeam {
  id: string;
  creatorId: string;
  collegeId: string;
  title: string;
  hackathonName: string;
  pitch: string;
  officialUrl?: string;
  requirementsChecklist?: string[];
  requiredSkills: string[];
  rolesNeeded: string[];
  memberIds: string[];
  maxMembers: number;
  crossCollegeOpen: boolean;
  deadline: string;
  prizePool: string;
  milestones: HackathonMilestone[];
  applications: HackathonApplication[];
}

export interface HackathonEventListing {
  id: string;
  name: string;
  theme: string;
  dateLabel: string;
  location: string;
  eligibility: string;
  prizePool: string;
  officialUrl?: string;
  requirementsChecklist?: string[];
  saved?: boolean;
}

export interface CampaignLikeEntry {
  userId: string;
  fullName: string;
  handle: string;
  collegeId: string;
  likedAt: string;
}

export interface CampaignWinner {
  drawId: string;
  userId: string;
  fullName: string;
  handle: string;
  collegeId: string;
  pickedAt: string;
  pickedBy?: string;
  entryCountAtDraw: number;
  method: string;
}

export interface CampaignConnectRequest {
  id: string;
  fromUserId: string;
  fromName: string;
  targetUserId: string;
  targetName: string;
  note: string;
  status: 'pending' | 'accepted';
  createdAt: string;
}

export interface CampaignInviteReply {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  isQuickReply?: boolean;
  createdAt: string;
}

export interface CampaignTeamInvite {
  id: string;
  senderId: string;
  senderName: string;
  senderCollege: string;
  recipientId: string;
  recipientName: string;
  roleOffered: string;
  message: string;
  replies: CampaignInviteReply[];
  createdAt: string;
}

export interface HackathonCampaign {
  id: string;
  title: string;
  subtitle: string;
  alertBanner: string;
  endDateIso: string;
  prizePool: string;
  location: string;
  hostUserId: string;
  hostName: string;
  hostCollegeShort: string;
  hubId: string;
  hubName: string;
  likedEntries: CampaignLikeEntry[];
  likesCount: number;
  likedByMe: boolean;
  winner: CampaignWinner | null;
  drawHistory: CampaignWinner[];
  hubMemberIds: string[];
  hubMemberCount: number;
  joinedHubByMe: boolean;
  connectRequests: CampaignConnectRequest[];
  teamInvites: CampaignTeamInvite[];
}

export interface AcademicReminder {
  id: string;
  title: string;
  category: 'assignment' | 'project' | 'hackathon' | 'exam' | 'lab' | 'meeting';
  dueDate: string;
  completed: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CampusQuiz {
  id: string;
  title: string;
  topic: string;
  durationMinutes: number;
  questions: QuizQuestion[];
  lastScore?: string;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  senderId: string;
  body: string;
  needType?: 'general' | 'need_help' | 'can_offer' | 'milestone';
  attachment?: { name: string; kind: 'code' | 'pdf' | 'image'; previewUrl?: string };
  reactions?: string[];
  pinned?: boolean;
  deliveryStatus?: 'sending' | 'sent' | 'failed';
  createdAt: string;
}

export interface MessageThread {
  id: string;
  type: 'direct' | 'squad' | 'class_group' | 'group_discussion' | 'hub_room' | 'hackathon_all';
  title: string;
  participantIds: string[];
  teamId?: string;
  hubId?: string;
  hackathonName?: string;
  needsTags?: string[];
  unreadCount: number;
  lastActivity: string;
  muted?: boolean;
}

export interface SafetyCheckIn {
  id: string;
  userId: string;
  collegeId: string;
  zoneName: string;
  xPct: number;
  yPct: number;
  isEmergency: boolean;
  sharedWithIds: string[];
  expiresAtLabel: string;
  active: boolean;
}

export interface CampusOpportunity {
  id: string;
  collegeId: string;
  title: string;
  category: 'tech_club' | 'cultural_club' | 'sports' | 'workshop' | 'internship' | 'placement' | 'competition';
  organizer: string;
  dateLabel: string;
  location: string;
  description: string;
  spotsLeft?: number;
  registered?: boolean;
  certificateIncluded?: boolean;
}

export type SnapVisibilityMode = 'ghost' | 'friends_only' | 'same_college_nearby';

export interface NearbyPresence {
  userId: string;
  collegeId: string;
  approxZone: string;
  approxCity: string;
  approxCountry?: string;
  approxDistanceMeters: number;
  xPct: number;
  yPct: number;
  worldX: number;
  worldY: number;
  indiaX: number;
  indiaY: number;
  googleMapsQuery: string;
  moodStatus: string;
  visibilityScope: SnapVisibilityMode;
  expiresAtLabel: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  kind: 'like' | 'reply' | 'wave' | 'connect' | 'verification' | 'hackathon';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  targetTab: NavTab;
}

export interface AuditLogEntry {
  id: string;
  collegeId: string;
  actorName: string;
  actorRole: UserRole | 'guest' | 'system';
  action: string;
  targetResource: string;
  timestamp: string;
}
