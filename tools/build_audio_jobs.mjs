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
  // Replace ellipsis templates & em-dash pauses
  s = s.replace(/[…]+/g, ' ').replace(/\.{3,}/g, ' ');
  s = s.replace(/\s*[—–]\s*/g, ' ');
  // Remove leading hyphen on suffixes
  s = s.replace(/^-+/, '');
  // Replace slash / equals separators with natural Indonesian pause
  s = s.replace(/\s*[\/＝=]\s*/g, ', ');
  // Remove remaining parentheses around optional Latin words
  s = s.replace(/[()]/g, '');
  // Native Indonesian phonetic pronunciation for acronyms, abbreviations & loanwords
  s = s.replace(/\bUGD\s*,\s*IGD\b/gi, 'i ge de');
  s = s.replace(/\bIGD\b/g, 'i ge de');
  s = s.replace(/\bUGD\b/g, 'u ge de');
  s = s.replace(/\bUSG\b/g, 'u es ge');
  s = s.replace(/\bATM\b/g, 'a te em');
  s = s.replace(/\bSMA\b/g, 'es em a');
  s = s.replace(/\bSRS\b/g, 'es er es');
  s = s.replace(/\bmeN-?\b/g, 'me');
  s = s.replace(/\bcheck-in\b/gi, 'cek in');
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
const STUDIO_VOICES = {
  f: 'id-ID-GadisNeural',
  m: 'id-ID-ArdiNeural'
};
const GEMINI_MODEL = 'gemini-3.8-flash-tts';
const GEMINI_VOICES = ['Zephyr', 'Kore', 'Orus', 'Puck'];

function clipHash(text) {
  return crypto.createHash('sha1').update(`${VOICE_KEY}|${text}`, 'utf8').digest('hex').slice(0, 16);
}

function slugify(text) {
  const s = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28)
    .replace(/-+$/, '');
  return s || 'clip';
}

const AUDIO_DIRS = [
  'numbers',
  'vocab/a1',
  'vocab/a2',
  'vocab/b1',
  'vocab/b2',
  'examples/a1',
  'examples/a2',
  'examples/b1',
  'examples/b2',
  'sentences',
  'grammar',
  'affixes',
  'system'
];
const DIR_INDEX = new Map(AUDIO_DIRS.map((d, i) => [d, i]));

const vocab = JSON.parse(fs.readFileSync(path.join(dataDir, 'vocab.json'), 'utf8'));
const examples = JSON.parse(fs.readFileSync(path.join(dataDir, 'examples.json'), 'utf8'));
const sentences = JSON.parse(fs.readFileSync(path.join(dataDir, 'sentences.json'), 'utf8'));
const grammar = JSON.parse(fs.readFileSync(path.join(dataDir, 'grammar.json'), 'utf8'));

// Load affixes.js in a tiny VM sandbox to extract all affix words & examples
const affixSandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(webDir, 'affixes.js'), 'utf8'), affixSandbox);
const A = affixSandbox.window.A;

const vocabLevel = new Map();
for (const w of vocab) vocabLevel.set(String(w.e || '').toLowerCase(), String(w.l || 'A1').toLowerCase());

const jobsMap = new Map();
function addText(raw, cat, kind = 'auto') {
  const spoken = toSpokenIndonesian(raw);
  if (!spoken || /[\u3400-\u9fff]/.test(spoken)) return;
  const wordCount = spoken.split(/\s+/).filter(Boolean).length;
  const rate = kind === 'num' ? '-5%' : (wordCount <= 3 ? '-8%' : '-4%');
  if (!jobsMap.has(spoken)) {
    const h = clipHash(spoken);
    const s = slugify(spoken);
    const dir = DIR_INDEX.has(cat) ? cat : 'sentences';
    jobsMap.set(spoken, {
      h,
      c: dir,
      s,
      f: `${dir}/${s}_${h.slice(0, 8)}.mp3`,
      t: spoken,
      r: rate
    });
  }
}

