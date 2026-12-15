// Canonical Indonesian pronunciation normalizer + audio_jobs.json builder.
// Ensures 100% studio Neural audio coverage across vocab, examples, sentences, grammar, affixes & numbers.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');
const webDir = path.join(rootDir, 'web', 'indonesian');
const dataDir = path.join(webDir, 'data');

// Exact overrides for tricky course templates, slash alternatives, and Indonesian acronyms
export const SPOKEN_OVERRIDES = {
  'mi / mie': 'mi',
  'Bapak / Pak': 'Bapak',
  'mbak / embak': 'mbak',
  'lalu / kemudian': 'lalu',
  'soto / sup': 'soto',
  'angkot / mikrolet': 'angkot',
  'bajaj / bajai': 'bajaj',
  'UGD / IGD': 'i ge de',
  '(Minta) maaf': 'Minta maaf',
  'Apa saja ＝ Terserah': 'Apa saja, terserah',
  'Nama kamu / Anda siapa?': 'Nama kamu siapa?',
  'Nama saya …': 'Nama saya',
  'Berapa umur …?': 'Berapa umur Anda?',
  '… tahun': 'tahun',
  'Berapa harga …?': 'Berapa harganya?',
  'Dari mana …?': 'Dari mana Anda?',
  '… tinggal di mana?': 'Anda tinggal di mana?',
  '… lahir di mana?': 'Anda lahir di mana?',
  '… orang mana?': 'Anda orang mana?',
  'Saya mau …': 'Saya mau',
  '… kerja atau kuliah?': 'Kamu kerja atau kuliah?',
  'Belum, masih single / jomblo': 'Belum, masih jomblo',
  'Bolehkah … bareng?': 'Bolehkah kita bareng?',
  '-nya': 'nya',
  '-mu': 'mu',
  'Apakah kamu orang Taiwan / Indonesia? ＝ Kamu orang Taiwan / Indonesia tidak (gak)?': 'Apakah kamu orang Taiwan? Kamu orang Taiwan tidak?',
  'Saya bukan orang Taiwan / Indonesia.': 'Saya bukan orang Taiwan.',
  'tidak mau ＝ gak mau': 'tidak mau, gak mau',
  'tidak ada ＝ gak ada': 'tidak ada, gak ada',
  'Kamu bisa naik bus / kereta api / pesawat.': 'Kamu bisa naik bus, kereta api, atau pesawat.',
  'Kalau ke Bandung, naik kereta api (lebih / paling) cepat / lambat / nyaman / enak / bagus.': 'Kalau ke Bandung, naik kereta api lebih cepat dan nyaman.',
  'Apa ini? / Ini apa?': 'Apa ini? Ini apa?',
  'Apa itu? / Itu apa?': 'Apa itu? Itu apa?',
  'Sedang apa? / Lagi apa?': 'Sedang apa? Lagi apa?',
  'Monumen Nasional (Monas)': 'Monumen Nasional, Monas',
  'Daerah Khusus Ibukota Jakarta': 'Daerah Khusus Ibu Kota Jakarta'
};

export function toSpokenIndonesian(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (SPOKEN_OVERRIDES[s]) return SPOKEN_OVERRIDES[s];
  // Remove CJK parenthetical annotations like (量詞), (天體), (含你)
  s = s.replace(/\s*[（(][^()（）]*[\u3400-\u9fff][^()（）]*[)）]/g, '');
  // Replace ellipsis templates
  s = s.replace(/[…]+/g, ' ').replace(/\.{3,}/g, ' ');
  // Remove leading hyphen on suffixes
  s = s.replace(/^-+/, '');
  // Replace slash / equals separators with natural Indonesian pause
  s = s.replace(/\s*[\/＝=]\s*/g, ', ');
  // Remove remaining parentheses around optional Latin words
  s = s.replace(/[()]/g, '');
  // Native Indonesian phonetic pronunciation for acronyms & abbreviations
  s = s.replace(/\bUGD\s*,\s*IGD\b/gi, 'i ge de');
  s = s.replace(/\bIGD\b/g, 'i ge de');
  s = s.replace(/\bUGD\b/g, 'u ge de');
  s = s.replace(/\bUSG\b/g, 'u es ge');
  s = s.replace(/\bATM\b/g, 'a te em');
  s = s.replace(/\bQRIS\b/g, 'kris');
  s = s.replace(/\bWi-?Fi\b/gi, 'wai fai');
  s = s.replace(/\bW\.?\s*C\.?\b/g, 'we se');
  s = s.replace(/\bH\.?\s*P\.?\b/g, 'ha pe');
  s = s.replace(/\bAC\b/g, 'a se');
  s = s.replace(/\bBundaran HI\b/g, 'Bundaran Ha I');
  s = s.replace(/\bSIM\b/g, 'sim');
  s = s.replace(/\b38,5\b/g, 'tiga puluh delapan koma lima');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

const VOICE_KEY = 'f';
const VOICE_NAME = 'id-ID-GadisNeural';

function clipHash(text) {
  return crypto.createHash('sha1').update(`${VOICE_KEY}|${text}`, 'utf8').digest('hex').slice(0, 16);
}

const vocab = JSON.parse(fs.readFileSync(path.join(dataDir, 'vocab.json'), 'utf8'));
const examples = JSON.parse(fs.readFileSync(path.join(dataDir, 'examples.json'), 'utf8'));
const sentences = JSON.parse(fs.readFileSync(path.join(dataDir, 'sentences.json'), 'utf8'));
const grammar = JSON.parse(fs.readFileSync(path.join(dataDir, 'grammar.json'), 'utf8'));

// Load affixes.js in a tiny VM sandbox to extract all affix words & examples
const affixSandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(webDir, 'affixes.js'), 'utf8'), affixSandbox);
const A = affixSandbox.window.A;

