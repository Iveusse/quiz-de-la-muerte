import test from 'node:test';
import assert from 'node:assert/strict';
import { score, ranking, same, goodLetter, verdicts, settleSteals, refused, needed, needRule, pickThemes, pickLetter, ALPHABET } from '../js/bac/rules.js';
import { found } from '../js/bac/lookup.js';
import { THEMES, YOUNG_THEMES, PEOPLE } from '../js/bac/themes.js';
import { shuffle } from '../js/common.js';

test('points', () => {
  assert.equal(score(true, 0, 60000), 1000);
  assert.equal(score(true, 30000, 60000), 750);
  assert.equal(score(true, 99999, 60000), 500);
  assert.equal(score(false, 0, 60000), 0);
});
test('ex aequo', () => assert.deepEqual(ranking([{ score: 5, joined: 1 }, { score: 9, joined: 2 }, { score: 5, joined: 3 }]).map((p) => p.rank), [1, 2, 2]));
test('même réponse', () => {
  for (const [a, b] of [['Éléphant', 'elephant'], ['Le Havre', 'havre'], ['Chiens', 'un chien'], ['Porte-clés', 'porte clé'], ['L’avion', "l'avion"], ['Œuf', 'oeufs']]) assert.equal(same(a), same(b), a);
  assert.notEqual(same('Martine'), same('Marine')); assert.notEqual(same('Bus'), same('Bu'));
});
test('première lettre', () => {
  assert.ok(goodLetter('Éléphant', 'E')); assert.ok(goodLetter('Le Havre', 'H')); assert.ok(goodLetter('Le Havre', 'L')); assert.ok(goodLetter("L'Oréal", 'O'));
  assert.ok(!goodLetter('Chien', 'B')); assert.ok(!goodLetter('B', 'B')); assert.ok(!goodLetter('  ', 'B')); assert.ok(!goodLetter('Bla', 'L'));
  assert.ok(!goodLetter('Victor Hugo', 'H')); assert.ok(goodLetter('Victor Hugo', 'H', true));
});
test('verdicts : un doublon invalide tout le monde', () => {
  assert.deepEqual(verdicts({ a: 'Baleine', b: 'la baleine', c: 'Bison', d: 'Chat', e: '' }, 'B'), { a: 'dup', b: 'dup', c: 'ok', d: 'letter', e: 'empty' });
  assert.deepEqual(verdicts({ a: 'Chat', b: 'Chat' }, 'B'), { a: 'letter', b: 'letter' });
});
test('refus à la majorité des autres', () => {
  assert.ok(refused(1, 1)); assert.ok(!refused(1, 2)); assert.ok(refused(2, 2)); assert.ok(refused(2, 3)); assert.ok(!refused(2, 4)); assert.ok(!refused(0, 0));
  for (let o = 1; o < 16; o++) { assert.ok(refused(needed(o), o)); assert.ok(!refused(needed(o) - 1, o)); }
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((o) => needed(o, true)), [1, 2, 3, 4, 4, 5, 5]);
  assert.ok(!refused(2, 3, true)); assert.ok(refused(3, 3, true));
  assert.equal(needRule(3), '2 refus, 3 si le mot est reconnu'); assert.equal(needRule(2), '2 refus');
});
test('thèmes', () => {
  assert.equal(new Set(THEMES).size, THEMES.length); assert.ok(THEMES.every((t) => t.length <= 30));
  for (const p of PEOPLE) assert.ok(THEMES.includes(p) || YOUNG_THEMES.includes(p), p);
  let seen = [];
  for (let i = 0; i < 15; i++) { const l = pickThemes(THEMES, 5, seen, shuffle); assert.equal(new Set(l).size, 5); assert.ok(l.every((t) => !seen.includes(t))); seen = seen.concat(l); }
  assert.equal(pickThemes(THEMES, 5, THEMES, shuffle).length, 5);
});
test('lettres sans redite', () => {
  const used = []; for (let i = 0; i < ALPHABET.length; i++) used.push(pickLetter(used, shuffle));
  assert.equal(new Set(used).size, ALPHABET.length); assert.ok(ALPHABET.includes(pickLetter(used, shuffle)));
});
test('indice Wikipédia', () => {
  const d = { query: { normalized: [{ from: 'chien', to: 'Chien' }], redirects: [{ from: 'Elephant', to: 'Éléphant' }], pages: [{ title: 'Chien' }, { title: 'Éléphant' }, { title: 'Zorglubix', missing: true }] } };
  assert.deepEqual(found(d, ['chien', 'Elephant', 'Zorglubix']), ['chien', 'Elephant']);
});
test('vols', () => {
  const ok = (pts) => ({ st: 'ok', pts }), st = (to) => ({ st: 'steal', pts: 0, to }), run = (c) => Object.fromEntries(Object.entries(settleSteals(c)).map(([k, v]) => [k, [v.st, v.pts]]));
  assert.deepEqual(run({ a: st('b'), b: ok(900) }), { a: ['steal', 900], b: ['stolen', 0] });
  assert.deepEqual(run({ a: st('b'), b: { st: 'dup', pts: 0 } }), { a: ['miss', 0], b: ['dup', 0] });
  assert.deepEqual(run({ a: st('c'), b: st('c'), c: ok(905) }), { a: ['steal', 450], b: ['steal', 450], c: ['stolen', 0] });
  assert.deepEqual(run({ a: st('b'), b: st('a') }), { a: ['miss', 0], b: ['miss', 0] });
  assert.deepEqual(run({ a: st('b'), b: st('c'), c: ok(800) }), { a: ['miss', 0], b: ['steal', 800], c: ['stolen', 0] });
});
test('réactions : comptées, et rien de bizarre ne passe', async () => {
  const { addReactions, total, EMOJIS } = await import('../js/bac/react.js');
  const g = { a: [{ w: 'Âne' }], b: [{ w: 'Bouc' }] };
  assert.deepEqual(addReactions(g, 0, 'a', [['b', 0], ['b', 0], ['b', 2], ['a', 1], ['zz', 0], ['constructor', 0], ['b', 99], ['b', '<b>'], null, 'b'], 40), [['b', 0], ['b', 0], ['b', 2]]);
  assert.deepEqual(g.b[0].rx, { 0: 2, 2: 1 }); assert.equal(total(g.b[0].rx), 3); assert.equal(g.a[0].rx, undefined);
  assert.equal(addReactions(g, 0, 'a', [['b', 0], ['b', 0]], 1).length, 1); assert.deepEqual(addReactions(g, 0, 'a', 'x', 40), []);
  assert.equal(EMOJIS.length, 10);
});
