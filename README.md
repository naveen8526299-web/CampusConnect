# CampusVerse — The Unified Smart Campus, Student Networking & Learning Ecosystem

**Tagline:** One Platform. Every Campus. Endless Possibilities.

CampusVerse combines an Instagram-inspired 3D social & student networking experience with verified student registration (mobile + password + OTP + private selfie/ID review), multi-college workspaces, Learning Hubs, live screen-sharing collaboration, Hackathon Team Finder, Smart AttendanceGuard, Smart Reminders & Quizzes, Privacy-First Campus Safety, and a protected Node.js + Google Gemini AI assistant.

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://127.0.0.1:3001`

### Demo Login Credentials (Mobile + Password)
- **Verified Student (Aarav Menon):** `9876543210` / `Campus@123`
- **Faculty Mentor (Dr. Meera):** `9876500002` / `Faculty@123`
- **College Admin (Prof. Vikram):** `9876500001` / `Admin@123`
- **Platform Super Admin (Elena Roy):** `9876500099` / `Super@123`

## Tests & Production Build

```bash
npm test
npm run build
npm start
```

## Environment Variables (`.env`)
Copy `.env.example` to `.env` to enable live **Google Gemini API** and **Supabase Auth / PostgreSQL**:
- `GEMINI_API_KEY` — Google Gemini API key (backend only)
- `AUTH_SECRET` — HMAC secret for signed session tokens
- `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` — Supabase project credentials (schema + RLS in `supabase/schema.sql`)

Without external keys, CampusVerse runs out-of-the-box using its durable local store and Gemini preview mode.

## Deployment
- **Render:** Connect `https://github.com/naveen8526299-web/CampusConnect` using `render.yaml` (`npm install && npm run build` → `npm start`).
- **GitHub Actions CI:** Runs `npm ci`, `npm test`, and `npm run build` automatically on every push to `main`.
