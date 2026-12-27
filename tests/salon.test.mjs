import test from 'node:test';
import assert from 'node:assert/strict';
import { sizes, deal, canJoin, level, trade } from '../js/salon/teams.js';
import { verdicts } from '../js/bac/rules.js';
import { chefOf } from '../js/life.js';
const mk = (teams) => teams.map((team, i) => ({ id: 'p' + i, joined: i, team }));
const gap = (l, n) => { const s = sizes(l, n); return Math.max(...s) - Math.min(...s); };
test("jamais plus d'un joueur d'écart, au hasard ou après un départ", () => {
  for (let n = 2; n <= 4; n++) for (let k = n; k <= 16; k++) {
    const l = mk(Array(k).fill(-1)); deal(l, n, (x) => x.slice().reverse()); assert.ok(gap(l, n) < 2); assert.ok(l.every((p) => p.team >= 0));
    const m = mk(Array(k).fill(0)); level(m, n); assert.ok(gap(m, n) < 2);
  }
  assert.ok(level(mk([0, 1, 2]), 0).every((p) => p.team === -1));
});
test('rééquilibrer ne bouge que le minimum', () => { const l = mk([0, 0, 0, 1]); level(l, 2); assert.deepEqual(l.map((p) => p.team), [0, 0, 1, 1]); const ok = mk([1, 0, 1]); level(ok, 2); assert.deepEqual(ok.map((p) => p.team), [1, 0, 1]); });
test('une équipe pleine se ferme quand les joueurs choisissent', () => {
  const l = mk([0, 0, -1, -1]); assert.equal(canJoin(l, 2, 'p2', 0), false); assert.equal(canJoin(l, 2, 'p2', 1), true);
  const five = mk([0, 0, -1, -1, -1]); assert.equal(canJoin(five, 2, 'p2', 0), true); five[2].team = 0; assert.equal(canJoin(five, 2, 'p3', 0), false);
  assert.equal(canJoin(l, 2, 'p2', 5), false); assert.equal(canJoin(l, 2, 'p2', '1'), false);
});
test('échange', () => { const l = mk([0, 1]); assert.ok(trade(l, 'p0', 'p1')); assert.deepEqual(l.map((p) => p.team), [1, 0]); assert.equal(trade(l, 'p0', 'zz'), false); });
test('petit bac : un doublon entre coéquipiers annule aussi', () => { assert.deepEqual(verdicts({ a: 'Lion', b: 'lions', c: 'Loup' }, 'L'), { a: 'dup', b: 'dup', c: 'ok' }); });
test('qui commande', () => { const now = Date.now(), players = { a: { id: 'a', joined: 1, seen: now }, b: { id: 'b', joined: 2, seen: now }, c: { id: 'c', joined: 3, seen: 0 } };
  assert.equal(chefOf({ players }).id, 'a'); assert.equal(chefOf({ players, boss: 'b' }).id, 'b'); assert.equal(chefOf({ players, boss: 'c' }).id, 'a'); assert.equal(chefOf({ players, owner: 'b' }).id, 'b'); });