const jobsMap = new Map();
function addText(raw, kind = 'auto') {
  const spoken = toSpokenIndonesian(raw);
  if (!spoken || /[\u3400-\u9fff]/.test(spoken)) return;
  const wordCount = spoken.split(/\s+/).filter(Boolean).length;
  const rate = kind === 'num' ? '-5%' : (wordCount <= 3 ? '-8%' : '-4%');
  if (!jobsMap.has(spoken)) {
    jobsMap.set(spoken, { h: clipHash(spoken), t: spoken, r: rate });
  }
}

// 1. All 1,138 vocab words
for (const w of vocab) addText(w.e);

// 2. All 1,138 vocab examples
for (const ex of Object.values(examples)) {
  if (Array.isArray(ex) && ex[1]) addText(ex[1]);
}

// 3. All sentences (5 units, Q&A replies, 144 ordering sentences, extra dict)
for (const u of sentences.units) {
  for (const q of u.q) {
    addText(q[0]);
    if (q[2]) addText(q[2]);
  }
}
for (const o of sentences.order) {
  addText(o[2]);
  if (Array.isArray(o[3])) o[3].forEach(alt => addText(alt));
}
for (const x of (sentences.extraDict || [])) addText(x[0]);

// 4. All grammar examples, filled cloze sentences, and filled contrast sentences
for (const g of grammar.cards) addText(g.id_ex);
for (const arr of Object.values(grammar.cloze || {})) {
  for (const q of arr) addText(q.q.replace(/（[\s　]*）/, q.a));
}
for (const c of (grammar.contrast || [])) {
  const filled = c.q.replace(/（[\s　]*）/, c.o[c.a]);
  if (!/[\u3400-\u9fff]/.test(filled)) addText(filled);
  addText(c.o[c.a]);
}

// 5. All affix families & quiz answers
for (const fam of (A.FAMILIES || [])) {
  addText(fam.root);
  for (const f of fam.forms) {
    addText(f.f);
    addText(f.ex);
  }
}
for (const q of (A.QUIZ_BANK || [])) addText(q.ans);

// 6. Demo greeting for the Test button
addText('Selamat pagi! Mari kita belajar bahasa Indonesia bersama.');

// 7. Number building blocks (for smooth dynamic 1..1,000,000 numbers pack nums.json)
const NUM_BLOCKS = [
  'nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan',
  'sepuluh', 'sebelas', 'dua belas', 'tiga belas', 'empat belas', 'lima belas',
  'enam belas', 'tujuh belas', 'delapan belas', 'sembilan belas',
  'dua puluh', 'tiga puluh', 'empat puluh', 'lima puluh', 'enam puluh',
  'tujuh puluh', 'delapan puluh', 'sembilan puluh',
  'puluh', 'belas', 'seratus', 'ratus', 'seribu', 'ribu', 'sejuta', 'juta'
];
for (const nb of NUM_BLOCKS) addText(nb, 'num');

const jobs = [...jobsMap.values()].sort((a, b) => a.h.localeCompare(b.h));
const payload = {
  voiceKey: VOICE_KEY,
  voiceName: VOICE_NAME,
  numBlocks: NUM_BLOCKS,
  jobs
};

const outPath = path.join(dataDir, 'audio_jobs.json');
fs.writeFileSync(outPath, JSON.stringify(payload), 'utf8');
console.log(`Generated audio_jobs.json: ${jobs.length} unique studio clips (${fs.statSync(outPath).size} bytes)`);