// 1. Number building blocks (36 dedicated clips for smooth 1..1,000,000 dynamic playback)
const NUM_BLOCKS = [
  'nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan',
  'sepuluh', 'sebelas', 'dua belas', 'tiga belas', 'empat belas', 'lima belas',
  'enam belas', 'tujuh belas', 'delapan belas', 'sembilan belas',
  'dua puluh', 'tiga puluh', 'empat puluh', 'lima puluh', 'enam puluh',
  'tujuh puluh', 'delapan puluh', 'sembilan puluh',
  'puluh', 'belas', 'seratus', 'ratus', 'seribu', 'ribu', 'sejuta', 'juta'
];
for (const nb of NUM_BLOCKS) addText(nb, 'numbers', 'num');

// 2. All 1,138 vocab words grouped by CEFR level (vocab/a1..b2)
for (const w of vocab) addText(w.e, 'vocab/' + String(w.l || 'A1').toLowerCase());

// 3. All 1,138 vocab examples grouped by CEFR level (examples/a1..b2)
for (const [k, ex] of Object.entries(examples)) {
  if (Array.isArray(ex) && ex[1]) {
    const lv = vocabLevel.get(k.toLowerCase()) || 'a1';
    addText(ex[1], 'examples/' + lv);
  }
}

// 4. All sentences (5 units, Q&A replies, 144 ordering sentences, word tiles, splitSent tokens & extra dict)
const DICT_SPLIT = {};
const addDictSplit = (word) => {
  const k = String(word || '').toLowerCase().replace(/[?!.,]/g, '').replace(/\s*\/\s*/g, '/').trim();
  if (!k) return;
  (DICT_SPLIT[k] = DICT_SPLIT[k] || []).push(word);
  if (k.includes('/')) {
    String(word).split('/').map(x => x.trim()).filter(Boolean).forEach(o => {
      const kk = o.toLowerCase().replace(/[?!.,]/g, '').trim();
      if (kk) (DICT_SPLIT[kk] = DICT_SPLIT[kk] || []).push(o);
    });
  }
};
for (const w of vocab) addDictSplit(w.e);
for (const x of (sentences.extraDict || [])) addDictSplit(x[0]);
if (DICT_SPLIT['mi/mie']) DICT_SPLIT['mi'] = DICT_SPLIT['mie'] = DICT_SPLIT['mi/mie'];

function extractSplitTokens(sent) {
  const t = String(sent || '').replace(/[?!.,()＝=\/]/g, ' ').split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < t.length;) {
    let hit = null;
    for (let n = 3; n >= 1 && !hit; n--) {
      if (i + n > t.length) continue;
      const k = t.slice(i, i + n).join(' ').toLowerCase();
      if (DICT_SPLIT[k]) hit = [DICT_SPLIT[k][0], n];
    }
    if (hit) { out.push(hit[0]); i += hit[1]; continue; }
    const w = t[i], lw = w.toLowerCase();
    if (lw.endsWith('nya') && DICT_SPLIT[lw.slice(0, -3)]) {
      out.push(DICT_SPLIT[lw.slice(0, -3)][0], '-nya');
      i++;
      continue;
    }
    out.push(w);
    i++;
  }
  return out;
}

const hasCaseVariant = (raw) => {
  const s = toSpokenIndonesian(raw);
  if (!s) return true;
  return jobsMap.has(s) || jobsMap.has(s.toLowerCase()) || jobsMap.has(s.charAt(0).toUpperCase() + s.slice(1));
};

for (const u of sentences.units) {
  for (const q of u.q) {
    addText(q[0], 'sentences');
    if (q[2]) addText(q[2], 'sentences');
  }
}
for (const o of sentences.order) {
  addText(o[2], 'sentences');
  if (Array.isArray(o[3])) o[3].forEach(alt => addText(alt, 'sentences'));
}
for (const x of (sentences.extraDict || [])) addText(x[0], 'sentences');

