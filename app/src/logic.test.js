import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkTyped, vocab } from './logic.js';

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

test('two different words of the prayers never count as the same', () => {
  const words = [...new Set(DATA.prayers.flatMap((p) => vocab(p.lines)).map((w) => w.toLowerCase()))];
  const same = words.flatMap((a, i) => words.slice(i + 1).filter((b) => checkTyped(a, b) === 'right').map((b) => `${a}=${b}`));
  assert.deepEqual(same, []);
});
