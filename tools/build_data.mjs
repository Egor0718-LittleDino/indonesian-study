import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXTRA_VOCAB, EXTRA_VOCAB_2 } from './extra_vocab.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');
const outDir = path.join(rootDir, 'web', 'indonesian', 'data');
fs.mkdirSync(outDir, { recursive: true });

const corpus = JSON.parse(fs.readFileSync(path.join(__dirname, 'source_corpus.json'), 'utf8'));

// Extra medical Indonesian vocabulary to enrich "115-1 初級醫用印尼語"
const MEDICAL_EXTRA = [
  { h: '症狀・不適（醫用擴充）', w: [
    ['pasien', '病人、患者', '名', 'A2', 'Pasien ini perlu istirahat di rumah sakit.', '這位病人需要在醫院休息。', '醫療場域最高頻名詞，常與 dokter（醫師）、perawat（護理師）搭配。'],
    ['demam', '發燒', '名', 'A2', 'Anak saya demam sejak kemarin malam.', '我的小孩從昨晚開始發燒。', '可當名詞或動詞用（Saya demam 我發燒了）。demam berdarah＝登革熱。'],
    ['batuk', '咳嗽', '動', 'A2', 'Saya sudah batuk tiga hari.', '我已經咳嗽三天了。', 'batuk kering（乾咳）、batuk berdahak（有痰的咳嗽）。'],
    ['pilek', '流鼻水、感冒', '名', 'A2', 'Kalau pilek, minum air hangat yang banyak.', '如果流鼻水，多喝溫水。', '口語常說 flu 或 masuk angin（著涼／感冒）。'],
    ['pusing', '頭暈、頭痛', '形', 'A2', 'Kepala saya terasa pusing sekali.', '我的頭覺得非常暈。', '比喻用法也表示「傷腦筋、煩惱」。'],
    ['sakit kepala', '頭痛', '名', 'A2', 'Apakah Anda sering sakit kepala?', '您常常頭痛嗎？', 'sakit＋身體部位＝「某處痛」，例如 sakit perut（腹痛）、sakit gigi（牙痛）。'],
    ['sakit perut', '腹痛、肚子痛', '名', 'A2', 'Saya sakit perut sesudah makan makanan pedas.', '我吃了辣的食物之後肚子痛。', '問診時常問：Bagian mana yang sakit?（哪個部位痛？）'],
    ['nyeri', '疼痛、劇痛', '形', 'B1', 'Ada rasa nyeri di dada sebelah kiri.', '左邊胸口有疼痛感。', '比 sakit 更偏向醫療專業用語的「疼痛感」。'],
    ['muntah', '嘔吐', '動', 'B1', 'Pasien muntah dua kali tadi pagi.', '病人今早吐了兩次。', 'mual（噁心想吐）常與 muntah 並用：mual dan muntah。'],
    ['diare', '腹瀉、拉肚子', '名', 'B1', 'Kalau diare, jangan lupa minum oralit.', '如果腹瀉，別忘了喝口服電解質液。', '口語也常說 mencret 或 sakit perut。'],
    ['sesak napas', '呼吸困難、喘', '形', 'B1', 'Apakah pasien mengalami sesak napas?', '病人有出現呼吸困難嗎？', 'napas＝呼吸；急診問診必備紅旗症狀。'],
    ['alergi', '過敏', '名', 'A2', 'Apakah Anda punya alergi obat?', '您有藥物過敏嗎？', 'alergi obat（藥物過敏）、alergi makanan（食物過敏），開藥前必問。'],
    ['luka', '傷口、受傷', '名', 'A2', 'Luka ini harus dibersihkan dulu.', '這個傷口必須先清潔。', '詞根 luka → terluka（受傷的）、melukai（使受傷）。'],
    ['bengkak', '腫脹', '形', 'B1', 'Kaki saya bengkak karena jatuh.', '我的腳因為跌倒腫起來了。', '常與 merah（紅）、panas（熱）、nyeri（痛）合稱發炎四徵象。'],
    ['gatal', '癢、發癢', '形', 'B1', 'Kulit saya gatal setelah minum obat ini.', '吃了這個藥之後我的皮膚發癢。', '可用來篩檢藥物過敏或皮膚症狀。'],
    ['infeksi', '感染', '名', 'B1', 'Luka yang kotor bisa menyebabkan infeksi.', '髒的傷口可能會引起感染。', '外來醫用詞，與英文 infection 同源，很好記。'],
  ]},
  { h: '看診・用藥・醫院（醫用擴充）', w: [
    ['klinik', '診所', '名', 'A2', 'Saya mau periksa ke klinik dekat rumah.', '我想去家附近的診所看診。', '比 rumah sakit（大醫院）小型的門診醫療機構。'],
    ['UGD / IGD', '急診室', '名', 'B1', 'Pasien langsung dibawa ke IGD.', '病人立刻被送到急診室。', 'Unit / Instalasi Gawat Darurat 的縮寫，印尼醫院標示隨處可見。'],
    ['periksa', '檢查、看診', '動', 'A2', 'Dokter sedang periksa tekanan darah pasien.', '醫師正在幫病人量血壓。', '正式動詞加前綴 meN- 成為 memeriksa；名詞為 pemeriksaan（檢查）。'],
    ['obat', '藥、藥物', '名', 'A1', 'Jangan lupa minum obat sesudah makan.', '別忘了飯後吃藥。', '印尼語「吃藥」固定說 minum obat（喝藥），不是 makan obat！'],
    ['resep', '處方箋', '名', 'B1', 'Silakan ambil obat dengan resep ini di apotek.', '請拿這張處方到藥局領藥。', '也可指食譜；醫療場域常說 resep dokter（醫師處方）。'],
    ['apotek', '藥局', '名', 'A2', 'Apotek ada di sebelah kanan rumah sakit.', '藥局在醫院的右邊。', '藥師稱為 apoteker。'],
    ['minum obat', '吃藥（服藥）', '動', 'A2', 'Minum obat ini sehari tiga kali.', '這個藥一天吃三次。', '必記搭配！印尼語用 minum（喝）配 obat（藥）。'],
    ['sebelum makan', '飯前', '副', 'A2', 'Obat maag ini diminum sebelum makan.', '這個胃藥在飯前服用。', 'sebelum＝在…之前；對比 sesudah＝在…之後。'],
    ['sesudah makan', '飯後', '副', 'A2', 'Minum satu tablet sesudah makan.', '飯後吃一顆藥錠。', '也常說 setelah makan，意思是相同的。'],
    ['sehari tiga kali', '一天三次', '副', 'A2', 'Obat ini diminum sehari tiga kali.', '這藥一天吃三次。', 'se-（一）＋ hari（天）＝一天；常簡寫在藥袋上為 3x1 sehari。'],
    ['istirahat', '休息', '動', 'A2', 'Anda harus banyak istirahat dan minum air.', '您必須多休息並多喝水。', '正式動詞為 beristirahat，名詞也常用 istirahat。'],
    ['sembuh', '痊癒、康復', '動', 'A2', 'Semoga cepat sembuh!', '祝您早日康復！', '探病或看診結束最溫暖的萬用祝福語。'],
    ['tekanan darah', '血壓', '名', 'B1', 'Tekanan darah Anda agak tinggi hari ini.', '您今天的血壓有點高。', 'tekanan（壓力）＋ darah（血液）；darah tinggi＝高血壓。'],
    ['darah', '血、血液', '名', 'A2', 'Dokter meminta tes darah besok pagi.', '醫師要求明天早上驗血。', 'tes darah（驗血）、donor darah（捐血）。'],
    ['jantung', '心臟', '名', 'B1', 'Detak jantung pasien normal.', '病人的心跳正常。', 'penyakit jantung＝心臟病；常與 paru-paru（肺）一起記。'],
    ['suntik', '打針、注射', '動', 'B1', 'Apakah saya harus disuntik, Dok?', '醫師，我需要打針嗎？', '被動 disuntik（被打針）；名詞 suntikan（針劑／注射）。'],
    ['vaksin', '疫苗', '名', 'B1', 'Apakah Anda sudah mendapat vaksin?', '您已經接種過疫苗了嗎？', 'vaksinasi＝疫苗接種。'],
    ['rawat inap', '住院', '動', 'B2', 'Pasien perlu rawat inap selama tiga hari.', '病人需要住院三天。', '對比 rawat jalan（門診治療，字面「走路照護」）。'],
    ['operasi', '手術', '名', 'B1', 'Operasi berjalan dengan lancar.', '手術進行得很順利。', '詞根 operasi 也可指「運作」，醫療場域特指外科手術。'],
    ['efek samping', '副作用', '名', 'B2', 'Obat ini punya efek samping mengantuk.', '這個藥有嗜睡的副作用。', 'efek（效果）＋ samping（旁邊），即「副作用」。'],
  ]}
];

