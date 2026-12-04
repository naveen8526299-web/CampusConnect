# CampusVerse — The Unified Smart Campus & Student Networking Ecosystem

**Live Website:** https://campusverse-five.vercel.app  
**Repository:** https://github.com/naveen8526299-web/CampusConnect

CampusVerse is a smart campus social, collaboration, and productivity platform built for multi-college student communities around Rathinam College & Coimbatore. It pairs HttpOnly-cookie authentication (with per-user salted `scrypt` password hashing and single-use SHA-256 expiring password resets) with interactive Three.js & React Three Fiber 3D experiences, a dedicated `/hackathon` arena & feed poster, verified campus feeds & reels, real-time messaging, learning hubs, Gemini AI study assistance, and a 50 km interactive Coimbatore campus radar.

## Key Features
- **3D Interactive Hero & `/hackathon` Poster Card:** Lazy-loaded Three.js WebGL orbital campus globe and React Three Fiber blocky toy student character (cap, hoodie, waving arm, orbiting icon badges, pointer-follow rotation, idle bob, click confetti) with off-screen + tab-hidden GPU pause, full disposal on unmount, and automatic static SVG fallback on low-power / software-WebGL / `prefers-reduced-motion` devices.
- **Hackathon Arena & Collaborations:** Database-synced countdown timer, `"Hackathon alert"` banner, 1-like-per-verified-user prize draw with server-side CSPRNG winner selection, live Hub membership counter, connect request send/withdraw/accept workflows, team-up invites with quick replies & typing indicator, and copyable `/hackathon` join links.
- **Secure Authentication & Protected Routes:** Dedicated `/login`, `/signup`, `/forgot-password`, and `/reset-password` pages with inline validation, show/hide password toggles, optional `"Remember me"` session lifetime toggle (`30d` vs session), server-side salted `scrypt` hashing, SHA-256 single-use expiring (`30m`) password reset tokens, zero client password/token persistence, full session & storage clearing on logout, and protected-route redirect restoration.
- **Verified Campus Feed & 50 km Coimbatore Radar:** Animated radar sweep, pulsing campus pins, `5–50 km` radius slider, skeleton loaders, optimistic likes/comments, infinite scroll, error retry, Error Boundary, custom 404 page, and CSS-token Light/Dark theme toggle.
- **Chats, Learning Hubs & Accessibility:** Delivery/retry message states, typing indicator, unread badges, resource bookmarks, progress rings, `⌘K` command palette with modal focus trapping, and installable PWA (`manifest.json`, `/sw.js`, PNG + SVG icons, Open Graph/Twitter meta tags, `robots.txt`, `sitemap.xml`).

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, Framer Motion, Three.js, React Three Fiber (`@react-three/fiber`), Lucide Icons
- **Backend & API:** Node.js, Express 4, `@google/genai` (Gemini 4 Hydrogen), PostgreSQL (`pg`), optional Upstash Redis REST / Vercel Blob (`@vercel/blob`)
- **Security & Hosting:** Strict CSP / `X-Content-Type-Options` / `X-Frame-Options` / `Referrer-Policy` headers via [vercel.json](./vercel.json), allowlisted CORS with credentials, rate-limited auth & password-reset endpoints, `HttpOnly` signed cookies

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

## Scripts

```bash
npm run dev        # Start Vite frontend (5173) + Express API server (3001)
npm run typecheck  # Run strict TypeScript compiler check
npm run lint       # Run static code & accessibility hygiene checks
npm test           # Run crypto, auth, reset flow, prize draw & connect API tests
npm run build      # Type-check and compile optimized production bundle to dist/
npm run preview    # Preview built Vite bundle locally
npm start          # Serve built frontend + Express API in production mode
```

## Required Environment Variable Names (No Values Committed)
Configure these in `.env` locally (gitignored) or Vercel Project Settings in production (see [.env.example](./.env.example)):
- `PORT`
- `AUTH_SECRET`
- `APP_BASE_URL`
- `RESEND_API_KEY`
- `RESET_FROM_EMAIL`
- `GEMINI_API_KEY`
- `DATABASE_URL`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## Deployment Steps (Vercel + GitHub)
1. Push changes to `main` on https://github.com/naveen8526299-web/CampusConnect (GitHub Actions CI runs `npm ci`, `npm test`, and `npm run build`).
2. Vercel builds via [vercel.json](./vercel.json) (`npm run build` → `dist`), routes `/api/(.*)` → `/api/index.js`, rewrites SPA deep links to `/index.html`, and applies security headers.
3. Verify the live site at https://campusverse-five.vercel.app (allowed reset redirect origins include both `http://localhost:5173` and `https://campusverse-five.vercel.app`).
