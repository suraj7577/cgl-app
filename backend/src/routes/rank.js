const express = require('express');
const { requireAuth } = require('../auth');
const { db, pool } = require('../db');

const router = express.Router();

// Previous-year score->rank anchors, loaded from Postgres (table: rank_history).
// Seed/edit via backend/data/rank_history.json + `npm run seed`.
let HISTORY = {};
async function loadHistory() {
  const { rows } = await pool.query('SELECT "key","data" FROM rank_history');
  HISTORY = Object.fromEntries(rows.map((r) => [r.key, r.data]));
  console.log(`[rank] loaded history keys: ${Object.keys(HISTORY).join(', ') || '(none)'}`);
  return Object.keys(HISTORY).length;
}

const NOTE = 'Estimate interpolated from SSC CGL score-to-rank data (rank_history table). Replace with official marks to calibrate.';

// Map a tier to the ranking paper key used in the history table.
function keyForTier(tier) { return tier === 2 ? 't2p1' : 't1'; }

// Linear interpolation of rank from the historical (score, rank) points.
function predictFromScore(key, rawScore) {
  const h = HISTORY[key];
  if (!h) return null;
  const score = Math.max(0, Math.min(h.maxScore, rawScore));
  const pts = h.points; // sorted by score descending
  let rank;
  if (score >= pts[0].score) {
    rank = pts[0].rank;
  } else if (score <= pts[pts.length - 1].score) {
    rank = pts[pts.length - 1].rank;
  } else {
    for (let i = 0; i < pts.length - 1; i++) {
      const hi = pts[i], lo = pts[i + 1];
      if (score <= hi.score && score >= lo.score) {
        const frac = (hi.score - score) / (hi.score - lo.score || 1);
        rank = hi.rank + frac * (lo.rank - hi.rank);
        break;
      }
    }
  }
  rank = Math.max(1, Math.round(rank));
  const percentile = Math.max(0.1, Math.min(99.9, (1 - rank / h.candidates) * 100));
  const cutoffs = Object.entries(h.cutoffs).map(([cat, cut]) => ({
    category: cat, cutoff: cut, clears: score >= cut, margin: Math.round((score - cut) * 10) / 10,
  }));
  return { score, maxScore: h.maxScore, estimatedRank: rank, percentile: Math.round(percentile * 10) / 10, candidates: h.candidates, cutoffs };
}

// GET /rank/predict?tier=1&score=150  -> PRESENT (explicit score)
router.get('/predict', requireAuth, (req, res) => {
  const tier = Number(req.query.tier) || 1;
  const score = Number(req.query.score);
  const out = Number.isNaN(score) ? null : predictFromScore(keyForTier(tier), score);
  if (!out) return res.status(400).json({ error: 'tier and numeric score are required' });
  res.json({ mode: 'present', tier, ...out, note: NOTE });
});

// GET /rank/cumulative?tier=1  -> average across the user's tests (Tier 2 = Paper 1)
router.get('/cumulative', requireAuth, async (req, res, next) => {
  try {
    const tier = Number(req.query.tier) || 1;
    if (!HISTORY[keyForTier(tier)]) return res.status(400).json({ error: 'Unknown tier' });
    const all = await db.attemptsByUser(req.user.id);
    const mine = all.filter((a) => a.tier === tier && (tier !== 2 || a.paperId === 't2p1'));
    if (mine.length === 0) {
      return res.json({ mode: 'cumulative', tier, empty: true, testsCounted: 0,
        message: tier === 2 ? 'Take a Tier 2 Paper 1 test to build your cumulative rank.' : `Take a Tier ${tier} test to build your cumulative rank.` });
    }
    const avg = mine.reduce((s, a) => s + a.score, 0) / mine.length;
    res.json({ mode: 'cumulative', tier, testsCounted: mine.length,
      ...predictFromScore(keyForTier(tier), Math.round(avg * 100) / 100), note: NOTE });
  } catch (e) { next(e); }
});

// POST /rank/reset { keep }
router.post('/reset', requireAuth, async (req, res, next) => {
  try {
    const keep = Math.max(0, parseInt(req.body && req.body.keep, 10) || 0);
    const remaining = await db.resetStats(req.user.id, keep);
    res.json({ ok: true, kept: remaining.length });
  } catch (e) { next(e); }
});

module.exports = router;
module.exports.loadHistory = loadHistory;