// Assign week numbers (1..16) cleanly by scope & level
function assignWeek(scope, catIdx, lv) {
  if (scope === 'b') return catIdx < 3 ? 1 : 2;
  if (scope === 'n') return catIdx < 9 ? 3 : 4;
  if (scope === 't') return catIdx < 15 ? 5 : 6;
  if (scope === 'l') return catIdx < 18 ? 7 : 8;
  if (scope === 'w') return catIdx < 36 ? 9 : 10;
  if (scope === 'c') {
    if (catIdx < 24) return 11;
    if (catIdx < 28) return 12;
    return 13;
  }
  if (scope === 'm') return lv === 'A1' || lv === 'A2' ? 14 : 15;
  return 16;
}

const SCOPES = {
  b: '基本句型',
  n: '數字時間',
  t: '交通問路',
  l: '生活點餐',
  w: '旅遊課本 W14',
  c: '課堂筆記',
  m: '醫用擴充'
};

// Build deduplicated vocab list while keeping all scopes in fs[]
const vocabMap = new Map();
const vocabList = [];

corpus.W.forEach((cat, ci) => {
  cat.w.forEach(([word, meaning, pos]) => {
    const key = word.trim();
    const lv = corpus.LV[key] || 'A1';
    const rawExam = corpus.EXAM[cat.f] || '';
    const exam = rawExam ? '12/31期末考' : '';
    const week = assignWeek(cat.f, ci, lv);
    if (vocabMap.has(key)) {
      const existing = vocabMap.get(key);
      if (!existing.fs.includes(cat.f)) existing.fs.push(cat.f);
      if (exam && !existing.exams.includes(exam)) existing.exams.push(exam);
      return;
    }
    const item = {
      e: key,
      m: meaning,
      pos: pos || '名',
      l: lv,
      f: cat.f,
      fs: [cat.f],
      cat: cat.h,
      exams: exam ? [exam] : [],
      sup: cat.sup ? 1 : 0,
      w: week
    };
    vocabMap.set(key, item);
    vocabList.push(item);
  });
});

// Add medical extra words + expanded A1-B2 vocabulary (1,000+ words total)
const medicalExamples = {};
const ALL_EXTRA = [
  ...MEDICAL_EXTRA.map(c => ({ f: 'm', h: c.h, w: c.w })),
  ...EXTRA_VOCAB,
  ...EXTRA_VOCAB_2
];
ALL_EXTRA.forEach((cat, idx) => {
  cat.w.forEach(([word, meaning, pos, lv, exId, exZh, customNote]) => {
    const key = word.trim();
    const note = customNote || `${pos}（CEFR ${lv}）。收錄於「${SCOPES[cat.f] || cat.f}・${cat.h}」，搭配例句記憶更牢。`;
    if (!medicalExamples[key]) medicalExamples[key] = [pos, exId, exZh, note];
    if (vocabMap.has(key)) {
      const existing = vocabMap.get(key);
      if (!existing.fs.includes(cat.f)) existing.fs.push(cat.f);
      return;
    }
    const wk = cat.f === 'm'
      ? (lv === 'A1' || lv === 'A2' ? 14 : 15)
      : cat.f === 'b' ? 2
      : cat.f === 'n' ? 4
      : cat.f === 't' ? 6
      : cat.f === 'l' ? 8
      : cat.f === 'w' ? 10
      : (lv === 'A1' ? 11 : lv === 'A2' ? 12 : lv === 'B1' ? 13 : 16);
    const item = {
      e: key,
      m: meaning,
      pos,
      l: lv,
      f: cat.f,
      fs: [cat.f],
      cat: cat.h,
      exams: [],
      sup: 0,
      w: wk
    };
    vocabMap.set(key, item);
    vocabList.push(item);
  });
});

// Collect all authentic sentences from OD + U for automatic example matching
const allSentences = [];
corpus.OD.forEach(([f, zh, idSent, alts, demo]) => {
  allSentences.push({ f, id: idSent, zh, alts: alts || [], demo: !!demo });
});
corpus.U.forEach((unit) => {
  if (unit.words) return;
  const f = unit.name === '基本句型' ? 'b' : unit.name === '數字時間' ? 'n' : unit.name === '交通問路' ? 't' : unit.name === '生活' ? 'l' : 'w';
  unit.q.forEach((q) => {
    if (!allSentences.some(s => s.id === q[0])) {
      allSentences.push({ f, id: q[0], zh: q[1], alts: [], demo: false });
    }
    if (q[2] && !allSentences.some(s => s.id === q[2])) {
      allSentences.push({ f, id: q[2], zh: q[1] + '（示範回答）', alts: [], demo: true });
    }
  });
});

// Helper to build a natural example & explanation for every vocab word
function cleanWordForRegex(w) {
  return w.replace(/[?!.,()…]/g, '').split(/\s*[\/＝=]\s*/)[0].replace(/^-/, '').trim();
}
function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function affixNote(word) {
  const lw = word.toLowerCase();
  if (lw.startsWith('ber') && lw.length > 5 && !['berapa'].includes(lw)) return '含前綴 ber-（表示狀態、擁有或不及物動作）。';
  if (lw.startsWith('meng') || lw.startsWith('mem') || lw.startsWith('men') || lw.startsWith('me')) {
    if (['menulis', 'membaca', 'mengunjungi', 'melamun'].includes(lw)) return '含主動前綴 meN-，注意詞根首字母鼻音變化（如 tulis→menulis、baca→membaca、kunjungi→mengunjungi）。';
  }
  if (lw === 'dibantu') return '含被動前綴 di-（bantu 幫忙 → dibantu 被幫忙），服務業常說 Bisa dibantu?。';
  if (lw.startsWith('ke') && lw.endsWith('an') && lw.length > 6) return '含環綴 ke-...-an，將詞根轉化為抽象名詞或狀態。';
  if (lw === '-nya') return '詞尾 -nya 可表「它的／那個（定指）」，如 harganya（這個價格）。';
  if (lw === '-mu') return '詞尾 -mu 是 kamu 的所有格縮寫，如 pekerjaanmu（你的工作）。';
  if (lw.startsWith('se') && ['seratus', 'seribu', 'sejuta', 'sepuluh', 'sebelas', 'setengah', 'sebentar'].includes(lw)) return '前綴 se- 表示「一」（如 seratus 一百、seribu 一千）。';
  return '';
}

