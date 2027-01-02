import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkTyped, phrases, vocab } from './logic.js';

const DATA = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));

test('checkTyped', () => {
  for (const [typed, word, want] of [
    ['trời', 'trời', 'right'],
    [' CHÚA ', 'Chúa', 'right'],
    ['đấng', 'Đấng', 'right'],
    ['hoà', 'hòa', 'right'],
    ['trời'.normalize('NFD'), 'trời', 'right'],
    ['troi', 'trời', 'marks'],
    ['trơi', 'trời', 'marks'],
    ['dang', 'Đấng', 'marks'],
    ['đất', 'trời', 'wrong'],
    ['', 'trời', 'wrong'],
  ]) assert.equal(checkTyped(typed, word), want, `${typed} / ${word}`);
});

test('phrases keep every word and rest longer after a full stop', () => {
  const { lines } = DATA.prayers.find((p) => p.title === 'Kinh Lạy Cha');
  const got = phrases(lines);
  assert.equal(got.map((p) => p.text).join(' '), lines.join(' '));
  assert.equal(got.length, 8);
  assert.equal(got[0].text, 'Lạy Cha chúng con ở trên trời,');
  assert.ok(got[3].rest > got[0].rest);
  assert.deepEqual(phrases(['không dấu câu']).map((p) => p.text), ['không dấu câu']);
});

test('two different words of the prayers never count as the same', () => {
  const words = [...new Set(DATA.prayers.flatMap((p) => vocab(p.lines)).map((w) => w.toLowerCase()))];
  const same = words.flatMap((a, i) => words.slice(i + 1).filter((b) => checkTyped(a, b) === 'right').map((b) => `${a}=${b}`));
  assert.deepEqual(same, []);
});
