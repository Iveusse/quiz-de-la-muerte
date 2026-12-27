import test from 'node:test';
import assert from 'node:assert/strict';
import { YOUNG_QUESTIONS, YOUNG_BLUFFS, YOUNG_WHO, wanted } from '../js/jeunes.js';
import { QUESTIONS } from '../js/questions.js';
import { THEMES, YOUNG_THEMES } from '../js/bac/themes.js';
import { pickQuestions } from '../js/rules.js';
import { pickLetter, YOUNG_ALPHABET } from '../js/bac/rules.js';
import { shuffle } from '../js/common.js';

test('questions reprises du quiz normal : toutes retrouvées', () => { const t = new Set(QUESTIONS.map((q) => q[2])); assert.deepEqual(wanted.filter((x) => !t.has(x)), []); });
test('base jeunes', () => {
  assert.equal(new Set(YOUNG_QUESTIONS.map((q) => q[2])).size, YOUNG_QUESTIONS.length);
  for (const [t, d, q, a, n] of YOUNG_QUESTIONS) { assert.ok(t && [1, 2, 3].includes(d) && (q.endsWith('?') || q.startsWith('Complète')) && n.length > 55 && n.length < 200, q); assert.equal(a.length, 4, q); assert.equal(new Set(a).size, 4, q); }
  assert.ok(YOUNG_BLUFFS.length >= 20 && YOUNG_WHO.length >= 40); assert.ok(YOUNG_WHO.every((w) => w.startsWith('Qui de nous') && w.endsWith('?')));
  assert.equal(new Set(YOUNG_WHO).size, YOUNG_WHO.length);
});
test('jeunes : 10 parties de 20 questions sans redite', () => {
  const seen = [];
  for (let g = 0; g < 10; g++) for (const q of pickQuestions(YOUNG_QUESTIONS, 20, seen, shuffle)) { assert.ok(!seen.includes(q[2])); seen.push(q[2]); }
});
test('assez de questions courtes pour les duels', () => assert.ok(YOUNG_QUESTIONS.filter((x) => x[1] < 3 && x[2].length <= 72).length > 150));
test('petit bac jeunes', () => {
  assert.equal(new Set(YOUNG_THEMES).size, YOUNG_THEMES.length); assert.ok(YOUNG_THEMES.every((t) => t.length <= 30)); assert.ok(YOUNG_THEMES.some((t) => !THEMES.includes(t)));
  const used = []; for (let i = 0; i < 19; i++) used.push(pickLetter(used, shuffle, true));
  assert.equal(new Set(used).size, 19); assert.ok(!used.some((l) => 'KQUWXYZ'.includes(l))); assert.ok(YOUNG_ALPHABET.includes(pickLetter(used, shuffle, true)));
});