// Ensure 100% of clickable word tiles & splitSent breakdown tokens in practice.html have dedicated clips
for (const u of sentences.units) {
  for (const q of u.q) {
    for (const tok of extractSplitTokens(q[0])) if (!hasCaseVariant(tok)) addText(tok, 'sentences');
    if (q[2]) for (const tok of extractSplitTokens(q[2])) if (!hasCaseVariant(tok)) addText(tok, 'sentences');
  }
}
for (const o of sentences.order) {
  const allSents = [o[2], ...(Array.isArray(o[3]) ? o[3] : [])];
  for (const s of allSents) {
    for (const tok of s.replace(/[?.!,]/g, ' ').split(/\s+/).filter(Boolean)) {
      if (!hasCaseVariant(tok)) addText(tok, 'sentences');
    }
    for (const tok of extractSplitTokens(s)) {
      if (!hasCaseVariant(tok)) addText(tok, 'sentences');
    }
  }
}

// 5. All grammar examples, filled cloze sentences, and filled contrast sentences
for (const g of grammar.cards) addText(g.id_ex, 'grammar');
for (const arr of Object.values(grammar.cloze || {})) {
  for (const q of arr) addText(q.q.replace(/（[\s　]*）/, q.a), 'grammar');
}
for (const c of (grammar.contrast || [])) {
  const filled = c.q.replace(/（[\s　]*）/, c.o[c.a]);
  if (!/[\u3400-\u9fff]/.test(filled)) addText(filled, 'grammar');
  addText(c.o[c.a], 'grammar');
}

// 6. All affix families & quiz answers
for (const fam of (A.FAMILIES || [])) {
  addText(fam.root, 'affixes');
  for (const f of fam.forms) {
    addText(f.f, 'affixes');
    addText(f.ex, 'affixes');
  }
}
for (const q of (A.QUIZ_BANK || [])) addText(q.ans, 'affixes');

// 7. Demo greeting for the Test button
addText('Selamat pagi! Mari kita belajar bahasa Indonesia bersama.', 'system');

const jobs = [...jobsMap.values()].sort((a, b) => a.f.localeCompare(b.f));

// Verify zero relative-path collisions
const seenPaths = new Set();
for (const j of jobs) {
  if (seenPaths.has(j.f)) throw new Error(`Audio path collision: ${j.f}`);
  seenPaths.add(j.f);
}

const payload = {
  voiceKey: VOICE_KEY,
  voiceName: VOICE_NAME,
  voices: STUDIO_VOICES,
  geminiModel: GEMINI_MODEL,
  geminiVoices: GEMINI_VOICES,
  dirs: AUDIO_DIRS,
  numBlocks: NUM_BLOCKS,
  jobs
};

const outPath = path.join(dataDir, 'audio_jobs.json');
fs.writeFileSync(outPath, JSON.stringify(payload), 'utf8');

// Compact runtime lookup index: hash16 -> [dirIndex, slug]
const filesIndex = {};
const byHash = [...jobs].sort((a, b) => a.h.localeCompare(b.h));
for (const j of byHash) {
  filesIndex[j.h] = [DIR_INDEX.get(j.c), j.s];
}
const indexPayload = {
  v: 3,
  voices: Object.keys(STUDIO_VOICES),
  geminiModel: GEMINI_MODEL,
  geminiVoices: GEMINI_VOICES,
  dirs: AUDIO_DIRS,
  nums: NUM_BLOCKS,
  files: filesIndex
};
const indexPath = path.join(dataDir, 'audio_index.json');
fs.writeFileSync(indexPath, JSON.stringify(indexPayload), 'utf8');

console.log(`Generated audio_jobs.json (${jobs.length} clips, ${fs.statSync(outPath).size} bytes) & audio_index.json (${fs.statSync(indexPath).size} bytes)`);
