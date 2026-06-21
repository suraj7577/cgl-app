# CGL Prep — SSC CGL Mock Exam App

A mobile app for SSC CGL mock tests, built with **React Native (Expo)** on the
front end and **Node.js (Express)** on the back end. Questions come from your
two uploaded banks (~2,450 Tier 1 + ~2,000 Tier 2 = ~4,450 questions).

## What's included

**Backend** (`/backend`)
- Email/password auth + Google sign-in endpoint (JWT)
- Generates a fresh, randomized mock each attempt (Tier 1 = 100 Q, Tier 2 = 60 Q)
- SSC-style marking (Tier 1 +2/−0.5, Tier 2 +3/−1)
- Scoring, section + topic breakdown, answer key with explanations
- Statistics (strengths / weak topics / trend) and reset-with-keep-N
- **Free:** 2 mocks per day + statistics. **Premium:** unlimited mocks,
  statistics, and **AI analysis**.
- Pricing tiers: ₹99/month · ₹349/6 months · ₹549/year
- AI analysis endpoint (premium only) — uses Claude if `ANTHROPIC_API_KEY` is
  set, otherwise a built-in rule-based generator.

**Frontend** (`/frontend`)
- Screens: Login, Signup, Home (with AI Analysis card), Exam (3-block layout
  with question navigator + timer + end), Result, Answer Key, Statistics,
  Premium.
- Auth with persisted session, bottom-tab + stack navigation.

## Quick start

You need Node.js 18+ and a phone with **Expo Go**, or an emulator.

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env   # set DATABASE_URL (and JWT_SECRET)
npm run seed           # load question banks + rank data into Postgres (first run)
npm start              # http://localhost:4000
```
You need a PostgreSQL database. Locally: `createdb cgl` and set
`DATABASE_URL=postgres://postgres:postgres@localhost:5432/cgl`. On first start the
server also auto-seeds if the tables are empty, so `npm run seed` is optional but
recommended (and re-run it after importing new questions).

### 2. Frontend
```bash
cd frontend
npm install
npx expo start
```
Scan the QR code with Expo Go (Android) or the Camera app (iOS).

> **Connecting the phone to the backend:** the app auto-detects your computer's
> LAN IP from the Expo dev server, so a physical phone on the same Wi-Fi reaches
> `http://<your-ip>:4000` automatically. If it can't connect, set `API_URL`
> directly in `frontend/src/api.js`.

### Try it
Sign up → take a Tier 1 mock → submit → see result + answer key → open
Statistics. To see AI analysis, open the Premium tab, subscribe (demo unlocks
instantly), then tap **AI Analysis** on the Home screen.

## Google Sign-In setup (required for the Google button)

Real Google login is wired up but needs your OAuth client IDs:

1. In **Google Cloud Console → APIs & Services → Credentials**, create OAuth client IDs (Web, Android, iOS as needed). For Expo Go, a Web client ID works.
2. Put them in **`frontend/src/googleConfig.js`** (replace the `YOUR_…` placeholders).
3. Put the **same** IDs in the backend **`.env`** as `GOOGLE_CLIENT_IDS=id1,id2,...` so the server can verify the token.

Until configured, the Google button shows a setup reminder; email/password works regardless.

## Going to production (next steps)

1. **Payments / Google Play Billing** — required for the three subscription plans.
2. **Database** — all data (users, attempts, question bank, rank history) is in
   **PostgreSQL** via `pg` (`backend/src/db.js`). The JSON files in `backend/data`
   are now just seed input loaded by `npm run seed`. Point `DATABASE_URL` at a
   managed Postgres (Render/Railway/Neon/Supabase) for production.
3. **Rank predictor data** — `backend/data/rank_history.json` holds previous-year
   score→rank anchors (currently estimated). Replace with official results to calibrate.
4. **Question banks** — extend `data/tier1.json` / `tier2.json` (and Computer
   Knowledge) by uploading more `.xlsx` files.
5. **Build & submit** — `eas build -p android --profile production`.

## Project layout
```
cgl-prep/
├── backend/        Express API + question banks (tier1.json, tier2.json)
└── frontend/       Expo React Native app
```
