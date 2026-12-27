import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { LOOKS } from '../js/common.js';
import { calavera } from '../js/calavera.js';

const css = readFileSync(new URL('../skins.css', import.meta.url), 'utf8');
const vars = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const base = vars(css.match(/^:root \{([^}]+)\}/m)[1]), KEYS = ['fg', 'mut', 'hl', 'cy', 'no', 'good', 'dup'];
const ok = (t, a, b) => assert.ok(ratio(t[a], t[b]) >= 4.5, `${a} sur ${b} : ${ratio(t[a], t[b]).toFixed(2)}`);
for (const [k, name] of LOOKS) test('contrastes du style ' + name, () => {
  const blocks = [...css.matchAll(new RegExp(`^:root\\[data-theme=${k}\\][^{]*\\{([^}]+)\\}`, 'gm'))].map((m) => vars(m[1]));
  if (k !== 'sucre') assert.ok(blocks.length, 'bloc CSS manquant');
  // Le premier bloc est le style, les suivants ses variantes par écran
  const main = { ...base, ...(blocks[0] || {}) };
  for (const t of [main, ...blocks.slice(1).map((b) => ({ ...main, ...b }))]) {
    for (const c of KEYS.slice(0, t === main ? 7 : 5)) ok(t, c, 'bg');
    for (const c of KEYS) { ok(t, 'p' + c, 'panel'); if (c !== 'dup') ok(t, 'p' + c, 'me'); }
    ok(t, 'bfg', 'dim'); ok(t, 'on', 'ye');
  }
});
test('polices présentes', () => { for (const [, f] of css.matchAll(/url\((vendor[^)]+)\)/g)) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f); });
test('têtes : toujours la même pour une graine, dans chaque style', () => {
  const same = (s) => s.replace(/k\d+([se])/g, '$1');
  for (const [k] of LOOKS) for (let s = 1; s < 200; s++) { const a = calavera(k, s, '#ffb02e'); assert.equal(same(a), same(calavera(k, s, '#ffb02e'))); assert.doesNotMatch(a, /undefined|NaN/); }
  assert.doesNotMatch(calavera('sucre', 3, '"><script>'), /script/);
});
