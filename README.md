# CampusVerse — The Unified Smart Campus & Student Networking Ecosystem

**Live Website:** https://campusverse-five.vercel.app  
**Repository:** https://github.com/naveen8526299-web/CampusConnect

CampusVerse is a smart campus social, collaboration, and productivity platform built for multi-college student communities around Rathinam College & Coimbatore. It pairs a verified student/faculty identity flow with an interactive Three.js 3D campus globe, Instagram-style social feed & reels, real-time messaging, hackathon squad trackers, focused learning hubs, Gemini AI assistance, and a 50 km interactive Coimbatore campus radar.

## Key Features
- **3D Interactive Campus Hero & Spatial UI:** Lazy-loaded Three.js WebGL orbital campus network with pixel-ratio capping, off-screen pause, dark (`#070a14`) & light theme toggle, CSS design tokens, `⌘K` command palette, and smooth `prefers-reduced-motion` support.
- **Verified Campus Feed & Reels:** 24h stories, optimistic likes/comments, hashtag filters, infinite scroll with skeleton loaders, and privacy-isolated ID card registration.
- **50 km Coimbatore Campus Radar:** Animated radar sweep, pulsing campus pins, clickable Google Maps directions, unified touch/mouse pan + isometric 3D relief toggle, and a `5–50 km` distance filter slider.
- **Chats & Live Stage:** Direct DMs, group rooms, typing indicator, unread badges, delivery/retry states (`sending`, `sent`, `failed`), attachment compression, and AI reply drafts.
- **Hackathon Hub & Learning Hubs:** Live countdown timers, recruiting status badges, circular task progress rings, bookmarked study resources, polls, and topic channels.
- **Installable PWA:** Web app manifest (`/manifest.json`), SVG icon (`/campusverse-icon.svg`), and offline static shell worker (`/sw.js`).

## Local Setup

```bash
npm install
npm run dev
```

- **Frontend:** http://localhost:5173/feed
- **Backend API:** http://127.0.0.1:3001

### Demo Credentials (Mobile + Password)
- **Verified Student (Aarav Menon):** `9876543210` / `Campus@123`
- **Faculty Mentor (Dr. Meera):** `9876500002` / `Faculty@123`
- **College Admin (Prof. Vikram):** `9876500001` / `Admin@123`

## Scripts & Verification

```bash
npm test          # Backend crypto, auth, tenant isolation & state sync tests
npm run build     # TypeScript strict check + Vite production bundle
npm start         # Production Express server
```

## Environment Variables (`.env`)
Copy `.env.example` to `.env` when configuring external cloud services:
- `GEMINI_API_KEY` — Google Gemini API key (backend only)
- `AUTH_SECRET` — HMAC secret for signed session tokens
- `DATABASE_URL` / `UPSTASH_REDIS_REST_*` / `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` — Persistent multi-device cloud store

Without external environment keys, CampusVerse runs cleanly locally with its file-backed store (`server/data/db.json`) and preview mode.

## Deployment
- **Vercel:** Connected to `main` via [vercel.json](./vercel.json) with API routing (`/api/(.*)` → `/api/index.js`) and SPA deep-link rewrites (`/((?!api/|assets/|.*\\.).*)` → `/index.html`).
- **GitHub Actions CI:** Runs `npm ci`, `npm test`, and `npm run build` on every push to `main`.
