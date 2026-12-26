import test from 'node:test';
import assert from 'node:assert/strict';
import { newTally, addGame, totals } from '../js/tally.js';
test('total du salon', () => {
  const t = newTally(), p = (id, score) => ({ id, name: id, seed: 1, color: '#ffffff', score });
  addGame(t, [p('a', 100), p('b', 300)], ['b']);
  addGame(t, [p('a', 500), p('c', 300)], ['a']); // b absent, c arrive
  assert.equal(t.n, 2);
  assert.deepEqual(totals(t).map((x) => [x.id, x.pts, x.wins, x.games, x.rank]), [['a', 600, 1, 2, 1], ['b', 300, 1, 1, 2], ['c', 300, 0, 1, 3]]);
  addGame(t, [p('a', 0), p('b', 0)], ['a', 'b']);
  assert.equal(t.p.a.wins, 2); assert.equal(t.p.b.wins, 2);
});
