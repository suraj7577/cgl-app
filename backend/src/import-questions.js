// Import questions from a spreadsheet into a question bank.
//
// Usage:
//   npm run import -- <file.xlsx> --target <tier1|tier2|computer> [--section "Name"] [--sheet "SheetName"]
//
// Recognised columns (case-insensitive, flexible):
//   question            : the question text          (required)
//   option_a..d / A..D  : the four options           (required)
//   correct_index       : 0-3                         (or...)
//   correct_option /Answer: letter A-D, or the exact option text
//   explanation         : optional
//   section             : optional (else --section / target default)
//   topic               : optional (else "General")
//
// Existing questions are kept; new ones are appended with fresh ids.
const fs = require('fs');
const path = require('path');
let XLSX;
try { XLSX = require('xlsx'); } catch (e) {
  console.error('Missing dependency "xlsx". Run:  npm install  (it is in package.json)');
  process.exit(1);
}

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };

const TARGETS = { tier1: 'tier1.json', tier2: 'tier2.json', computer: 'computer.json' };
const target = opt('target', 'computer');
if (!file || !TARGETS[target]) {
  console.error('Usage: npm run import -- <file.xlsx> --target <tier1|tier2|computer> [--section "Name"] [--sheet "Sheet"]');
  process.exit(1);
}

const defaultSection = opt('section', target === 'tier2' ? 'Statistics' : target === 'computer' ? 'Computer Knowledge' : 'General Awareness');
const dataDir = path.join(__dirname, '..', 'data');
const outPath = path.join(dataDir, TARGETS[target]);

// --- read sheet ---
const wb = XLSX.readFile(file);
const sheetName = opt('sheet', wb.SheetNames[0]);
const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
console.log(`Read ${rows.length} rows from "${sheetName}" of ${path.basename(file)}`);

// --- flexible column resolver ---
function pick(row, patterns) {
  const keys = Object.keys(row);
  for (const p of patterns) {
    const k = keys.find((key) => p.test(key.trim()));
    if (k) return row[k];
  }
  return undefined;
}
const letterToIdx = { a: 0, b: 1, c: 2, d: 3 };

const existing = JSON.parse(fs.readFileSync(outPath, 'utf8'));
const stamp = Date.now().toString(36);
let added = 0, skipped = 0;

rows.forEach((row, i) => {
  const text = (pick(row, [/^question$/i, /question/i]) || '').toString().trim();
  const options = [
    pick(row, [/option[_ ]?a/i, /^a$/i]),
    pick(row, [/option[_ ]?b/i, /^b$/i]),
    pick(row, [/option[_ ]?c/i, /^c$/i]),
    pick(row, [/option[_ ]?d/i, /^d$/i]),
  ].map((o) => (o === undefined ? '' : o.toString().trim()));

  let answer = pick(row, [/correct[_ ]?index/i]);
  if (answer === '' || answer === undefined) {
    const co = (pick(row, [/correct[_ ]?option/i, /^answer$/i]) || '').toString().trim();
    if (co.length === 1 && letterToIdx[co.toLowerCase()] !== undefined) answer = letterToIdx[co.toLowerCase()];
    else { const m = options.findIndex((o) => o && o.toLowerCase() === co.toLowerCase()); answer = m >= 0 ? m : ''; }
  }
  answer = parseInt(answer, 10);

  if (!text || options.some((o) => !o) || Number.isNaN(answer) || answer < 0 || answer > 3) { skipped++; return; }

  existing.push({
    id: `${target[0]}imp-${stamp}-${i}`,
    section: (pick(row, [/section/i]) || defaultSection).toString().trim(),
    topic: (pick(row, [/topic/i]) || 'General').toString().trim(),
    text, options, answer,
    explanation: (pick(row, [/explanation/i]) || '').toString().trim(),
  });
  added++;
});

fs.writeFileSync(outPath, JSON.stringify(existing, null, 0));
console.log(`✓ Added ${added} questions to ${TARGETS[target]} (skipped ${skipped} invalid). New total: ${existing.length}.`);
console.log('Restart the backend to load the new questions.');