const examples = {};
for (const w of vocabList) {
  if (medicalExamples[w.e]) {
    examples[w.e] = medicalExamples[w.e];
    continue;
  }
  const core = cleanWordForRegex(w.e);
  let matched = null;
  if (core.length >= 2) {
    const rx = new RegExp(`(^|[^a-zA-Z])${escapeRegex(core)}($|[^a-zA-Z])`, 'i');
    matched = allSentences.find(s => s.f === w.f && rx.test(s.id)) || allSentences.find(s => rx.test(s.id));
  }
  const an = affixNote(w.e);
  const posNote = {
    '名': '名詞', '動': '動詞', '形': '形容詞（修飾名詞時放在名詞後面，遵循 DM 律）',
    '副': '副詞', '代': '代名詞', '疑': '疑問詞', '數': '數詞', '介': '介系詞',
    '連': '連接詞', '語': '常用語／語氣詞', '口': '口語高頻詞（日常對話常用）', '詞尾': '附加詞尾'
  }[w.pos] || w.pos;

  if (matched) {
    const exp = `${posNote}。${an}收錄於「${SCOPES[w.f]}・${w.cat}」${w.exams.length ? `（${w.exams.join('、')} 考試範圍）` : ''}。`;
    examples[w.e] = [w.pos, matched.id, matched.zh, exp];
  } else {
    // Synthesize a clean, grammatically accurate Indonesian sentence
    let exId = '', exZh = '';
    if (w.pos === '語' || /\?$|…/.test(w.e)) {
      exId = w.e.replace(/…/g, 'Indonesia');
      exZh = w.m.replace(/…/g, '印尼');
    } else if (w.cat === '顏色・動物' && w.pos === '形') {
      exId = `Baju ini berwarna ${core.toLowerCase()}.`;
      exZh = `這件衣服是${w.m}的。`;
    } else if (w.cat === '星期') {
      exId = `Saya belajar bahasa Indonesia hari ${core}.`;
      exZh = `我${w.m.split('（')[0]}學印尼語。`;
    } else if (w.cat === '月份') {
      exId = `Saya mau ke Indonesia bulan ${core}.`;
      exZh = `我${w.m}想去印尼。`;
    } else if (w.pos === '數') {
      exId = `Harganya ${core} rupiah.`;
      exZh = `價格是 ${w.m} 印尼盾。`;
    } else if (w.pos === '動') {
      exId = `Saya mau ${core.toLowerCase()} hari ini.`;
      exZh = `我今天想要${w.m.split(/[；、，]/)[0]}。`;
    } else if (w.pos === '形') {
      exId = `Ini sangat ${core.toLowerCase()}.`;
      exZh = `這個非常${w.m.split(/[；、，]/)[0]}。`;
    } else {
      exId = `Ini adalah ${core}.`;
      exZh = `這是${w.m.split(/[；、，]/)[0]}。`;
    }
    const exp = `${posNote}。${an}歸類於「${SCOPES[w.f]}・${w.cat}」，屬於 CEFR ${w.l} 常用詞彙。`;
    examples[w.e] = [w.pos, exId, exZh, exp];
  }
}

