// PostgreSQL data layer (node-postgres / `pg`).
// Replaces the previous file/SQLite store. ALL persistent data lives in Postgres:
//   users, attempts, questions (the bank), rank_history.
//
// Connection: set DATABASE_URL in the environment, e.g.
//   postgres://user:pass@host:5432/cgl
// Managed hosts (Render, Railway, Neon, Supabase) usually need SSL — set
// PGSSL=true (or include ?sslmode=require in the URL).
//
// NOTE: this layer is ASYNC. Every method returns a Promise, so callers use
// `await`. Identifiers are quoted so column names keep their camelCase.
const { Pool, types } = require('pg');

// Epoch-millisecond timestamps are stored as BIGINT. pg returns int8 as a
// string by default; parse to Number (values ~1.7e12 are well within range).
types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10)));

const useSSL =
  String(process.env.PGSSL || '').toLowerCase() === 'true' ||
  /sslmode=require/i.test(process.env.DATABASE_URL || '');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSSL ? { rejectUnauthorized: false } : undefined,
  max: Number(process.env.PG_POOL_MAX || 10),
});

pool.on('error', (err) => console.error('[db] idle client error', err));

function id() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Create tables/indexes if they don't exist. Idempotent — safe on every boot.
async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      "id"           TEXT PRIMARY KEY,
      "name"         TEXT,
      "email"        TEXT UNIQUE,
      "passwordHash" TEXT,
      "googleId"     TEXT,
      "plan"         TEXT DEFAULT 'free',
      "planId"       TEXT,
      "subscribedAt" BIGINT,
      "createdAt"    BIGINT
    );
    CREATE TABLE IF NOT EXISTS attempts (
      "id"           TEXT PRIMARY KEY,
      "userId"       TEXT NOT NULL REFERENCES users("id") ON DELETE CASCADE,
      "paperId"      TEXT,
      "tier"         INTEGER,
      "paper"        INTEGER,
      "score"        DOUBLE PRECISION,
      "maxScore"     DOUBLE PRECISION,
      "total"        INTEGER,
      "correct"      INTEGER,
      "wrong"        INTEGER,
      "skipped"      INTEGER,
      "timeTakenSec" INTEGER,
      "sections"     JSONB,
      "topics"       JSONB,
      "qualifying"   JSONB,
      "questions"    JSONB,
      "createdAt"    BIGINT
    );
    CREATE INDEX IF NOT EXISTS idx_attempts_user
      ON attempts ("userId", "createdAt" DESC);

    CREATE TABLE IF NOT EXISTS questions (
      "id"          TEXT PRIMARY KEY,
      "bank"        TEXT,
      "section"     TEXT,
      "topic"       TEXT,
      "text"        TEXT,
      "options"     JSONB,
      "answer"      INTEGER,
      "explanation" TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_questions_section ON questions ("section");

    CREATE TABLE IF NOT EXISTS rank_history (
      "key"  TEXT PRIMARY KEY,
      "data" JSONB
    );
  `);
}

const db = {
  // ---- users ----
  async findUserByEmail(email) {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE LOWER("email") = LOWER($1)', [email]);
    return rows[0];
  },
  async findUserByGoogleId(googleId) {
    if (!googleId) return undefined;
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE "googleId" = $1', [googleId]);
    return rows[0];
  },
  async findUserById(uid) {
    const { rows } = await pool.query('SELECT * FROM users WHERE "id" = $1', [uid]);
    return rows[0];
  },
  async createUser(user) {
    const r = {
      id: id(), name: null, email: null, passwordHash: null, googleId: null,
      plan: 'free', planId: null, subscribedAt: null, createdAt: Date.now(), ...user,
    };
    await pool.query(
      `INSERT INTO users
         ("id","name","email","passwordHash","googleId","plan","planId","subscribedAt","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [r.id, r.name, r.email, r.passwordHash, r.googleId, r.plan, r.planId, r.subscribedAt, r.createdAt],
    );
    return r;
  },
  async updateUser(uid, patch) {
    const allowed = ['name', 'email', 'passwordHash', 'googleId', 'plan', 'planId', 'subscribedAt'];
    const keys = Object.keys(patch).filter((k) => allowed.includes(k));
    if (keys.length) {
      const set = keys.map((k, i) => `"${k}" = $${i + 1}`).join(', ');
      const vals = keys.map((k) => patch[k]);
      await pool.query(`UPDATE users SET ${set} WHERE "id" = $${keys.length + 1}`, [...vals, uid]);
    }
    return this.findUserById(uid);
  },

  // ---- attempts ----
  async createAttempt(attempt) {
    const r = { id: id(), createdAt: Date.now(), ...attempt };
    await pool.query(
      `INSERT INTO attempts
         ("id","userId","paperId","tier","paper","score","maxScore","total","correct",
          "wrong","skipped","timeTakenSec","sections","topics","qualifying","questions","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [
        r.id, r.userId, r.paperId ?? null, r.tier ?? null, r.paper ?? null,
        r.score ?? 0, r.maxScore ?? 0, r.total ?? 0, r.correct ?? 0, r.wrong ?? 0,
        r.skipped ?? 0, r.timeTakenSec ?? 0,
        JSON.stringify(r.sections || {}), JSON.stringify(r.topics || {}),
        JSON.stringify(r.qualifying ?? null), JSON.stringify(r.questions || []), r.createdAt,
      ],
    );
    return r;
  },
  async attemptsByUser(uid) {
    const { rows } = await pool.query(
      'SELECT * FROM attempts WHERE "userId" = $1 ORDER BY "createdAt" DESC', [uid]);
    return rows;
  },
  async attemptById(aid, uid) {
    const { rows } = await pool.query(
      'SELECT * FROM attempts WHERE "id" = $1 AND "userId" = $2', [aid, uid]);
    return rows[0];
  },

  // Keep only the most recent `keep` attempts for a user (keep 0 = wipe).
  async resetStats(uid, keep = 0) {
    const n = Math.max(0, keep);
    if (n > 0) {
      await pool.query(
        `DELETE FROM attempts WHERE "userId" = $1 AND "id" NOT IN (
           SELECT "id" FROM attempts WHERE "userId" = $1
           ORDER BY "createdAt" DESC LIMIT $2)`,
        [uid, n],
      );
    } else {
      await pool.query('DELETE FROM attempts WHERE "userId" = $1', [uid]);
    }
    return this.attemptsByUser(uid);
  },

  _pool: pool,
};

module.exports = { db, id, init, pool };
