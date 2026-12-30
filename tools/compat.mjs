// Fabrique la version pour vieux navigateurs : compat.html et compat/. À relancer après chaque changement : npm run compat
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { sources } from './compat-sources.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), read = (f) => readFileSync(root + f, 'utf8');
const [{ build }, { default: postcss }, { default: parser }] = await Promise.all([import('esbuild'), import('postcss'), import('postcss-selector-parser')]);
const tokens = [], keys = new Map(), lengths = [], gaps = new Set(), autos = { Left: new Set(), Right: new Set(), Top: new Set(), Bottom: new Set() };
const token = (kind, sel) => { const k = kind + sel; if (!keys.has(k)) { keys.set(k, tokens.length); tokens.push([kind, sel]); } return keys.get(k); };
// Poids d'un sélecteur, pour que les règles gardent leur ordre de priorité
const weight = (node) => { let c = 0, t = 0; node.walk((n) => { if (['class', 'attribute'].includes(n.type)) c++; else if (n.type === 'pseudo' && !n.value.startsWith('::') && ![':not', ':is', ':has'].includes(n.value)) c++; else if (n.type === 'tag') t++; }); return [c, t]; };
const heaviest = (list) => list.map(weight).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
function convert(sel) {
  const deep = (container) => [...container.nodes].forEach((n) => {
    if (n.type === 'pseudo' && n.value === ':focus-visible') { n.value = ':focus'; return; }
    if (n.type !== 'pseudo' || ![':is', ':not', ':has', ':where'].includes(n.value)) { if (n.nodes) deep(n); return; }
    const w = heaviest(n.nodes);
    n.nodes.forEach(deep);
    const one = n.nodes.length === 1 && n.nodes[0].nodes.length === 1 && n.nodes[0].nodes[0].type !== 'pseudo';
    if (n.value === ':not' && one) return;
    const i = token(n.value === ':has' ? 'has' : 'is', n.nodes.map((x) => String(x).trim()).join(',')), hit = `[data-h~="${i}"]`;
    const part = n.value === ':not' ? `:not(${hit})` : hit;
    n.replaceWith(...parser().astSync(part.repeat(Math.max(1, w[0])) + ':not(zz)'.repeat(w[1])).nodes[0].nodes.map((x) => x.clone()));
  });
  return parser((r) => r.each((s) => deep(s))).processSync(sel);
}
const math = (v) => { // min(), max() et clamp() deviennent des variables calculées par la page
  let out = '';
  for (let i = 0; i < v.length;) {
    const m = /^(min|max|clamp)\(/.exec(v.slice(i));
    if (!m || /[\w-]/.test(v[i - 1] || '')) { out += v[i++]; continue; }
    let d = 0, j = i; do { if (v[j] === '(') d++; if (v[j] === ')') d--; j++; } while (d || j < i + m[0].length);
    const e = v.slice(i, j); let k = lengths.indexOf(e); if (k < 0) k = lengths.push(e) - 1;
    out += `var(--m${k})`; i = j;
  }
  return out;
};
const css = (file) => {
  const ast = postcss.parse(read(file));
  ast.walkRules((r) => { if (r.parent.type === 'atrule' && /keyframes/.test(r.parent.name)) return; r.selector = convert(r.selector);
    const plain = r.selectors.filter((s) => !/::/.test(s));
    r.walkDecls((d) => {
      if (/^(gap|row-gap|column-gap)$/.test(d.prop)) plain.forEach((s) => gaps.add(s));
      const m = /^margin(-\w+)?$/.exec(d.prop); if (!m || !/auto/.test(d.value)) return;
      const v = d.value.split(/\s+(?![^(]*\))/), four = { Top: v[0], Right: v[1] ?? v[0], Bottom: v[2] ?? v[0], Left: v[3] ?? v[1] ?? v[0] };
      for (const side in four) if (m[1] ? m[1] === '-' + side.toLowerCase() : four[side] === 'auto') plain.forEach((s) => autos[side].add(s));
    }); });
  // Chrome 69 resserre les lettres des polices variables : on sert des graisses fixes
  ast.walkAtRules('font-face', (r) => {
    const f = /vendor\/(figtree|outfit|bricolage-grotesque)\.woff2/.exec(r.toString())?.[1]; if (!f) return;
    const family = r.nodes.find((d) => d.prop === 'font-family').value;
    for (const w of f === 'figtree' ? [600, 800, 900] : [600, 800]) r.before(`@font-face { font-family: ${family}; src: url(fonts/${f}-${w}.woff2) format("woff2"); font-weight: ${w}; font-display: swap; }\n`);
    r.remove();
  });
  ast.walkDecls((d) => {
    d.value = math(d.value).replace(/([\d.]+)dvh/g, '$1vh').replace(/url\((["']?)vendor\//g, 'url($1../vendor/');
    if (/conic-gradient/.test(d.value)) d.value = d.value.replace(/((?:rgb\([^)]*\)|#\w+|transparent|[a-z]+)) (0|[\d.]+deg) ([\d.]+deg)/g, '$1 $2, $1 $3');
    if (d.prop === 'overflow-wrap' && d.value === 'anywhere') { d.value = 'break-word'; d.cloneBefore({ prop: 'word-break', value: 'break-word' }); }
    if (d.prop === 'inset') { const v = d.value.split(' '); [['top', v[0]], ['right', v[1] ?? v[0]], ['bottom', v[2] ?? v[0]], ['left', v[3] ?? v[1] ?? v[0]]].forEach(([prop, value]) => d.cloneBefore({ prop, value })); d.remove(); }
    if (d.prop === 'appearance') d.cloneBefore({ prop: '-webkit-appearance' });
  });
  // Accueil lisible depuis le canapé
  if (file === 'skins.css') ast.append('\n@media (min-width: 1600px) { body.home .ph.start { zoom: 1.25; height: 80vh; min-height: 0; } :root body.home .ph.start .hero { flex: none; margin: auto; } :root body.home .ph.start .hero .skull { height: 200px; } body > .mn { zoom: 1.3; } }\n');
  return ast.toString();
};
mkdirSync(root + 'compat', { recursive: true });
for (const f of ['style', 'bac', 'themes', 'salon', 'skins']) writeFileSync(`${root}compat/${f}.css`, css(f + '.css'));
const js = await build({ entryPoints: [root + 'js/main.js'], bundle: true, format: 'iife', target: 'chrome69', minify: true, charset: 'utf8', write: false, logLevel: 'error', legalComments: 'none' });
const list = (s) => JSON.stringify([...s].join(',')), auto = JSON.stringify(Object.fromEntries(Object.entries(autos).map(([k, s]) => [k, [...s].join(',')])));
const runtime = read('tools/compat-runtime.js').replace('__TOKENS__', () => JSON.stringify(tokens)).replace('__LENGTHS__', () => JSON.stringify(lengths)).replace('__GAPS__', () => list(gaps)).replace('__AUTOS__', () => auto);
writeFileSync(root + 'compat/app.js', runtime + '\n' + js.outputFiles[0].text);
const stamp = createHash('sha256').update(sources().map(read).join('\0')).digest('hex').slice(0, 12);
writeFileSync(root + 'compat.html', read('index.html').replace(/<script>if\(!\(window\.CSS.*?<\/script>\n/, `<!-- Fabriqué par tools/compat.mjs, ne pas modifier. Sources : ${stamp} -->\n`).replace(/href="(\w+)\.css"/g, `href="compat/$1.css?${stamp}"`).replace('<script type="module" src="js/main.js"></script>', `<script src="compat/app.js?${stamp}"></script>`));
console.log(tokens.length, 'sélecteurs,', lengths.length, 'tailles,', gaps.size, 'espacements,', stamp);
for (const [k, s] of tokens) if (/:is|:has|aria|hover|active|focus|checked|disabled/.test(s)) console.log('à surveiller', k, s);
