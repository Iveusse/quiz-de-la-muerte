import test from 'node:test';
import assert from 'node:assert/strict';
import { score, ranking, pickQuestions } from '../js/rules.js';
import { QUESTIONS } from '../js/questions.js';
import { shuffle } from '../js/common.js';

test('points', () => {
  assert.equal(score(true, 0, 20000), 1000);
  assert.equal(score(true, 4000, 20000), 900);
  assert.equal(score(true, 20000, 20000), 500);
  assert.equal(score(true, 99999, 20000), 500);
  assert.equal(score(false, 0, 20000), 0);
});
test('ex aequo', () => assert.deepEqual(ranking([{ score: 5, joined: 1 }, { score: 9, joined: 2 }, { score: 5, joined: 3 }]).map((p) => p.rank), [1, 2, 2]));
test('base de questions', () => {
  assert.equal(new Set(QUESTIONS.map((q) => q[2])).size, QUESTIONS.length);
  for (const [t, d, q, a, n] of QUESTIONS) { assert.ok(t && [1, 2, 3].includes(d) && q.endsWith('?') && n.length > 60 && n.length < 200, q); assert.equal(new Set(a).size, 4, q); }
});
test('tirage : facile vers difficile, varié, pas de redite', () => {
  const seen = [];
  for (let g = 0; g < 10; g++) {
    const l = pickQuestions(QUESTIONS, 20, seen, shuffle);
    assert.equal(l.length, 20);
    assert.deepEqual(l.map((q) => q[1]), l.map((q) => q[1]).sort());
    assert.ok(new Set(l.map((q) => q[0])).size >= 9);
    for (const q of l) { assert.ok(!seen.includes(q[2])); seen.push(q[2]); }
  }
});
