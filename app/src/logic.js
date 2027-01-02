const WORD = /[\p{L}\p{M}]+/gu;
export const LEVELS = { 'Dễ': 0.15, 'Vừa': 0.3, 'Khó': 0.5 };

export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// "Cả A, B và C" stays last; "Cả A và B" names positions, so that question keeps its order.
export function options(q) {
  const all = q.options.map((text, i) => ({ text, correct: i === q.answer }));
  if (q.options.some((t) => /^cả a và b/i.test(t))) return all;
  const last = (o) => /^(cả a, b và c|tất cả đều đúng)/i.test(o.text);
  return [...shuffle(all.filter((o) => !last(o))), ...all.filter(last)];
}

// weak = {question number: clean rounds still needed}. A miss costs 2; a first-try success pays back 1.
export function remember(weak, n, ok) {
  const next = { ...weak };
  if (!ok) next[n] = 2;
  else if (next[n] > 1) next[n] -= 1;
  else delete next[n];
  return next;
}

// shuffled, with the questions often missed asked first
export const roundOrder = (questions, weak) => shuffle(questions).sort((a, b) => (weak[b.n] || 0) - (weak[a.n] || 0));

// lines -> [{sub, parts: [string | {word, blank, at}]}], `at` numbers the blanks in reading order
export function makeCloze(lines, ratio) {
  const words = [];
  const out = lines.map((line) => {
    const sub = line === line.toUpperCase();
    const skip = sub ? line.length : (/^Thứ [^:]*:/.exec(line) || [''])[0].length;
    const parts = [];
    let last = 0;
    for (const m of line.matchAll(WORD)) {
      if (m.index < skip) continue;
      parts.push(line.slice(last, m.index));
      const w = { word: m[0], blank: false };
      parts.push(w);
      words.push(w);
      last = m.index + m[0].length;
    }
    parts.push(line.slice(last));
    return { sub, parts };
  });
  shuffle(words).slice(0, Math.max(1, Math.round(words.length * ratio))).forEach((w) => (w.blank = true));
  words.filter((w) => w.blank).forEach((w, i) => (w.at = i));
  return out;
}

export const vocab = (lines) => lines.filter((l) => l !== l.toUpperCase()).join(' ').match(WORD) || [];

// The tone mark moves to the end, so "hoà" and "hòa" are the same word.
const plain = (s) => s.trim().toLowerCase().normalize('NFD').replace(/^(.*?)([\u0300\u0301\u0303\u0309\u0323])(.*)$/, '$1$3$2');
const bare = (s) => plain(s).replace(/\p{M}/gu, '').replace(/đ/g, 'd');

// 'marks' = right letters, wrong or missing diacritics
export function checkTyped(typed, word) {
  if (plain(typed) === plain(word)) return 'right';
  return bare(typed) === bare(word) ? 'marks' : 'wrong';
}

// read aloud one phrase at a time; `rest` is the silence after it, in ms
export const phrases = (lines) => lines.flatMap((line) => line.match(/[^,;:.]+[,;:.]*/g) || [])
  .map((s) => s.trim()).filter(Boolean)
  .map((text) => ({ text, rest: /[,;:]$/.test(text) ? 450 : 1000 }));

// 4 choices: the answer and 3 other words, same prayer first, cased like the answer.
export function choices(word, near, far) {
  const up = word[0] !== word[0].toLowerCase();
  const seen = new Set([word.toLowerCase()]);
  const out = [word];
  for (const w of [...shuffle(near), ...shuffle(far)]) {
    if (out.length === 4) break;
    const k = w.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(up ? k[0].toUpperCase() + k.slice(1) : k);
  }
  return shuffle(out);
}
