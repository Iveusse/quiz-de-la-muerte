import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { sources } from '../tools/compat-sources.mjs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('la version pour vieux navigateurs est à jour (sinon : npm run compat)', () => {
  const stamp = createHash('sha256').update(sources().map(read).join('\0')).digest('hex').slice(0, 12);
  assert.ok(read('compat.html').includes(stamp));
});
test('rien que Chrome 69 ne comprenne pas', () => {
  for (const f of readdirSync(new URL('../compat/', import.meta.url)).filter((x) => x.endsWith('.css'))) assert.doesNotMatch(read('compat/' + f), /:is\(|:has\(|:where\(|:focus-visible|\ddvh|\binset:(?! 0 [\d.]+px)|[ (,](min|max|clamp)\(/, f);
  assert.doesNotMatch(read('compat/app.js'), /\?\?=|\(\?<[=!]/);
});
