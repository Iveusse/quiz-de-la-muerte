import test from 'node:test';
import assert from 'node:assert/strict';
import { pace } from '../js/pace.js';
test("les changements rapprochés partent ensemble, et l'hôte se met à jour avant", (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e6 });
  let sent = 0, near = 0; const p = pace(() => sent++, () => near++);
  for (let i = 0; i < 16; i++) p.soon();
  t.mock.timers.tick(45); assert.deepEqual([sent, near], [0, 1]);
  t.mock.timers.tick(20); assert.equal(sent, 1);
  p.soon(); t.mock.timers.tick(200); assert.equal(sent, 1); t.mock.timers.tick(120); assert.equal(sent, 2);
  p.beat(); assert.equal(sent, 2); t.mock.timers.tick(3000); p.beat(); assert.equal(sent, 3);
  p.soon(); p.stop(); t.mock.timers.tick(1000); assert.equal(sent, 3);
});
