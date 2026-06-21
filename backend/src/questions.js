// Loads the question banks and assembles SSC CGL papers per the 2026 pattern.
// Tier 1 = one paper. Tier 2 = Paper 1 (compulsory), Paper 2 (Statistics),
// Paper 3 (Finance & Economics).
const { pool } = require('./db');

// The bank is held in memory for fast paper generation; the source of truth is
// Postgres. `loadBank()` is called once at startup (see server.js) to populate
// these structures from the `questions` table.
let GROUPED = {};                 // ORIGINAL section label -> [questions]
let ANSWER_INDEX = new Map();     // id -> full question (incl. answer)
let BANK_COUNTS = { tier1: 0, tier2: 0, computer: 0 };

async function loadBank() {
  const { rows } = await pool.query('SELECT * FROM questions');
  GROUPED = {};
  ANSWER_INDEX = new Map();
  BANK_COUNTS = { tier1: 0, tier2: 0, computer: 0 };
  for (const q of rows) {
    (GROUPED[q.section] = GROUPED[q.section] || []).push(q);
    ANSWER_INDEX.set(q.id, q);
    if (BANK_COUNTS[q.bank] !== undefined) BANK_COUNTS[q.bank] += 1;
  }
  console.log(`[questions] loaded ${rows.length} questions from Postgres`);
  return rows.length;
}

// ---- Paper definitions (SSC CGL 2026) -----------------------------------
// composition: each module draws `count` questions FROM a pool section and is
// shown AS a (possibly relabelled) module. `qualifying:true` => not counted
// in the ranking score (e.g. Computer Knowledge in Tier 2 Paper 1).
const PAPERS = {
  t1: {
    id: 't1', label: 'Tier 1', tier: 1, paper: 1, durationSec: 60 * 60,
    marking: { correct: 2, wrong: -0.5 },
    composition: [
      { from: 'Reasoning', as: 'Reasoning', count: 25 },
      { from: 'Quantitative Aptitude', as: 'Quantitative Aptitude', count: 25 },
      { from: 'English', as: 'English', count: 25 },
      { from: 'General Awareness', as: 'General Awareness', count: 25 },
    ],
  },
  t2p1: {
    id: 't2p1', label: 'Tier 2 · Paper 1', sub: 'Compulsory for all posts',
    tier: 2, paper: 1, durationSec: 135 * 60, marking: { correct: 3, wrong: -1 },
    composition: [
      { from: 'Quantitative Aptitude', as: 'Mathematical Abilities', count: 30 },
      { from: 'Reasoning', as: 'Reasoning & General Intelligence', count: 30 },
      { from: 'English', as: 'English Language & Comprehension', count: 45 },
      { from: 'General Awareness', as: 'General Awareness', count: 25 },
      { from: 'Computer Knowledge', as: 'Computer Knowledge', count: 20, qualifying: true },
    ],
  },
  t2p2: {
    id: 't2p2', label: 'Tier 2 · Paper 2', sub: 'Statistics (JSO)',
    tier: 2, paper: 2, durationSec: 120 * 60, marking: { correct: 2, wrong: -0.5 },
    composition: [{ from: 'Statistics', as: 'Statistics', count: 100 }],
  },
  t2p3: {
    id: 't2p3', label: 'Tier 2 · Paper 3', sub: 'Finance & Economics (AAO)',
    tier: 2, paper: 3, durationSec: 120 * 60, marking: { correct: 2, wrong: -0.5 },
    composition: [{ from: 'Finance & Economics', as: 'Finance & Economics', count: 100 }],
  },
};

function sample(arr, n, rnd = Math.random) {
  const c = arr.slice();
  for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  return c.slice(0, Math.min(n, c.length));
}

function buildPaper(cfg, rnd = Math.random) {
  let picked = [];
  cfg.composition.forEach((m) => {
    const chosen = sample(GROUPED[m.from] || [], m.count, rnd);
    // attach the display label + qualifying flag for this module
    chosen.forEach((q) => picked.push({ q, as: m.as, qualifying: !!m.qualifying }));
  });
  picked = sample(picked, picked.length, rnd);
  return picked;
}

// PUBLIC paper (no answers). Sections use the module display labels.
function generateMock(paperId) {
  const cfg = PAPERS[paperId];
  if (!cfg) return null;
  const picked = buildPaper(cfg);
  return {
    paperId: cfg.id, tier: cfg.tier, paper: cfg.paper, name: cfg.label, sub: cfg.sub,
    durationSec: cfg.durationSec, marking: cfg.marking, total: picked.length,
    questions: picked.map((p, i) => ({
      no: i + 1, id: p.q.id, section: p.as, qualifying: p.qualifying,
      topic: p.q.topic, text: p.q.text, options: p.q.options,
    })),
  };
}

