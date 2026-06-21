// Seed Postgres from the bundled JSON files. The JSON files in backend/data are
// now SEED INPUT only — the running app reads everything from Postgres.
//
//   npm run seed          # upsert question banks + rank history into Postgres
//
// Idempotent: re-running updates existing rows by id/key. Run it again after
// importing new questions with `npm run import`.
const fs = require('fs');
const path = require('path');
const { pool, init } = require('./db');

const dataDir = path.join(__dirname, '..', 'data');
const load = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));

// Which bank each file represents (drives the Tier 1 / Tier 2 totals).
const BANK_FILES = [
  ['tier1', 'tier1.json'],
  ['tier2', 'tier2.json'],
  ['computer', 'computer.json'],
];

async function seedQuestions() {
  let total = 0;
  for (const [bank, file] of BANK_FILES) {
    const rows = load(file);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const q of rows) {
        await client.query(
          `INSERT INTO questions ("id","bank","section","topic","text","options","answer","explanation")
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT ("id") DO UPDATE SET
             "bank"=EXCLUDED."bank", "section"=EXCLUDED."section", "topic"=EXCLUDED."topic",
             "text"=EXCLUDED."text", "options"=EXCLUDED."options",
             "answer"=EXCLUDED."answer", "explanation"=EXCLUDED."explanation"`,
          [q.id, bank, q.section, q.topic ?? 'General', q.text,
            JSON.stringify(q.options || []), q.answer ?? 0, q.explanation ?? null],
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    total += rows.length;
    console.log(`[seed] ${bank}: ${rows.length} questions`);
  }
  return total;
}

async function seedRankHistory() {
  const h = load('rank_history.json');
  // Store each ranking key (t1, t2p1, ...) as its own row; skip meta fields.
  const keys = Object.keys(h).filter((k) => h[k] && typeof h[k] === 'object' && h[k].points);
  for (const key of keys) {
    await pool.query(
      `INSERT INTO rank_history ("key","data") VALUES ($1,$2)
       ON CONFLICT ("key") DO UPDATE SET "data"=EXCLUDED."data"`,
      [key, JSON.stringify(h[key])],
    );
  }
  console.log(`[seed] rank_history: ${keys.join(', ')}`);
  return keys.length;
}

// Seed only if the questions table is empty — used by the server on first boot.
async function ensureSeeded() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM questions');
  if (rows[0].n === 0) {
    console.log('[seed] questions table empty — seeding from JSON files…');
    await seedQuestions();
  }
  const r2 = await pool.query('SELECT COUNT(*)::int AS n FROM rank_history');
  if (r2.rows[0].n === 0) await seedRankHistory();
}

async function seedFromFiles() {
  await init();
  const q = await seedQuestions();
  await seedRankHistory();
  return q;
}

module.exports = { seedFromFiles, seedQuestions, seedRankHistory, ensureSeeded };

// CLI entry
if (require.main === module) {
  seedFromFiles()
    .then((n) => { console.log(`[seed] done — ${n} questions in Postgres.`); return pool.end(); })
    .then(() => process.exit(0))
    .catch((e) => { console.error('[seed] failed:', e); process.exit(1); });
}
