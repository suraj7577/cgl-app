const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../auth');
const { generateMock, getPaper, getFull, moduleMap, bankSummary, pyqList, generatePyq } = require('../questions');
const PLANS = require('../plans');

const router = express.Router();

async function attemptsToday(uid) {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const all = await db.attemptsByUser(uid);
  return all.filter((a) => a.createdAt >= start.getTime()).length;
}
async function freeBlocked(user) {
  if (user.plan === 'premium') return false;
  return (await attemptsToday(user.id)) >= PLANS.FREE.mocksPerDay;
}
const limitPayload = () => ({
  error: 'free_limit_reached',
  message: `Free plan includes ${PLANS.FREE.mocksPerDay} tests per day. Upgrade to Premium for unlimited.`,
});

// GET /exam/papers -> all selectable papers (Tier 1 + Tier 2 Paper 1/2/3).
router.get('/papers', requireAuth, (req, res) => res.json(bankSummary()));

// GET /exam/pyq -> previous-year papers
router.get('/pyq', requireAuth, (req, res) => res.json({ papers: pyqList() }));

// GET /exam/pyq/:id -> a specific previous-year paper
router.get('/pyq/:id', requireAuth, async (req, res, next) => {
  try {
    const paper = generatePyq(req.params.id);
    if (!paper) return res.status(404).json({ error: 'Unknown paper' });
    if (await freeBlocked(req.user)) return res.status(402).json(limitPayload());
    res.json(paper);
  } catch (e) { next(e); }
});

// GET /exam/:paperId -> a fresh randomized paper (t1, t2p1, t2p2, t2p3)
router.get('/:paperId', requireAuth, async (req, res, next) => {
  try {
    if (!getPaper(req.params.paperId)) return res.status(404).json({ error: 'Unknown paper' });
    if (await freeBlocked(req.user)) return res.status(402).json(limitPayload());
    res.json(generateMock(req.params.paperId));
  } catch (e) { next(e); }
});

// POST /exam/:paperId/submit  { questionIds, answers, timeTakenSec }
router.post('/:paperId/submit', requireAuth, async (req, res, next) => {
  try {
    const paperId = req.params.paperId;
    const cfg = getPaper(paperId);
    if (!cfg) return res.status(404).json({ error: 'Unknown paper' });
    const { questionIds, answers = {}, timeTakenSec = 0 } = req.body || {};
    if (!Array.isArray(questionIds) || questionIds.length === 0) {
      return res.status(400).json({ error: 'questionIds required' });
    }
    if (await freeBlocked(req.user)) return res.status(402).json(limitPayload());

    const mmap = moduleMap(paperId);
    let correct = 0, wrong = 0, skipped = 0, score = 0, mainTotal = 0;
    const qual = { correct: 0, total: 0, score: 0 };
    const sections = {}, topics = {}, perQ = [], answerKey = [];

    questionIds.forEach((id) => {
      const q = getFull(id);
      if (!q) return;
      const mod = mmap[q.section] || { as: q.section, qualifying: false };
      const section = mod.as;
      const isQual = mod.qualifying;
      const your = Object.prototype.hasOwnProperty.call(answers, id) ? answers[id] : null;
      const attempted = your !== null && your !== undefined;
      const isCorrect = your === q.answer;

      sections[section] = sections[section] || { correct: 0, total: 0, qualifying: isQual };
      topics[q.topic] = topics[q.topic] || { correct: 0, total: 0 };
      sections[section].total += 1; topics[q.topic].total += 1;
      if (isCorrect) { sections[section].correct += 1; topics[q.topic].correct += 1; }

      if (isQual) {
        qual.total += 1;
        if (attempted && isCorrect) { qual.correct += 1; qual.score += cfg.marking.correct; }
        else if (attempted) qual.score += cfg.marking.wrong;
      } else {
        mainTotal += 1;
        if (!attempted) skipped += 1;
        else if (isCorrect) { correct += 1; score += cfg.marking.correct; }
        else { wrong += 1; score += cfg.marking.wrong; }
      }

      perQ.push({ id, your: attempted ? your : null, correct: q.answer, section, topic: q.topic, qualifying: isQual });
      answerKey.push({ id, no: answerKey.length + 1, section, qualifying: isQual, topic: q.topic,
        text: q.text, options: q.options, correctIndex: q.answer, yourIndex: attempted ? your : null, explanation: q.explanation });
    });

    score = Math.round(score * 100) / 100;
    const maxScore = mainTotal * cfg.marking.correct;

    const attempt = await db.createAttempt({
      userId: req.user.id, paperId, tier: cfg.tier, paper: cfg.paper,
      score, maxScore, total: mainTotal, correct, wrong, skipped, timeTakenSec,
      sections, topics, qualifying: qual, questions: perQ,
    });

    res.json({
      attemptId: attempt.id, paperId, tier: cfg.tier, paper: cfg.paper, name: cfg.label,
      score, maxScore, total: mainTotal, correct, wrong, skipped,
      accuracy: mainTotal ? Math.round((correct / mainTotal) * 100) : 0,
      qualifying: qual.total ? qual : null, sections, answerKey,
    });
  } catch (e) { next(e); }
});

// GET /exam/attempt/:id -> rebuild answer key
router.get('/attempt/:id', requireAuth, async (req, res, next) => {
  try {
    const a = await db.attemptById(req.params.id, req.user.id);
    if (!a) return res.status(404).json({ error: 'Attempt not found' });
    const answerKey = (a.questions || []).map((pq, i) => {
      const q = getFull(pq.id) || {};
      return { id: pq.id, no: i + 1, section: pq.section, qualifying: pq.qualifying, topic: pq.topic,
        text: q.text, options: q.options, correctIndex: pq.correct, yourIndex: pq.your, explanation: q.explanation };
    });
    res.json({ attemptId: a.id, tier: a.tier, paper: a.paper, score: a.score, maxScore: a.maxScore,
      total: a.total, correct: a.correct, wrong: a.wrong, skipped: a.skipped, sections: a.sections, qualifying: a.qualifying, answerKey });
  } catch (e) { next(e); }
});

module.exports = router;
