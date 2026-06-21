const express = require('express');
const { db } = require('../db');
const { requireAuth, publicUser } = require('../auth');
const { bankSummary } = require('../questions');
const PLANS = require('../plans');

const router = express.Router();

// Merge {correct,total} maps across attempts into accuracy entries.
function aggregate(attempts, key) {
  const acc = {};
  attempts.forEach((a) => {
    Object.entries(a[key] || {}).forEach(([name, v]) => {
      acc[name] = acc[name] || { correct: 0, total: 0 };
      acc[name].correct += v.correct;
      acc[name].total += v.total;
    });
  });
  return Object.entries(acc).map(([name, v]) => ({
    name, correct: v.correct, total: v.total,
    accuracy: v.total ? Math.round((v.correct / v.total) * 100) : 0,
  }));
}

// GET /stats  -> insights across all of the user's attempts. Unlimited for all.
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const attempts = await db.attemptsByUser(req.user.id); // newest first

    if (attempts.length === 0) {
      return res.json({ testsTaken: 0, overallAccuracy: 0, bestScore: 0,
        strengths: [], needsWork: [], sections: [], trend: [] });
    }

    const totals = attempts.reduce((s, a) => ({
      correct: s.correct + a.correct, total: s.total + a.total,
    }), { correct: 0, total: 0 });

    const topics = aggregate(attempts, 'topics')
      .filter((t) => t.total >= 2) // ignore tiny samples
      .sort((a, b) => b.accuracy - a.accuracy);

    res.json({
      testsTaken: attempts.length,
      overallAccuracy: totals.total ? Math.round((totals.correct / totals.total) * 100) : 0,
      bestScore: Math.max(...attempts.map((a) => a.score)),
      sections: aggregate(attempts, 'sections').sort((a, b) => b.accuracy - a.accuracy),
      strengths: topics.slice(0, 4),
      needsWork: topics.slice(-4).reverse(),
      // trend = score over last 8 attempts, oldest -> newest
      trend: attempts.slice(0, 8).reverse().map((a) => ({ score: a.score, total: a.total, tier: a.tier })),
    });
  } catch (e) { next(e); }
});

// POST /stats/reset { keep }  -> keep the most recent `keep` attempts.
router.post('/reset', requireAuth, async (req, res, next) => {
  try {
    const keep = Math.max(0, parseInt(req.body && req.body.keep, 10) || 0);
    const remaining = await db.resetStats(req.user.id, keep);
    res.json({ ok: true, kept: remaining.length });
  } catch (e) { next(e); }
});

// GET /attempts -> history list for the home snapshot.
router.get('/attempts', requireAuth, async (req, res, next) => {
  try {
    const attempts = await db.attemptsByUser(req.user.id);
    const list = attempts.map((a) => ({
      id: a.id, tier: a.tier, score: a.score, maxScore: a.maxScore, total: a.total,
      correct: a.correct, accuracy: a.total ? Math.round((a.correct / a.total) * 100) : 0,
      createdAt: a.createdAt,
    }));
    res.json({ attempts: list });
  } catch (e) { next(e); }
});

// GET /summary -> quick home-screen snapshot + plan/usage + bank counts.
router.get('/summary', requireAuth, async (req, res, next) => {
  try {
    const attempts = await db.attemptsByUser(req.user.id);
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const mocksToday = attempts.filter((a) => a.createdAt >= startOfDay.getTime()).length;
    const totals = attempts.reduce((s, a) => ({
      correct: s.correct + a.correct, total: s.total + a.total,
    }), { correct: 0, total: 0 });
    res.json({
      plan: req.user.plan,
      mocksTaken: attempts.length,
      mocksToday,
      mocksPerDay: PLANS.FREE.mocksPerDay,
      mocksLeft: req.user.plan === 'premium' ? null : Math.max(0, PLANS.FREE.mocksPerDay - mocksToday),
      avgAccuracy: totals.total ? Math.round((totals.correct / totals.total) * 100) : 0,
      bestScore: attempts.length ? Math.max(...attempts.map((a) => a.score)) : 0,
      bank: bankSummary(),
      plans: PLANS.PLANS,
      features: PLANS.PREMIUM_FEATURES,
    });
  } catch (e) { next(e); }
});

// POST /subscribe { planId } -> mark the account premium.
// PRODUCTION: verify a Google Play purchase token server-side before this.
router.post('/subscribe', requireAuth, async (req, res, next) => {
  try {
    const planId = (req.body && req.body.planId) || 'monthly';
    const chosen = PLANS.PLANS.find((p) => p.id === planId) || PLANS.PLANS[0];
    const user = await db.updateUser(req.user.id, {
      plan: 'premium', planId: chosen.id, subscribedAt: Date.now(),
    });
    res.json({ ok: true, user: publicUser(user), plan: chosen });
  } catch (e) { next(e); }
});

module.exports = router;