function getPaper(paperId) { return PAPERS[paperId] || null; }
function getFull(id) { return ANSWER_INDEX.get(id) || null; }

// Reverse map for scoring: original pool section -> { as, qualifying } for a paper.
function moduleMap(paperId) {
  const cfg = PAPERS[paperId];
  const map = {};
  if (cfg) cfg.composition.forEach((m) => { map[m.from] = { as: m.as, qualifying: !!m.qualifying }; });
  return map;
}

function bankSummary() {
  const counts = Object.fromEntries(Object.entries(GROUPED).map(([s, a]) => [s, a.length]));
  return {
    sections: counts,
    tier1Total: BANK_COUNTS.tier1,
    tier2Total: BANK_COUNTS.tier2 + BANK_COUNTS.computer,
    papers: Object.values(PAPERS).map((p) => ({
      id: p.id, label: p.label, sub: p.sub, tier: p.tier, paper: p.paper,
      total: p.composition.reduce((a, m) => a + m.count, 0),
      durationSec: p.durationSec, marking: p.marking,
    })),
  };
}

// ---- Previous Year papers (seeded -> stable) ----------------------------
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PYQ_PAPERS = [
  { id: 'pyq-t1-2024', paperId: 't1', year: 2024, name: 'SSC CGL 2024 · Tier 1' },
  { id: 'pyq-t1-2023', paperId: 't1', year: 2023, name: 'SSC CGL 2023 · Tier 1' },
  { id: 'pyq-t1-2022', paperId: 't1', year: 2022, name: 'SSC CGL 2022 · Tier 1' },
  { id: 'pyq-t1-2021', paperId: 't1', year: 2021, name: 'SSC CGL 2021 · Tier 1' },
  { id: 'pyq-t1-2020', paperId: 't1', year: 2020, name: 'SSC CGL 2020 · Tier 1' },
  { id: 'pyq-t2p1-2024', paperId: 't2p1', year: 2024, name: 'SSC CGL 2024 · Tier 2 Paper 1' },
  { id: 'pyq-t2p1-2023', paperId: 't2p1', year: 2023, name: 'SSC CGL 2023 · Tier 2 Paper 1' },
  { id: 'pyq-t2p1-2022', paperId: 't2p1', year: 2022, name: 'SSC CGL 2022 · Tier 2 Paper 1' },
  { id: 'pyq-t2p1-2021', paperId: 't2p1', year: 2021, name: 'SSC CGL 2021 · Tier 2 Paper 1' },
  { id: 'pyq-t2p1-2020', paperId: 't2p1', year: 2020, name: 'SSC CGL 2020 · Tier 2 Paper 1' },
  { id: 'pyq-t2p2-2024', paperId: 't2p2', year: 2024, name: 'SSC CGL 2024 · Tier 2 Paper 2 (Statistics)' },
  { id: 'pyq-t2p2-2023', paperId: 't2p2', year: 2023, name: 'SSC CGL 2023 · Tier 2 Paper 2 (Statistics)' },
  { id: 'pyq-t2p3-2024', paperId: 't2p3', year: 2024, name: 'SSC CGL 2024 · Tier 2 Paper 3 (Finance)' },
  { id: 'pyq-t2p3-2023', paperId: 't2p3', year: 2023, name: 'SSC CGL 2023 · Tier 2 Paper 3 (Finance)' },
];

function pyqList() {
  return PYQ_PAPERS.map((p) => {
    const cfg = PAPERS[p.paperId];
    return { id: p.id, paperId: p.paperId, year: p.year, name: p.name,
      total: cfg.composition.reduce((a, m) => a + m.count, 0), durationSec: cfg.durationSec };
  });
}

function generatePyq(id) {
  const paper = PYQ_PAPERS.find((p) => p.id === id);
  if (!paper) return null;
  const cfg = PAPERS[paper.paperId];
  const rnd = mulberry32(hashStr(id));
  const picked = buildPaper(cfg, rnd);
  return {
    paperId: cfg.id, tier: cfg.tier, paper: cfg.paper, name: paper.name, year: paper.year, pyqId: id,
    durationSec: cfg.durationSec, marking: cfg.marking, total: picked.length,
    questions: picked.map((p, i) => ({
      no: i + 1, id: p.q.id, section: p.as, qualifying: p.qualifying, topic: p.q.topic, text: p.q.text, options: p.q.options,
    })),
  };
}

module.exports = { generateMock, getPaper, getFull, moduleMap, bankSummary, PAPERS, pyqList, generatePyq, loadBank };
