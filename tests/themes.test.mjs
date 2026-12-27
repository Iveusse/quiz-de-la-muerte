import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { LOOKS } from '../js/common.js';

const css = readFileSync(new URL('../themes.css', import.meta.url), 'utf8');
const vars = (block) => Object.fromEntries([...block.matchAll(/--(\w+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
const base = vars(css.match(/:root \{([^}]+)\}/)[1]);
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const [k, name, bg] of LOOKS) test('contrastes du thème ' + name, () => {
  const m = css.match(new RegExp(`:root\\[data-theme=${k}\\] \\{([^}]+)\\}`)), t = { ...base, ...(m ? vars(m[1]) : {}) };
  if (k !== 'dark') assert.ok(m, 'bloc CSS manquant');
  assert.equal(t.bg, bg);
  for (const on of ['bg', 'panel', 'dim']) for (const c of ['fg', 'mut', 'hl', 'cy', 'no', 'good', 'dup']) assert.ok(ratio(t[c], t[on]) >= 4.5, `${c} sur ${on} : ${ratio(t[c], t[on]).toFixed(2)}`);
  assert.ok(ratio(t.on.startsWith('var') ? t.ink : t.on, t.ye) >= 4.5);
  assert.ok(existsSync(new URL('../' + t.deco.slice(4, -1), import.meta.url)));
});
