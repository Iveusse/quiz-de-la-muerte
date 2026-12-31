import test from 'node:test';
import assert from 'node:assert/strict';
import { score, ranking, pickQuestions, plannedKind, tooClose, bluffOptions, bluffScores, whoScores, readerScore, duelScores, teamTotals, rushScore } from '../js/rules.js';
import { QUESTIONS } from '../js/questions.js';
import { BLUFFS, WHO } from '../js/extras.js';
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
  for (const [t, d, q, a, n] of QUESTIONS) { assert.ok(t && [1, 2, 3].includes(d) && (q.endsWith('?') || q.startsWith('Complète')) && n.length > 55 && n.length < 200, q); assert.equal(new Set(a).size, 4, q); }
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
test('manches surprises', () => {
  assert.deepEqual([...Array(10).keys()].map((n) => plannedKind(n, true, 4)), ['quiz', 'quiz', 'reader', 'quiz', 'who', 'quiz', 'duel', 'reader', 'quiz', 'bluff']);
  assert.deepEqual([...Array(10).keys()].map((n) => plannedKind(n, true, 4, false)), ['quiz', 'quiz', 'quiz', 'quiz', 'who', 'quiz', 'duel', 'quiz', 'quiz', 'bluff']);
  assert.equal(plannedKind(4, true, 2), 'quiz'); assert.equal(plannedKind(4, false, 9), 'quiz');
});
test('bluff', () => {
  assert.ok(tooClose('émeus', 'Des émeus')); assert.ok(!tooClose('Des lapins', 'Des émeus')); assert.ok(tooClose('  ', 'x'));
  const o = bluffOptions({ a: 'Des chats', b: 'des  chats', c: 'Un roi' }, ['Des émeus', 'Des lapins', 'Des kangourous'], (x) => x);
  assert.equal(o.length, 4); assert.deepEqual(o[1].by, ['a', 'b']);
  assert.deepEqual(bluffScores(o, { a: 0, b: 2, c: 1 }), { a: 1000, c: 250, b: 250 });
  for (const [q, a, n] of BLUFFS) { assert.ok((q.endsWith('?') || q.startsWith('Complète')) && n.length > 40, q); assert.ok(!tooClose(a[1], a[0]) && !tooClose(a[2], a[0]), q); }
  assert.ok(WHO.every((w) => w.startsWith('Qui de nous') && w.endsWith('?')));
});
test('qui de nous', () => {
  assert.deepEqual(whoScores({ a: 1, b: 1, c: 0 }), { gain: { a: 500, b: 500 }, top: [1] });
  assert.deepEqual(whoScores({ a: 1, b: 2, c: 0 }), { gain: {}, top: [] });
});
test('lecteur', () => { assert.equal(readerScore([900, 0, 800, 0]), 850); assert.equal(readerScore([0, 0]), 0); assert.equal(readerScore([]), 0); });
test('duel', () => {
  assert.deepEqual(duelScores({ a: 'b', b: 'a' }, { a: 900, b: 700 }, { a: 0, b: 0 }), { a: { won: 700, lost: 0 }, b: { won: 0, lost: 700 } });
  assert.deepEqual(duelScores({ a: 'c', b: 'c', c: 'a' }, { a: 900, b: 800, c: 0 }, { c: 1000 }), { a: { won: 150, lost: 0 }, b: { won: 150, lost: 0 }, c: { won: 0, lost: 300 } });
  assert.deepEqual(duelScores({ a: 'b', b: 'a' }, { a: 0, b: 0 }, { a: 500, b: 500 }), {});
});
test('équipes', () => {
  const t = teamTotals([{ team: 0, score: 100 }, { team: 0, score: 200 }, { team: 0, score: 300 }, { team: 1, score: 300 }, { team: 1, score: 200 }], 2);
  assert.deepEqual(t.map((x) => [x.i, x.score, x.rank]), [[1, 750, 1], [0, 600, 2]]);
});
test('rafale', () => { assert.equal(rushScore(true, 0), 250); assert.equal(rushScore(true, 8000), 100); assert.equal(rushScore(false, 0), 0); });
test('coup bas : la partie attend, sauf si on l\'a déjà laissé passer', async () => {
  const { hitWait, HIT_NEW_MS, HIT_KEPT_MS } = await import('../js/rules.js');
  assert.equal(hitWait({ tok: 0 }, false), 0); assert.equal(hitWait({ tok: 1 }, true), HIT_NEW_MS); assert.equal(hitWait({ tok: 1, lazy: true }, true), HIT_NEW_MS);
  assert.equal(hitWait({ tok: 1 }, false), HIT_KEPT_MS); assert.equal(hitWait({ tok: 1, lazy: true }, false), 0);
});
test('brume : elle dure plus longtemps que la lecture de la question', async () => {
  const { fogMs, FOG_MS } = await import('../js/rules.js');
  for (const n of [20, 60, 110]) assert.ok(fogMs(n, 20000) - n * 40 >= 4500, String(n));
  assert.equal(fogMs(0, 20000), FOG_MS); assert.equal(fogMs(60, 10000), 6000); assert.equal(fogMs(60, 0), 9000);
});
