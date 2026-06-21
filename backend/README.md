# CGL Prep — Backend (Node.js / Express)

```bash
npm install
cp .env.example .env   # set DATABASE_URL and JWT_SECRET
npm run seed           # load question banks + rank history into Postgres
npm start              # http://localhost:4000
```

All data is stored in **PostgreSQL** (`pg`): `users`, `attempts`, `questions`,
and `rank_history`. Set `DATABASE_URL` to your connection string (add `PGSSL=true`
or `?sslmode=require` for managed hosts). The JSON files in `data/` (`tier1.json`,
`tier2.json`, `computer.json`, `rank_history.json`) are seed input only — push
them into Postgres with `npm run seed`. On first boot the server auto-seeds if the
tables are empty.

## Endpoints
| Method | Path | Notes |
|---|---|---|
| POST | /auth/signup | { name, email, password } |
| POST | /auth/login | { email, password } |
| POST | /auth/google | { googleId, email, name } (verify token in prod) |
| GET  | /auth/me | current user |
| GET  | /exam/:tier | new randomized mock (free: 2/day) |
| POST | /exam/:tier/submit | { questionIds, answers, timeTakenSec } |
| GET  | /exam/attempt/:id | answer key for a past attempt |
| GET  | /stats | insights (unlimited) |
| POST | /stats/reset | { keep } keep newest N attempts |
| GET  | /stats/summary | home snapshot, plan, pricing |
| POST | /stats/subscribe | { planId } -> premium |
| POST | /stats/ai-analysis | premium only; Claude or fallback |

Tune free limits, pricing, and mock composition in `src/plans.js` and
`src/questions.js`.

## Google Sign-In setup

The `/auth/google` endpoint verifies a real Google ID token before issuing a JWT,
so it needs your OAuth client IDs:

1. In **Google Cloud Console → APIs & Services → Credentials**, create OAuth client IDs (Web, Android, iOS as needed). For Expo Go, a Web client ID works.
2. Put them in **`frontend/src/googleConfig.js`** (replace the `YOUR_…` placeholders).
3. Put the **same** IDs in the backend **`.env`** as `GOOGLE_CLIENT_IDS=id1,id2,...` so the server can verify the token.

Until `GOOGLE_CLIENT_IDS` is set, `/auth/google` returns a 500 with a setup
reminder; email/password auth works regardless.