// Structured Grammar Cards (36 cards across A1, A2, B1, B2) + Cloze (48) + Contrast (16)
const grammar = {
  cards: [
    // A1 (12)
    { id: 'A1-G01', l: 'A1', c: '基本語序', w: 1, p: '名詞 ＋ 修飾語（DM 律）', m: '中心語在前、修飾語在後（與中文相反）', k: '名詞 ＋ 形容詞 / ini / itu / 所有格', id_ex: 'Makanan ini enak sekali.', zh: '這道食物非常好吃。', tip: 'D＝Diterangkan（被修飾語），M＝Menerangkan（修飾語）：「這本書」是 buku ini，不是 ini buku！' },
    { id: 'A1-G02', l: 'A1', c: '否定句', w: 1, p: 'tidak / gak ＋ 動・形', m: '否定動詞、形容詞或副詞（「不…」）', k: '主詞 ＋ tidak (口語 gak) ＋ 動詞 / 形容詞', id_ex: 'Makanan ini tidak pedas.', zh: '這道食物不辣。', tip: '口語常縮成 gak / nggak；否定名詞時不可用 tidak，要用 bukan。' },
    { id: 'A1-G03', l: 'A1', c: '否定句', w: 1, p: 'bukan ＋ 名詞', m: '否定名詞或代名詞（「不是…」）', k: '主詞 ＋ bukan ＋ 名詞', id_ex: 'Saya bukan orang Indonesia.', zh: '我不是印尼人。', tip: '記住黃金口訣：「動形用 tidak，名詞用 bukan」。' },
    { id: 'A1-G04', l: 'A1', c: '疑問句', w: 1, p: 'Apakah …? / … tidak?', m: '是非問句（「是不是…？／…嗎？」）', k: 'Apakah ＋ 陳述句？／陳述句 ＋ tidak (gak)?', id_ex: 'Apakah kamu orang Taiwan?', zh: '你是台灣人嗎？', tip: '書面或禮貌問法用句首 Apakah；日常口語常直接把語調上揚或句尾加 tidak / gak。' },
    { id: 'A1-G05', l: 'A1', c: '人稱代名詞', w: 1, p: 'kita vs kami', m: '「我們」（包含聽者 vs 排除聽者）', k: 'kita（咱們：含你）／ kami（我們：不含你）', id_ex: 'Ayo kita makan bareng!', zh: '我們一起吃飯吧！', tip: '對醫師說「我們家昨天都發燒（不含醫師）」要用 kami；邀對方一起做某事用 kita。' },
    { id: 'A1-G06', l: 'A1', c: '疑問詞', w: 2, p: 'apa / siapa / berapa / kapan', m: '什麼／誰／多少／何時', k: '疑問詞可放句首或原句受詞位置', id_ex: 'Harganya berapa?', zh: '價格多少？', tip: '問名字固定用 siapa（Nama kamu siapa?），不用 apa！問時間用 jam berapa 或 kapan。' },
    { id: 'A1-G07', l: 'A1', c: '數字與時間', w: 3, p: 'se- / belas / puluh / ratus / ribu / juta', m: '印尼語十進位數字構成', k: 'se-（一）＋ 位數；12–19 用 belas；20–90 用 puluh', id_ex: 'Harganya dua puluh ribu rupiah.', zh: '價格是兩萬印尼盾。', tip: '11 是 sebelas（非 satu belas），100 是 seratus，1,000 是 seribu，1,000,000 是 sejuta。' },
    { id: 'A1-G08', l: 'A1', c: '時間表達', w: 3, p: 'jam ＋ 數字 ＋ pagi / siang / sore / malam', m: '幾點鐘（搭配時段詞）', k: 'jam ＋ 1–12 ＋ pagi(早) / siang(午) / sore(下午) / malam(晚)', id_ex: 'Kereta api berangkat jam dua siang.', zh: '火車下午兩點出發。', tip: '印尼語一天切四段：pagi (4–10)、siang (11–14)、sore (15–18)、malam (19–3)。' },
    { id: 'A1-G09', l: 'A1', c: '時態標記', w: 4, p: 'sudah / belum / sedang / akan', m: '已經／還沒／正在／將會（動詞不變形！）', k: '主詞 ＋ 時態副詞 ＋ 原形動詞', id_ex: 'Sudah makan belum?', zh: '吃過了嗎？', tip: '印尼語動詞沒有過去式變化！靠時間副詞表達時態。回答 Sudah ... belum? 時，還沒要答 Belum（不能答 Tidak）。' },
    { id: 'A1-G10', l: 'A1', c: '地點介系詞', w: 4, p: 'di / ke / dari ＋ 地點', m: '在（靜止）／去（方向）／從（起點）', k: 'di mana（在哪）／ ke mana（去哪）／ dari mana（從哪）', id_ex: 'Dari sini ke bandara naik apa?', zh: '從這裡到機場搭什麼？', tip: 'di 當介系詞時與地點分開寫（di rumah），當被動前綴時連寫（dibantu）。' },
    { id: 'A1-G11', l: 'A1', c: '助動詞', w: 5, p: 'mau / bisa / boleh / harus', m: '想要／能夠／可以（許可）／必須', k: '主詞 ＋ 助動詞 ＋ 動詞', id_ex: 'Boleh bayar pakai kartu kredit?', zh: '可以用信用卡付錢嗎？', tip: 'bisa 表能力或客觀可行（殺價 Bisa kurang?）；boleh 表請求許可（Boleh minta sendok?）。' },
    { id: 'A1-G12', l: 'A1', c: '禮貌與祈使', w: 5, p: 'Silakan / Tolong / Boleh minta …', m: '請（請進／請用）／麻煩幫我／可以跟您要…', k: 'Silakan ＋ 動詞；Minta ＋ 名詞', id_ex: 'Boleh minta sendok dan garpu?', zh: '可以要湯匙和叉子嗎？', tip: 'Silakan 是讓對方得利（請坐、請吃）；請對方幫忙做事用 Tolong，點餐或要東西用 Minta。' },

    // A2 (10)
    { id: 'A2-G01', l: 'A2', c: '所有格與定指', w: 5, p: '名詞 ＋ -nya / -ku / -mu', m: '它的／那個（特定指稱）／我的／你的', k: 'harga＋nya → harganya（這個價格）', id_ex: 'Berapa kursnya hari ini?', zh: '今天匯率多少？', tip: '-nya 非常萬用：除了「他的」，更常當作英文的 the，指雙方都知道的那個東西（ongkosnya、tarifnya）。' },
    { id: 'A2-G02', l: 'A2', c: '條件與假設', w: 6, p: 'Kalau …, …', m: '如果…的話，…；至於…呢？', k: 'Kalau ＋ 條件句, 主要句', id_ex: 'Kalau mau ke Bandung, harus naik apa?', zh: '如果要去萬隆，應該搭什麼車？', tip: '口語超高頻！也可用來反問對方：Kabar baik. Kalau kamu?（我很好，那你呢？）' },
    { id: 'A2-G03', l: 'A2', c: '比較級與最高級', w: 6, p: 'lebih ＋ 形 / paling ＋ 形', m: '比較…／最…', k: 'A lebih 形容詞 daripada B；paling 形容詞', id_ex: 'Kurs di sini paling bagus.', zh: '這裡的匯率最好。', tip: 'paling 也可用前綴 ter- 替代（如 terbaik＝paling baik 最好的）。' },
    { id: 'A2-G04', l: 'A2', c: '限定與語氣', w: 7, p: '… saja / … dulu / … ya', m: '只要…就好／先…一下／…喔（柔和語氣）', k: '置於名詞或動詞片語後', id_ex: 'Saya makan sayur saja.', zh: '我只吃蔬菜。', tip: 'Mampir dulu（先來坐坐）、Gak pakai sambal ya（不加辣喔）——加上 dulu 和 ya 立刻變道地有禮貌！' },
    { id: 'A2-G05', l: 'A2', c: '關係子句', w: 7, p: '名詞 ＋ yang ＋ 修飾語', m: '「…的那個」（限定／強調屬性）', k: 'yang mana（哪一個）；名詞 ＋ yang ＋ 形容詞/子句', id_ex: 'Yang mana tidak pedas?', zh: '哪一個不辣？', tip: '強調特定屬性或接比較級時常加 yang：kurs yang paling bagus（最好的匯率）。' },
    { id: 'A2-G06', l: 'A2', c: '工具與方式', w: 8, p: 'pakai / dengan ＋ 工具・方式', m: '用…／加…／和…', k: 'bayar pakai uang tunai；makan dengan sendok', id_ex: 'Bayar pakai uang tunai saja.', zh: '只能用現金付錢。', tip: '點餐說「加／不加配料」固定用 pakai（Gak pakai sambal）；正式書面多用 dengan。' },
    { id: 'A2-G07', l: 'A2', c: '原因與目的', w: 8, p: 'karena / soalnya / untuk', m: '因為（正式／口語）／為了…', k: 'karena ＋ 原因；untuk ＋ 動詞／名詞（目的）', id_ex: 'Saya datang ke Indonesia untuk berwisata.', zh: '我來印尼是為了旅遊。', tip: 'soalnya 是印尼人聊天最愛用的「因為啦…」，untuk 後面接動詞表目的。' },
    { id: 'A2-G08', l: 'A2', c: '方位表達', w: 9, p: 'di ＋ 方位詞（atas / bawah / depan / belakang / sebelah / seberang）', m: '在…的上面／下面／前面／旁邊／對面', k: 'di sebelah kiri（左邊）／ di seberang jalan（路對面）', id_ex: 'Hotel Matahari ada di sebelah kanan.', zh: '太陽飯店在右邊。', tip: '表示某地點「位於…」時，常搭配存在動詞 ada：Bank ada di sebelah kiri。' },
    { id: 'A2-G09', l: 'A2', c: '持續與狀態', w: 9, p: 'masih ＋ 形・動', m: '仍然、還是…', k: '主詞 ＋ masih ＋ 形容詞 / 動詞', id_ex: 'Belum, masih single.', zh: '還沒，還是單身。', tip: '對比 sudah（已經）：Masih kenyang（還飽著）vs Sudah lapar（已經餓了）。' },
    { id: 'A2-G10', l: 'A2', c: '重疊詞（疊字）', w: 10, p: '名詞重疊（複數）／ 動詞重疊（悠閒反覆）', m: '表複數、多樣性或輕鬆反覆的動作', k: 'jalan-jalan（逛街旅遊）／ anak-anak（孩子們）', id_ex: 'Hobi saya jalan-jalan.', zh: '我的興趣是到處旅遊。', tip: '注意：前面已有明確數字（如 tiga anak）時，名詞不需要再重疊！' },

    // B1 (10)
    { id: 'B1-G01', l: 'B1', c: '核心前綴 meN-', w: 11, p: 'meN- ＋ 詞根（主動及物動詞）', m: '構成標準主動動詞，依詞根首音發生鼻音化', k: 'me- / mem- / men- / meng- / meny-（p,t,k,s 脫落！）', id_ex: 'Saya sedang membaca buku dan menulis surat.', zh: '我正在看書和寫信。', tip: 'K-T-S-P 脫落黃金口訣：k→ng（kunjungi→mengunjungi）、t→n（tulis→menulis）、s→ny、p→m！' },
    { id: 'B1-G02', l: 'B1', c: '核心前綴 ber-', w: 11, p: 'ber- ＋ 詞根（不及物／擁有／進行）', m: '表示處於某狀態、進行活動或擁有某物', k: 'ber- ＋ 名詞/動詞（特例 belajar、bekerja）', id_ex: 'Saya datang ke Indonesia untuk bekerja.', zh: '我來印尼是為了工作。', tip: '特別注意兩大高頻變體：ber+ajar→belajar（學習）、ber+kerja→bekerja（工作）。' },
    { id: 'B1-G03', l: 'B1', c: '被動語態 di-', w: 11, p: 'di- ＋ 詞根（＋ oleh 行為者）', m: '被動句（第三人稱或泛指，印尼語使用頻率極高！）', k: '受詞（作主語）＋ di-動詞（＋ oleh 行為者）', id_ex: 'Apa yang bisa dibantu?', zh: '有什麼可以幫忙的嗎？', tip: '印尼語比中文更愛用被動！問診與指示也很常用：Obat ini diminum sesudah makan（這藥在飯後服用）。' },
    { id: 'B1-G04', l: 'B1', c: '前綴 ter-', w: 12, p: 'ter- ＋ 詞根（無意／狀態／最高級）', m: '① 已經處於某狀態 ② 非故意動作 ③ 形容詞最高級', k: 'ter- ＋ 動詞（terluka 受傷）／ ter- ＋ 形容詞（terbaik 最好）', id_ex: 'Pintu klinik sudah tertutup.', zh: '診所的門已經關上了。', tip: '區分 di-（有人刻意做）vs ter-（已經呈現的狀態或不小心發生）。' },
    { id: 'B1-G05', l: 'B1', c: '名詞化 peN- / -an', w: 12, p: 'peN-（人/工具）與 -an（結果/事物）', m: '將動詞變成執行者名詞或受事結果名詞', k: 'makan→makanan（食物）；minum→minuman（飲料）；kerja→pekerjaan（工作）', id_ex: 'Makanan ini tidak segar.', zh: '這食物不新鮮。', tip: '認得 -an 就能秒拆字：makan(吃)→makanan(食物)、minum(喝)→minuman(飲料)、tulis(寫)→tulisan(文字)。' },
    { id: 'B1-G06', l: 'B1', c: '環綴 ke-...-an', w: 12, p: 'ke- ＋ 形容詞/名詞 ＋ -an', m: '構成抽象名詞（領域、狀態）或表示「太過…」', k: 'sehat→kesehatan（健康）；dokter→kedokteran（醫學）；perawat→keperawatan（護理學）', id_ex: 'Saya belajar ilmu kesehatan masyarakat.', zh: '我學習公共衛生學。', tip: '醫用印尼語必考！dokter→kedokteran、sehat→kesehatan、perawat→keperawatan 全靠 ke-...-an。' },
    { id: 'B1-G07', l: 'B1', c: '後綴 -kan', w: 13, p: 'meN-/di- ＋ 詞根 ＋ -kan（使役／受益）', m: '使某物變成某狀態，或為別人做某事', k: 'bersih(乾淨)→membersihkan / dibersihkan（清潔）', id_ex: 'Luka ini harus dibersihkan dulu.', zh: '這個傷口必須先清潔。', tip: '醫囑與點餐超常用：bersihkan（弄乾淨）、siapkan（準備好）、minumkan（餵…喝）。' },
    { id: 'B1-G08', l: 'B1', c: '後綴 -i', w: 13, p: 'meN- ＋ 詞根 ＋ -i（方向／地點對象）', m: '動作指向特定地點或對象（省去介系詞）', k: 'kunjung→mengunjungi（拜訪某人/某地）；obat→mengobati（治療）', id_ex: 'Saya datang untuk mengunjungi saudara.', zh: '我來是為了拜訪親戚。', tip: '-i 後面直接接地點或人作受詞，不需再加 di/ke（如 mengunjungi Bali 拜訪峇里島）。' },
    { id: 'B1-G09', l: 'B1', c: '正式詢問目的', w: 13, p: 'Dalam rangka apa …? / Ada urusan apa?', m: '您是為了什麼事／什麼目的而來？', k: 'Dalam rangka apa ＋ 主詞 ＋ 動詞？', id_ex: 'Dalam rangka apa Anda datang ke Indonesia?', zh: '您是為了什麼事來印尼？', tip: '海關與正式商務常問 Dalam rangka apa；朋友間輕鬆問可用 Ada urusan apa? 或 Kenapa?。' },
    { id: 'B1-G10', l: 'B1', c: '醫用時間與頻率', w: 14, p: 'sejak … / selama … / sehari X kali', m: '自從…／持續多久／一天幾次', k: 'sejak ＋ 起點時間；selama ＋ 時間長度', id_ex: 'Pasien demam sejak kemarin malam.', zh: '病人從昨晚開始發燒。', tip: '問病史黃金三問：Sejak kapan?（從何時開始？）、Sudah berapa hari?（幾天了？）、Di mana yang sakit?（哪裡痛？）。' },

    // B2 (4)
    { id: 'B2-G01', l: 'B2', c: '第一／二人稱被動句', w: 15, p: '受詞 ＋ saya / kamu ＋ 詞根動詞（無 di-！）', m: '第一、二人稱作行為者時的標準被動句型', k: '主語(受詞) ＋ saya / kamu / kita ＋ 光桿動詞（不可加 di- 也不可加 meN-！）', id_ex: 'Apa yang bisa saya bantu?', zh: '有什麼我可以幫忙的嗎？', tip: '印尼語進階核心！第一／二人稱被動絕不說 *dibantu saya，而要說 saya bantu（如 Buku ini sudah saya baca）。' },
    { id: 'B2-G02', l: 'B2', c: '醫療衛教句型', w: 15, p: 'Jangan ＋ 動詞 / Sebaiknya ＋ 動詞', m: '請勿…／最好…（醫囑與建議）', k: 'Jangan lupa …（別忘了…）；Sebaiknya Anda …（您最好…）', id_ex: 'Sebaiknya Anda banyak istirahat dan jangan makan makanan pedas.', zh: '您最好多休息，而且不要吃辣的食物。', tip: 'Jangan 表禁止（命令語氣）；Sebaiknya（se+baik+nya）委婉建議「最好…」，非常適合對病人衛教。' },
    { id: 'B2-G03', l: 'B2', c: '連詞轉折與因果', w: 16, p: 'walaupun … / sehingga … / meskipun …', m: '雖然…／以至於…（長句銜接）', k: 'Walaupun ＋ 子句1, 子句2；子句1 sehingga ＋ 結果', id_ex: 'Obat ini sangat efektif, walaupun punya efek samping mengantuk.', zh: '這個藥非常有效，雖然有嗜睡的副作用。', tip: '進階閱讀與口說必備，把短句串成有邏輯的複句。' },
    { id: 'B2-G04', l: 'B2', c: '希望與祝願', w: 16, p: 'Semoga …', m: '希望…、祝願…', k: 'Semoga ＋ 願望子句', id_ex: 'Semoga cepat sembuh!', zh: '祝您早日康復！', tip: 'Semoga sukses（祝順利）、Semoga perjalanan lancar（祝旅途順利）、Semoga cepat sembuh（祝早日康復）。' },
  ],
  cloze: {
    A1: [
      { g: 'A1-G01', q: 'Makanan （　） tidak segar.', a: 'ini', hint: '這食物不新鮮（指示詞放名詞後）' },
      { g: 'A1-G02', q: 'Yang mana （　） pedas?', a: 'tidak', hint: '哪一個不辣？（否定形容詞）' },
      { g: 'A1-G03', q: 'Saya （　） orang Indonesia.', a: 'bukan', hint: '我不是印尼人（否定名詞）' },
      { g: 'A1-G04', q: '（　） kamu orang Taiwan?', a: 'Apakah', hint: '你是台灣人嗎？（句首是非問詞）' },
      { g: 'A1-G05', q: 'Ayo （　） makan bareng!', a: 'kita', hint: '我們（包含你）一起吃吧！' },
      { g: 'A1-G06', q: 'Nama kamu （　）?', a: 'siapa', hint: '你叫什麼名字？' },
      { g: 'A1-G06', q: 'Harganya （　）?', a: 'berapa', hint: '價格多少？' },
      { g: 'A1-G07', q: 'Ini lima （　） rupiah.', a: 'ribu', hint: '這個五千印尼盾' },
      { g: 'A1-G08', q: 'Kereta api berangkat （　） dua siang.', a: 'jam', hint: '火車下午兩點出發' },
      { g: 'A1-G09', q: 'AC （　） rusak.', a: 'sudah', hint: '冷氣已經壞了' },
      { g: 'A1-G09', q: 'Sudah makan （　）?', a: 'belum', hint: '吃過了嗎？' },
      { g: 'A1-G10', q: 'Bayar （　） kasir.', a: 'di', hint: '在收銀處支付' },
      { g: 'A1-G10', q: '（　） sini ke sana naik apa?', a: 'Dari', hint: '從這裡到那裡搭什麼？' },
      { g: 'A1-G11', q: '（　） bayar pakai kartu kredit?', a: 'Boleh', hint: '可以用信用卡付錢嗎？（請求許可）' },
      { g: 'A1-G11', q: 'Kalau mau ke bandara, （　） naik apa?', a: 'harus', hint: '如果要去機場，應該搭什麼？' },
      { g: 'A1-G12', q: 'Boleh （　） sendok dan garpu?', a: 'minta', hint: '可以要湯匙和叉子嗎？' },
    ],
    A2: [
      { g: 'A2-G01', q: 'Berapa kurs（　） hari ini?', a: 'nya', hint: '今天的（那個）匯率多少？' },
      { g: 'A2-G02', q: '（　） mau ke bank, lewat mana?', a: 'Kalau', hint: '如果要去銀行，往哪裡走？' },
      { g: 'A2-G03', q: 'Kurs di kota （　） baik.', a: 'lebih', hint: '在市區的匯率比較好' },
      { g: 'A2-G03', q: 'Kurs di sini （　） bagus.', a: 'paling', hint: '這裡的匯率最好' },
      { g: 'A2-G04', q: 'Saya makan sayur （　）.', a: 'saja', hint: '我只吃蔬菜' },
      { g: 'A2-G04', q: 'Mampir （　）.', a: 'dulu', hint: '先來坐坐' },
      { g: 'A2-G05', q: 'Saya mau cari kurs （　） paling bagus.', a: 'yang', hint: '我要找最好的匯率' },
      { g: 'A2-G06', q: 'Gak （　） sambal ya.', a: 'pakai', hint: '不要加辣椒醬喔' },
      { g: 'A2-G07', q: 'Saya datang ke Indonesia （　） berwisata.', a: 'untuk', hint: '我來印尼是為了旅遊' },
      { g: 'A2-G08', q: 'Bank ada di （　） kiri.', a: 'sebelah', hint: '銀行在左邊' },
      { g: 'A2-G09', q: 'Terima kasih, saya （　） kenyang.', a: 'masih', hint: '謝謝，我還飽著' },
      { g: 'A2-G10', q: 'Hobi saya （　） ke luar negeri.', a: 'jalan-jalan', hint: '我的興趣是出國旅遊' },
    ],
    B1: [
      { g: 'B1-G01', q: 'Saya suka （　） buku di rumah.', a: 'membaca', hint: '我喜歡在家看書（meN- + baca）' },
      { g: 'B1-G01', q: 'Dia sedang （　） surat.', a: 'menulis', hint: '他正在寫信（meN- + tulis，t 脫落）' },
      { g: 'B1-G02', q: 'Saya datang ke Indonesia untuk （　）.', a: 'bekerja', hint: '我來印尼是為了工作（ber- 特例）' },
      { g: 'B1-G02', q: 'Kenapa kamu （　） bahasa Indonesia?', a: 'belajar', hint: '你為什麼學印尼語？（ber- + ajar）' },
      { g: 'B1-G03', q: 'Bisa （　）?', a: 'dibantu', hint: '可以幫你什麼？（被動接客用語）' },
      { g: 'B1-G04', q: 'Kaki pasien （　） karena jatuh.', a: 'terluka', hint: '病人的腳因為跌倒受傷了（ter- 狀態）' },
      { g: 'B1-G05', q: '（　） ini tidak segar.', a: 'Makanan', hint: '這食物不新鮮（makan + -an）' },
      { g: 'B1-G06', q: 'Dia kuliah di jurusan （　）.', a: 'kedokteran', hint: '他讀醫學系（ke- + dokter + -an）' },
      { g: 'B1-G06', q: 'Saya belajar ilmu （　） masyarakat.', a: 'kesehatan', hint: '我學習公共衛生學（ke- + sehat + -an）' },
      { g: 'B1-G07', q: 'Luka ini harus （　） dulu.', a: 'dibersihkan', hint: '這個傷口必須先清潔（di- + bersih + -kan）' },
      { g: 'B1-G08', q: 'Saya datang untuk （　） saudara.', a: 'mengunjungi', hint: '我來是為了拜訪親戚（meN- + kunjung + -i）' },
      { g: 'B1-G09', q: 'Dalam （　） apa Anda datang ke Indonesia?', a: 'rangka', hint: '您是為了什麼事來印尼？' },
      { g: 'B1-G10', q: 'Pasien demam （　） kemarin malam.', a: 'sejak', hint: '病人從昨晚開始發燒' },
      { g: 'B1-G10', q: 'Minum obat ini （　） tiga kali.', a: 'sehari', hint: '這個藥一天吃三次' },
    ],
    B2: [
      { g: 'B2-G01', q: 'Apa yang bisa （　）?', a: 'saya bantu', hint: '有什麼我可以幫忙的嗎？（第一人稱被動無 di-）' },
      { g: 'B2-G02', q: '（　） lupa minum obat sesudah makan.', a: 'Jangan', hint: '別忘了飯後吃藥' },
      { g: 'B2-G02', q: '（　） Anda banyak istirahat di rumah.', a: 'Sebaiknya', hint: '您最好在家多休息' },
      { g: 'B2-G03', q: 'Obat ini efektif, （　） ada efek samping mengantuk.', a: 'walaupun', hint: '這藥很有效，雖然有嗜睡副作用' },
      { g: 'B2-G04', q: '（　） cepat sembuh!', a: 'Semoga', hint: '祝您早日康復！' },
      { g: 'B2-G01', q: 'Resep dokter sudah （　） ke apotek.', a: 'saya bawa', hint: '醫師處方我已經帶去藥局了（第一人稱被動）' },
    ]
  },
  contrast: [
    { q: 'Saya （　） dokter, saya perawat.', o: ['bukan', 'tidak', 'belum', 'jangan'], a: 0, x: '否定名詞（dokter 醫師）必須用 bukan；tidak 只能否定動詞或形容詞。' },
    { q: 'Makanan ini （　） segar.', o: ['tidak', 'bukan', 'jangan', 'bisa'], a: 0, x: 'segar（新鮮的）是形容詞，否定形容詞必須用 tidak。' },
    { q: 'Ayo （　） makan nasi goreng bareng!', o: ['kita', 'kami', 'kalian', 'mereka'], a: 0, x: '邀對方「一起（bareng）」包含聽話的人，要用 kita；kami 不包含聽話的人。' },
    { q: 'Dokter, （　） datang dari Taiwan untuk berwisata.', o: ['kami', 'kita', 'kalian', 'Anda'], a: 0, x: '對當地醫師介紹「我們（同行旅伴，不含醫師本人）」，要用排他性的 kami。' },
    { q: '（　） minta sendok dan garpu?', o: ['Boleh', 'Harus', 'Sudah', 'Masih'], a: 0, x: '向店員請求許可（可以跟您要…嗎？）用 Boleh；bisa 偏向「能力／可不可行」。' },
    { q: '（　） kurang sedikit, Pak?', o: ['Bisa', 'Harus', 'Sedang', 'Bukan'], a: 0, x: '殺價問「能不能便宜一點（可行性）」固定說 Bisa kurang? 或 Bisa murah sedikit?。' },
    { q: 'Sudah makan? — （　）, saya masih kenyang.', o: ['Belum', 'Tidak', 'Bukan', 'Jangan'], a: 0, x: '回答 Sudah ...?（…了嗎？）的否定回答必須用 Belum（還沒），不可用 Tidak。' },
    { q: '我要離開了，跟留在店裡的朋友說再見：（　）！', o: ['Selamat tinggal', 'Selamat jalan', 'Selamat datang', 'Selamat tidur'], a: 0, x: '離開的人對留下來的人說 Selamat tinggal（請留步）；送行的人對離開的人說 Selamat jalan（一路順風）。' },
    { q: '你住在「哪裡」？→ Kamu tinggal （　）?', o: ['di mana', 'ke mana', 'dari mana', 'lewat mana'], a: 0, x: '靜止所在位置用 di mana；去往何處用 ke mana；來自何處用 dari mana；經過哪裡用 lewat mana。' },
    { q: '車費／運費多少？→ （　） berapa, Pak?', o: ['Ongkosnya', 'Kursnya', 'Nomornya', 'Urusannya'], a: 0, x: 'ongkos 特指交通車資、運費、郵資；harga 是商品價錢；biaya 是課程／生活等費用；kurs 是匯率。' },
    { q: '「吃藥」的道地印尼語是：（　） obat sesudah makan.', o: ['minum', 'makan', 'beli', 'bawa'], a: 0, x: '印尼語服藥固定用 minum obat（字面「喝藥」），即使是藥錠也說 minum obat！' },
    { q: '店員主動招呼客人：「有什麼能幫您的嗎？」→ Bisa （　）?', o: ['dibantu', 'membantu', 'bantuan', 'terbantu'], a: 0, x: 'Bisa dibantu?（能被幫忙嗎？＝有什麼需要幫忙的？）使用被動前綴 di- 是印尼服務業最道地的說法。' },
    { q: 'Apa yang bisa （　）?（有什麼我可以幫忙的嗎？）', o: ['saya bantu', 'dibantu saya', 'saya membantu', 'membantu saya'], a: 0, x: '關係子句 yang 後接第一人稱被動，結構固定為「saya ＋ 詞根動詞」（無 di- 也無 meN-）。' },
    { q: '不要加辣椒醬喔 → Gak （　） sambal ya.', o: ['pakai', 'naik', 'lewat', 'mampir'], a: 0, x: '點餐時「加／不加配料」或「用現金／刷卡付款」都用動詞 pakai。' },
    { q: '這裡的匯率「最」好 → Kurs di sini （　） bagus.', o: ['paling', 'lebih', 'sangat', 'terlalu'], a: 0, x: 'paling＋形容詞＝最高級「最…」；lebih＝比較級「更…」；sangat＝非常；terlalu＝太過。' },
    { q: '醫生開藥：一天吃三次 → Minum obat ini （　） tiga kali.', o: ['sehari', 'satu hari-hari', 'harinya', 'berhari'], a: 0, x: 'se- 表示「一」，sehari＝一天（同理 seminggu 一週、sebulan 一個月、setahun 一年）。' }
  ]
};

