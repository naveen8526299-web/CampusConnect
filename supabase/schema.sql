-- ============================================================================
-- CAMPUSVERSE: Multi-College Smart Campus, Learning & Networking Schema
-- PostgreSQL + Supabase Auth + Private Identity Vault + Row Level Security
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Verified Institutions / Multi-College Workspaces
create table if not exists colleges (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  city text not null,
  domain text unique not null,
  verified boolean not null default true,
  accent_gradient text default 'from-fuchsia-500 via-violet-500 to-cyan-500',
  departments text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 2. Verified Student, Faculty & Administration Profiles
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  college_id uuid not null references colleges(id) on delete cascade,
  role text not null check (role in ('student', 'faculty', 'hod', 'college_admin', 'super_admin')),
  verification_status text not null check (verification_status in ('pending_verification', 'under_review', 'approved', 'rejected')) default 'pending_verification',
  full_name text not null,
  handle text unique not null,
  avatar_url text,
  department text not null,
  degree text default 'B.Tech',
  academic_year text,
  section text,
  designation text,
  bio text,
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  certifications text[] not null default '{}',
  github_url text,
  linkedin_url text,
  portfolio_url text,
  projects jsonb not null default '[]',
  mentorship_available boolean not null default false,
  open_to_hackathons boolean not null default true,
  privacy_settings jsonb not null default '{"showEmail": false, "showPhone": false, "showAttendance": false, "showLocation": false, "allowCrossCollegeConnect": true}',
  xp integer not null default 120,
  coins integer not null default 50,
  level integer not null default 1,
  created_at timestamptz not null default now()
);

-- 3. Private Student Verification Vault (ID Card Front/Back + Selfie)
-- Strictly separated from public profiles; only college admins can review.
create table if not exists student_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  college_id uuid not null references colleges(id) on delete cascade,
  roll_number text not null,
  selfie_storage_path text not null,
  id_front_storage_path text not null,
  id_back_storage_path text not null,
  status text not null check (status in ('pending_verification', 'under_review', 'approved', 'rejected')) default 'pending_verification',
  rejection_reason text,
  reviewed_by uuid references profiles(id),
  retention_delete_after timestamptz not null default (now() + interval '90 days'),
  created_at timestamptz not null default now()
);

-- 4. Social Connections & Follows
create table if not exists connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references profiles(id) on delete cascade,
  target_id uuid not null references profiles(id) on delete cascade,
  status text not null check (status in ('pending', 'connected', 'blocked')) default 'connected',
  created_at timestamptz not null default now(),
  unique (requester_id, target_id)
);

-- 5. Educational Posts, Reels & 24h Stories
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  college_id uuid not null references colleges(id) on delete cascade,
  post_type text not null check (post_type in ('photo', 'reel', 'project', 'achievement', 'article')),
  caption text not null,
  media_url text,
  tags text[] not null default '{}',
  visibility text not null check (visibility in ('public_cross_college', 'campus_only', 'department_only')) default 'public_cross_college',
  likes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  college_id uuid not null references colleges(id) on delete cascade,
  title text not null,
  media_url text not null,
  category text not null default 'campus_life',
  is_highlight boolean not null default false,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

-- 6. Learning Hubs, Polls & Task Boards
create table if not exists learning_hubs (
  id uuid primary key default gen_random_uuid(),
  college_id uuid references colleges(id) on delete set null,
  creator_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  topic text not null,
  access_type text not null check (access_type in ('public', 'private', 'invite_only')) default 'public',
  description text not null,
  channels text[] not null default '{"general","doubts","resources"}',
  created_at timestamptz not null default now()
);

-- 7. Smart AttendanceGuard (Authoritative Institutional Records)
create table if not exists attendance_subjects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  college_id uuid not null references colleges(id) on delete cascade,
  subject_code text not null,
  subject_name text not null,
  attended_classes integer not null default 0,
  total_classes integer not null default 0,
  od_classes integer not null default 0,
  required_pct numeric(5,2) not null default 75.00
);

create table if not exists od_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  college_id uuid not null references colleges(id) on delete cascade,
  subject_code text not null,
  event_name text not null,
  event_date date not null,
  hours integer not null default 2,
  status text not null check (status in ('pending', 'approved', 'rejected')) default 'pending',
  reviewed_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- 8. Announcements, Hackathons, Reminders, Quizzes & Safety
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references colleges(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null,
  target_department text,
  target_year text,
  created_at timestamptz not null default now()
);

create table if not exists hackathon_teams (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references profiles(id) on delete cascade,
  college_id uuid not null references colleges(id) on delete cascade,
  title text not null,
  hackathon_name text not null,
  pitch text not null,
  required_skills text[] not null default '{}',
  cross_college_open boolean not null default true,
  max_members integer not null default 4,
  milestones jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table if not exists safety_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  college_id uuid not null references colleges(id) on delete cascade,
  zone_name text not null,
  is_emergency boolean not null default false,
  shared_with uuid[] not null default '{}',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references colleges(id) on delete cascade,
  actor_id uuid references profiles(id),
  action text not null,
  target_resource text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table colleges enable row level security;
alter table profiles enable row level security;
alter table student_verifications enable row level security;
alter table posts enable row level security;
alter table learning_hubs enable row level security;
alter table attendance_subjects enable row level security;
alter table announcements enable row level security;
alter table safety_checkins enable row level security;
alter table audit_logs enable row level security;

create policy "Approved users view verified colleges"
  on colleges for select using (auth.role() = 'authenticated');

create policy "Private verification docs visible only to owner or own college admin"
  on student_verifications for select using (
    user_id = auth.uid()
    or exists (
      select 1 from profiles p
      where p.id = auth.uid()
        and (
          p.role = 'super_admin'
          or (p.college_id = student_verifications.college_id and p.role in ('college_admin', 'hod'))
        )
    )
  );

create policy "Only authorized faculty or admin update official attendance"
  on attendance_subjects for update using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid()
        and p.college_id = attendance_subjects.college_id
        and p.role in ('faculty', 'hod', 'college_admin', 'super_admin')
    )
  );

create policy "Safety check-ins visible only to explicit shared contacts before expiry"
  on safety_checkins for select using (
    expires_at > now() and (user_id = auth.uid() or auth.uid() = any(shared_with))
  );

-- 8. CampusVerse Backend Fast Key-Value Store (used automatically by server/index.js)
create table if not exists campusverse_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table campusverse_kv enable row level security;
drop policy if exists "CampusVerse backend kv access" on campusverse_kv;
create policy "CampusVerse backend kv access"
  on campusverse_kv for all
  using (true)
  with check (true);
