const express = require('express');
const cors = require('cors');

const { init } = require('./src/db');
const { ensureSeeded } = require('./src/seed');
const { loadBank } = require('./src/questions');
const authRoutes = require('./src/routes/auth');
const examRoutes = require('./src/routes/exam');
const statsRoutes = require('./src/routes/stats');
const rankRoutes = require('./src/routes/rank');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => res.json({ ok: true, service: 'cgl-prep-api' }));
app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/auth', authRoutes);
app.use('/exam', examRoutes);
app.use('/stats', statsRoutes);
app.use('/rank', rankRoutes);
// /stats router also serves /attempts, /summary, /subscribe under /stats/*

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

const PORT = process.env.PORT || 4000;

// Boot: prepare Postgres, seed on first run, warm the in-memory bank, then serve.
(async () => {
  try {
    if (!process.env.DATABASE_URL) {
      console.warn('[boot] DATABASE_URL is not set — set it to your Postgres connection string.');
    }
    await init();                 // create tables/indexes if missing
    await ensureSeeded();         // seed questions + rank history if empty
    await loadBank();             // load the bank into memory
    await rankRoutes.loadHistory(); // load rank history into memory
    app.listen(PORT, () => console.log(`CGL Prep API listening on http://localhost:${PORT}`));
  } catch (e) {
    console.error('[boot] failed to start:', e);
    process.exit(1);
  }
})();

module.exports = app;