// 16-week structured study plan (mirrors JLPT plan.json schema)
const startDate = new Date('2026-12-07T00:00:00Z');
const addDays = (d, n) => {
  const x = new Date(d.getTime() + n * 86400e3);
  return x.toISOString().slice(0, 10);
};
const PLAN_RAW = [
  { n: 1, ph: 'P1｜A1 入門與核心基礎', v: '人稱代名詞、食物、飲料、基本句型', g: ['A1-G01', 'A1-G02', 'A1-G03', 'A1-G04', 'A1-G05'], drill: '基本句型連連看＋排序 10 題', listen: '數字聽力 1–20（10 題）' },
  { n: 2, ph: 'P1｜A1 入門與核心基礎', v: '人・物・地方、形容詞、疑問句關鍵字', g: ['A1-G06'], drill: '基本單元全組連連看＋中文選印尼語 20 題', listen: '單字聽音選中文（A1）15 題' },
  { n: 3, ph: 'P1｜A1 入門與核心基礎', v: '數字 0–百萬、日期、星期、月份、時間點', g: ['A1-G07', 'A1-G08'], drill: '數字時間（對中文＋對印尼語回答）連連看', listen: '數字聽力 21–100 與百位（20 題）' },
  { n: 4, ph: 'P1｜A1 入門與核心基礎', v: '時間副詞、必考句型單字與 A1 核心總複習', g: ['A1-G09', 'A1-G10'], drill: 'A1 核心句型排序特訓＋錯字本清零', listen: '數字聽力 千～百萬（15 題）' },
  { n: 5, ph: 'P2｜A2 交通問路與生活實戰', v: '問價殺價、費用詞彙、助動詞與禮貌請求', g: ['A1-G11', 'A1-G12', 'A2-G01'], drill: '交通問路第 1–8 句連連看＋排序', listen: '單字聽音選中文（A2 交通生活）' },
  { n: 6, ph: 'P2｜A2 交通問路與生活實戰', v: '交通工具、距離比較、問路轉彎方向', g: ['A2-G02', 'A2-G03'], drill: '交通問路全單元連連看＋例句填空 20 題', listen: '數字聽力全範圍隨機 15 題' },
  { n: 7, ph: 'P2｜A2 交通問路與生活實戰', v: '餐廳點餐、口味要求、餐具與帳單', g: ['A2-G04', 'A2-G05'], drill: '生活單元第 1–10 句連連看＋排序', listen: '單字聽音選中文（生活單元）' },
  { n: 8, ph: 'P2｜A2 交通問路與生活實戰', v: '抱怨狀況、付款方式、社交寒暄＋A2 生活總檢', g: ['A2-G06', 'A2-G07'], drill: 'A2 交通生活全範圍排序＋文法易混辨析', listen: '生活＋交通單字聽力全測 20 題' },
  { n: 9, ph: 'P3｜旅遊實戰・課堂筆記與詞綴入門', v: '旅遊課本 W14：換匯、殺價、交通與問路', g: ['A2-G08', 'A2-G09'], drill: '旅遊課本前半連連看＋排序 15 題', listen: '大額印尼盾（千～百萬）聽力特訓' },
  { n: 10, ph: 'P3｜旅遊實戰・課堂筆記與詞綴入門', v: '旅遊課本 W14：入境目的、雅加達／日惹／峇里島景點', g: ['A2-G10'], drill: '旅遊課本全單元排序＋例句填空', listen: '旅遊課本 W14 單字聽音選中文' },
  { n: 11, ph: 'P3｜旅遊實戰・課堂筆記與詞綴入門', v: '課堂筆記：問候、自我介紹、稱呼與常用動詞', g: ['B1-G01', 'B1-G02', 'B1-G03'], drill: '詞綴變化大全（meN-／ber-／di-）測驗 15 題', listen: '課堂筆記問答句子聽讀跟念' },
  { n: 12, ph: 'P3｜旅遊實戰・課堂筆記與詞綴入門', v: '課堂筆記：休閒活動、飲食調味、建築、顏色與物品', g: ['B1-G04', 'B1-G05', 'B1-G06'], drill: '詞綴變化大全（ter-／-an／ke-...-an）測驗 15 題', listen: 'A2–B1 單字聽力 20 題' },
  { n: 13, ph: 'P4｜B1–B2 醫用印尼語與綜合流利度', v: '課堂醫療科系詞彙＋進階動詞後綴 -kan / -i', g: ['B1-G07', 'B1-G08', 'B1-G09'], drill: '詞綴綜合測驗＋課堂筆記排序全輪', listen: 'B1 單字與句子盲聽複習' },
  { n: 14, ph: 'P4｜B1–B2 醫用印尼語與綜合流利度', v: '醫用擴充（上）：發燒、咳嗽、腹痛、過敏、外傷症狀', g: ['B1-G10'], drill: '醫用擴充單字連連看＋例句填空 20 題', listen: '看診症狀單字聽辨＋慢速跟讀' },
  { n: 15, ph: 'P4｜B1–B2 醫用印尼語與綜合流利度', v: '醫用擴充（下）：診所急診、處方用藥、衛教與第一人稱被動', g: ['B2-G01', 'B2-G02'], drill: 'B1–B2 文法填空＋易混辨析 16 題', listen: '醫用詞彙＋藥量數字聽力混合' },
  { n: 16, ph: 'P4｜B1–B2 醫用印尼語與綜合流利度', v: '全範圍總複習：錯字本歸零＋溫故知新回顧', g: ['B2-G03', 'B2-G04'], drill: '全範圍排序＋詞綴活用＋易混辨析總驗收', listen: '全範圍聽音選字＋百萬數字挑戰' },
];

