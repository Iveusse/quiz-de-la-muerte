import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ALL, YOUNG_ALL, DECKS, SERIES, nearYears } from '../js/banque/index.js';
import { pickQuestions, freshest, idOf } from '../js/rules.js';
import { shuffle } from '../js/common.js';
import { mark, heard, seenBy } from '../js/vu.js';

test('toute la base est bien formée', () => {
  assert.ok(ALL.length > 3000 && YOUNG_ALL.length > 1500, `${ALL.length} et ${YOUNG_ALL.length}`);
  for (const deck of [ALL, YOUNG_ALL]) {
    assert.equal(new Set(deck.map(idOf)).size, deck.length);
    for (const q of deck) { const [t, d, text, a, , , img] = q; assert.ok(t && [1, 2, 3].includes(d) && !text.includes('$') && /[?…]$|^Complète/.test(text), text); assert.equal(a.length, 4, text); assert.equal(new Set(a).size, 4, text); assert.ok(a.every((x) => x && x.length < 75), text); if (img) assert.ok(existsSync(new URL(`../vendor/drapeaux/${img}.svg`, import.meta.url)), img); }
  }
  assert.ok(SERIES.filter((s) => s.q[6]).length >= 100);
});
test('surprises : bluffs et « Qui de nous » sans redite', () => {
  for (const d of DECKS) { assert.equal(new Set(d.who).size, d.who.length); assert.equal(new Set(d.bluff.map((b) => b[0])).size, d.bluff.length); for (const [q, a, n] of d.bluff) { assert.ok(q.endsWith('?') && n, q); assert.equal(new Set(a).size, 3, q); } assert.ok(d.who.every((w) => /^Qui de nous .+ \?$/.test(w))); }
  assert.ok(DECKS[0].who.length >= 200 && DECKS[0].bluff.length >= 100);
});
test('fausses dates plausibles', () => { for (const y of [987, 1515, 1789, 1969, 2020]) for (let i = 0; i < 50; i++) { const l = nearYears(y); assert.equal(new Set([...l, String(y)]).size, 4); assert.ok(l.every((x) => Number(x) < 2026)); } });
test('des dizaines de parties sans redite, et sans enfiler les capitales', () => {
  for (const [deck, games] of [[ALL, 40], [YOUNG_ALL, 20]]) {
    const seen = new Set();
    for (let g = 0; g < games; g++) {
      const l = pickQuestions(deck, 20, (t) => (seen.has(t) ? 1 : 0), shuffle); assert.equal(l.length, 20);
      const fam = {}; for (const q of l) { assert.ok(!seen.has(idOf(q)), idOf(q)); seen.add(idOf(q)); if (q[5]) fam[q[5]] = (fam[q[5]] || 0) + 1; }
      assert.ok(Object.values(fam).every((n) => n <= 3), JSON.stringify(fam));
    }
  }
});
test('mémoire partagée : on évite ce que les autres joueurs ont déjà vu', () => {
  heard('lea', ['A ?', 'B ?'].map(mark).join('')); heard('tom', mark('B ?')); heard('pirate', { x: 1 }); heard('pirate', '<b>');
  const known = seenBy(['lea', 'tom', 'inconnu']);
  assert.equal(known('C ?'), 0); assert.ok(known('A ?') > 0); assert.ok(known('B ?') > known('A ?'));
  assert.deepEqual(freshest(['A ?', 'B ?', 'C ?'], (x) => x, known, shuffle, 2), ['C ?', 'A ?']);
  assert.equal(seenBy(['tom'])('A ?'), 0);
});
test('marques : très peu de confusions', () => { const n = new Set(ALL.map((q) => mark(idOf(q)))).size; assert.ok(ALL.length - n < 40, String(ALL.length - n)); });
