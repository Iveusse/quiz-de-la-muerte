import test from 'node:test';
import assert from 'node:assert/strict';
import { toursFor, pickImpostor, clueProblem, isCaught, isGuess, roundScores, CLUE_LEN } from '../js/imposteur/rules.js';
import { WORDS, YOUNG_WORDS } from '../js/imposteur/mots.js';
import { same } from '../js/bac/rules.js';

test('tours : deux, puis un seul à partir de 9 joueurs', () => assert.deepEqual([3, 8, 9, 16].map(toursFor), [2, 2, 1, 1]));
test("imposteur : au hasard, deux fois moins de chances s'il l'a déjà été, jamais exclu", () => {
  const n = { a: 0, b: 0, c: 0 }; for (let i = 0; i < 500; i++) n[pickImpostor(['a', 'b', 'c'], { a: 3 }, () => (i + .5) / 500)]++;
  assert.deepEqual(n, { a: 100, b: 200, c: 200 });
  assert.equal(pickImpostor(['a', 'b'], {}, () => 1), 'b');
});
test('indices tapés', () => {
  assert.equal(clueProblem('sable', 'plage', []), '');
  assert.equal(clueProblem('le sable', 'plage', []), '');
  assert.equal(clueProblem("l'arc-en-ciel", 'pluie', []), '');
  assert.equal(clueProblem('  ', 'plage', []), 'empty'); assert.equal(clueProblem('!!', 'plage', []), 'empty');
  assert.equal(clueProblem('sable chaud', 'plage', []), 'many');
  assert.equal(clueProblem('Les Plages', 'plage', []), 'word');
  assert.equal(clueProblem('Parasols', 'plage', ['', 'parasol']), 'twice');
});
test("le mot secret tapé par l'imposteur passe, pour ne rien lui apprendre", () => assert.equal(clueProblem('plage', null, []), ''));
test('démasqué : plus de voix que chacun des autres', () => {
  assert.equal(isCaught({ a: 'i', b: 'i', i: 'a' }, 'i'), true);
  assert.equal(isCaught({ a: 'i', b: 'a', i: 'b' }, 'i'), false);
  assert.equal(isCaught({ a: 'i', b: 'i', c: 'a', i: 'a' }, 'i'), false);
  assert.equal(isCaught({}, 'i'), false); assert.equal(isCaught({ a: 'b' }, 'i'), false); assert.equal(isCaught({ a: 'i' }, 'i'), true);
});
test('dernière chance : une faute de frappe passe dans un mot de 5 lettres ou plus', () => {
  for (const w of ['plage', 'La Plage', 'plages', 'plqge', 'plge', 'pllage', 'plag']) assert.ok(isGuess(w, 'plage'), w);
  for (const w of ['', 'page de', 'piscine', 'pqqge', 'mer']) assert.ok(!isGuess(w, 'plage'), w);
  assert.ok(!isGuess('coq', 'roi')); assert.ok(!isGuess('rai', 'roi')); assert.ok(isGuess('père noel', 'Père Noël'));
});
test('points : le tableau des règles', () => {
  const ids = ['i', 'a', 'b', 'n'], v = { a: 'i', b: 'a', i: 'a' };
  assert.deepEqual(roundScores(ids, 'i', v, false, false), { i: 3000, a: 1000, b: 0, n: 0 });
  assert.deepEqual(roundScores(ids, 'i', v, true, false), { i: 0, a: 2000, b: 1000, n: 1000 });
  assert.deepEqual(roundScores(ids, 'i', v, true, true), { i: 2000, a: 1000, b: 0, n: 0 });
});
for (const [name, l, min] of [['adultes', WORDS, 200], ['8-20 ans', YOUNG_WORDS, 120]]) test('mots ' + name, () => {
  assert.ok(l.length >= min, String(l.length));
  const k = l.map((x) => same(x.w)); assert.deepEqual(k.filter((x, i) => k.indexOf(x) !== i), []);
  for (const { w, cat } of l) { assert.ok(w === w.trim() && w.length > 1 && w.length <= 32, w); assert.ok(cat.length <= 20, cat); }
});
test('mots 8-20 ans : ni alcool ni sujets d\'adultes', () => { for (const { w } of YOUNG_WORDS) assert.doesNotMatch(w, /bière|champagne|tequila|pastis|mojito|casino|préservatif|string|sex|strip|divorce/i); });
test('longueur des indices', () => assert.equal(CLUE_LEN, 20));
