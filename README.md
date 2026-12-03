# CampusVerse — The Unified Smart Campus & Student Networking Ecosystem

**Live Website:** https://campusverse-five.vercel.app  
**Repository:** https://github.com/naveen8526299-web/CampusConnect

CampusVerse is a smart campus social, collaboration, and productivity platform built for multi-college student communities around Rathinam College & Coimbatore. It pairs HttpOnly-cookie authentication (plus scrypt salted password hashing and single-use expiring password resets) with an interactive React Three Fiber & Three.js 3D campus showcase, `/hackathon` event hub and feed poster, verified campus feed & reels, real-time messaging, learning hubs, Gemini AI assistance, and a 50 km interactive Coimbatore campus radar.

## Key Features
- **3D Interactive Hero & `/hackathon` Poster Card:** Lazy-loaded Three.js WebGL orbital campus globe + React Three Fiber 3D blocky toy student character (cap, hoodie, waving arm, orbiting icon badges, pointer-follow rotation, idle bob, click-to-celebrate confetti) with low-power / `prefers-reduced-motion` static fallbacks, live database countdown timer, `"Hackathon alert"` banner, 1-like-per-verified-user DB prize draw with server-side winner selection, Connect requests, Hub membership counter, team-up invites with quick replies & typing indicator, and copyable `/hackathon` join links.
- **Secure Authentication & Protected Routes:** Dedicated `/login`, `/signup`, `/forgot-password`, and `/reset-password` pages with inline validation, show/hide password controls, optional `"Remember me"` cookie lifetime toggle (`30d` vs session), server-side salted `scrypt` hashing, SHA-256 single-use expiring (`30m`) password reset tokens, zero client password or token persistence, full session/cache clearing on logout, and protected-route redirect restoration.
- **Verified Campus Feed & 50 km Coimbatore Radar:** Animated radar sweep, pulsing pins, `5–50 km` filter slider, skeleton loaders, optimistic likes/comments, infinite scroll, and light/dark CSS variable theme toggle.
- **Chats, Hackathons & Learning Hubs:** Delivery/retry message states, typing indicator, task progress rings, resource bookmarks, `⌘K` command palette, and installable PWA (`manifest.json`, `/sw.js`, `/campusverse-icon.svg`).

## Local Setup

```bash
npm install
npm run dev
```

- **Frontend:** http://localhost:5173/feed
- **Backend API:** http://127.0.0.1:3001

### Demo Credentials (Email or Mobile + Password)
- **Verified Student (Aarav Menon):** `aarav.menon@rathinam.edu` or `9876543210` / `Campus@123`
- **Faculty Mentor (Dr. Meera):** `meera.krishnan@rathinam.edu` or `9876500002` / `Faculty@123`
- **College Admin (Prof. Vikram):** `vikram.sethi@rathinam.edu` or `9876500001` / `Admin@123`

## Scripts & Verification

```bash
npm test          # Backend crypto, auth, reset flow, prize draw & state sync tests
npm run build     # TypeScript strict check + Vite production bundle
npm start         # Production Express server
```

## Required Environment Variable Names (No Values Committed)
Configure these in `.env` locally or Vercel Project Settings in production (copy `.env.example` as a starting template):
- `PORT` — Backend API port (defaults to `3001`)
- `AUTH_SECRET` — Server HMAC signing secret for session cookies and tokens
- `APP_BASE_URL` — Canonical site origin used for allowed password reset redirect validation
- `RESEND_API_KEY` — Server email provider key for sending password reset emails
- `RESET_FROM_EMAIL` — Sender email identity for password reset messages
- `GEMINI_API_KEY` — Google Gemini API key (server-side only)
- `DATABASE_URL` — PostgreSQL connection string (Neon / Prisma Postgres / Supabase)
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — Optional Redis state persistence
- `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` — Optional Supabase server REST key
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` — Optional public Supabase client config

## Deployment & Redirect URLs
- **Vercel:** Connected to `main` via [vercel.json](./vercel.json) with API routing (`/api/(.*)` → `/api/index.js`) and SPA deep-link rewrites (`/((?!api/|assets/|.*\\.).*)` → `/index.html`) covering `/feed`, `/hackathon`, `/login`, `/signup`, `/forgot-password`, and `/reset-password`.
- **Allowed Reset Redirect URLs:** `http://localhost:5173` and `https://campusverse-five.vercel.app` (both configured in server `ALLOWED_RESET_ORIGINS`).
- **GitHub Actions CI:** Runs `npm ci`, `npm test`, and `npm run build` on every push to `main`.