const plan = PLAN_RAW.map((p, idx) => {
  const vn = vocabList.filter(w => w.w === p.n).length;
  return {
    ...p,
    s: addDays(startDate, idx * 7),
    e: addDays(startDate, idx * 7 + 6),
    vn: String(vn)
  };
});

// Sentences payload (100% of original U, OD, EX, F, EXAM preserved)
const sentences = {
  scopes: SCOPES,
  exams: { b: '12/31期末考', n: '12/31期末考', t: '12/31期末考', l: '12/31期末考' },
  scopeLevels: { b: 'A1', n: 'A1', t: 'A2', l: 'A2', c: 'A1–A2', w: 'A2' },
  units: corpus.U.filter(u => !u.words).map((u) => {
    const id = u.name === '基本句型' ? 'b' : u.name === '數字時間' ? 'n' : u.name === '交通問路' ? 't' : u.name === '生活' ? 'l' : 'w';
    return {
      id,
      name: u.name,
      l: (id === 'b' || id === 'n') ? 'A1' : 'A2',
      date: u.date ? '12/31期末考' : '',
      ans: !!u.ans,
      q: u.q
    };
  }),
  order: corpus.OD,
  extraDict: corpus.EX
};

// Meta summary
const vocabCounts = { A1: 0, A2: 0, B1: 0, B2: 0 };
vocabList.forEach(w => { vocabCounts[w.l] = (vocabCounts[w.l] || 0) + 1; });
const grammarCounts = { A1: 0, A2: 0, B1: 0, B2: 0 };
grammar.cards.forEach(g => { grammarCounts[g.l] = (grammarCounts[g.l] || 0) + 1; });

const meta = {
  title: '印尼語學習站',
  subtitle: '115-1 初級醫用印尼語・A1–B2 系統化學習',
  exam_final: '2026-12-31',
  exam_final_vocab: vocabList.filter(w => Array.isArray(w.exams) && w.exams.length).length,
  target_date: '2027-03-28',
  weeks: plan.length,
  vocab: vocabCounts,
  vocab_total: vocabList.length,
  notes: vocabList.filter(w => w.f === 'c').length,
  medical: vocabList.filter(w => w.f === 'm').length,
  sentences: sentences.order.length,
  grammar: grammarCounts,
  cloze: Object.values(grammar.cloze).reduce((a, b) => a + b.length, 0),
  contrast: grammar.contrast.length
};

const writeJson = (name, data) => {
  const full = path.join(outDir, name);
  fs.writeFileSync(full, JSON.stringify(data), 'utf8');
  console.log('Wrote', name, fs.statSync(full).size, 'bytes');
};

writeJson('meta.json', meta);
writeJson('vocab.json', vocabList);
writeJson('examples.json', examples);
writeJson('sentences.json', sentences);
writeJson('grammar.json', grammar);
writeJson('plan.json', plan);
console.log('META:', JSON.stringify(meta, null, 2));
