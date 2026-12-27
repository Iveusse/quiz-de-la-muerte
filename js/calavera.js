// Têtes de mort, dessinées dans la matière du thème : sucre (relief), loteria (aplats) ou neon (tubes).
// Toujours la même tête pour une graine donnée, quel que soit le thème.
const CR = 'M100 8C46 8 12 46 12 96c0 25 9 42 24 53 8 6 10 12 11 21l2 17c1 13 9 21 22 21h58c13 0 21-8 22-21l2-17c1-9 3-15 11-21 15-11 24-28 24-53C188 46 154 8 100 8Z';
const HEART = 'M0 9C-13-1-9-12-2.5-9.5-1-9 0-7 0-6 0-7 1-9 2.5-9.5 9-12 13-1 0 9Z', GEM = 'M0-11 7 0 0 11-7 0Z';
const NOSE = 'M100 124c-7 7-13 17-9 21 3 3 7 1 9-3 2 4 6 6 9 3 4-4-2-14-9-21Z';
const TASH = 'M100 152c-12-12-34-9-48 8 10 1 14 7 26 7 10 0 18-4 22-10 4 6 12 10 22 10 12 0 16-6 26-7-14-17-36-20-48-8Z';
const HAT = 'M-10 40C26 22 58 32 64 20 69-10 82-28 100-28s31 18 36 48c6 12 38 2 74 20-34 26-186 26-220 0Z', BAND = 'M64 18q36 14 72 0';
const DECO = ['#ff3d8b', '#12b5a8', '#ff8a1f', '#7b2fd6', '#e6304a'], GLOW = ['#ff4fa3', '#38f0e0', '#ffb01f', '#c58bff', '#c8ff7a'];
const n1 = (x) => +x.toFixed(1), at = (x, y, k = 1, r = 0) => `transform="translate(${x} ${y})${r ? ` rotate(${n1(r)})` : ''}${k !== 1 ? ` scale(${k})` : ''}"`;
const ring = (x, y, n, d, rx, ry, c, off = 0) => `<g fill="${c}">${Array.from({ length: n }, (_, i) => `<ellipse cy="${n1(-d)}" rx="${n1(rx)}" ry="${n1(ry)}" ${at(x, y, 1, off + (360 * i) / n)}/>`).join('')}</g>`;
const stitch = (y, a, b, n, h) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return `M${n1(a + (b - a) * t)} ${n1(y + 8 * (1 - (2 * t - 1) ** 2) - h)}v${2 * h}`; }).join('');
const leaf = (x, y, r, c) => `<path ${at(x, y, 1, r)} d="M0 0C11-10 11-25 0-34-11-25-11-10 0 0Z" fill="${c}"/>`;
const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
let uid = 0;

function sucre(t, { a, b, eye, front, hat, crown }) {
  const g = 'k' + ++uid, white = /^#fff/i.test(t), dark = `url(#${g}e)`;
  const bloom = (x, y, r, p, q, s) => ring(x, y, 12, r * .68, r * .24, r * .34, p) + ring(x, y, 10, r * .42, r * .2, r * .28, q, 15) + ring(x, y, 7, r * .2, r * .15, r * .2, s, 5);
  const inner = (x) => [ring(x, 100, 7, 9, 4.4, 7, b) + `<circle cx="${x}" cy="100" r="5" fill="#fff"/>`, `<circle cx="${x}" cy="101" r="9.5" fill="${b}"/>`, `<path d="${HEART}" ${at(x, 102, 1.25)} fill="${b}"/>`, `<path d="${GEM}" ${at(x, 101, 1.25)} fill="${b}"/>`][eye];
  const eyes = [63, 137].map((x) => `${ring(x, 100, 10, 25, 9, 9.5, a)}<circle cx="${x}" cy="100" r="24" fill="${dark}"/>${inner(x)}<circle cx="${x - 8}" cy="91" r="4.500" fill="#fff" opacity=".85"/>`).join('');
  const top = crown ? leaf(38, 34, -62, '#0f9d7a') + leaf(162, 34, 62, '#0f9d7a') + leaf(66, 16, -24, '#13b98f') + leaf(134, 16, 24, '#13b98f') + bloom(46, 34, 24, '#e8430f', '#ff7a1a', '#ffc23d') + bloom(154, 34, 24, '#e8430f', '#ff7a1a', '#ffc23d') + bloom(100, 14, 31, '#d81e6a', '#ff4d97', '#ffb3d2')
    : ['', `<path d="${HAT}" fill="${b}"/><path d="${HAT}" fill="#fff" opacity=".18" clip-path="inset(0 0 45% 0)"/><path d="${BAND}" fill="none" stroke="#ffe08a" stroke-width="9"/>`, bloom(48, 32, 22, mix(a, '#000000', .2), a, '#ffe08a') + bloom(152, 32, 22, mix(a, '#000000', .2), a, '#ffe08a') + bloom(100, 14, 26, mix(b, '#000000', .2), b, '#ffe08a'), '', leaf(136, 24, -30, '#13b98f') + bloom(156, 34, 27, mix(b, '#000000', .2), b, '#ffe08a')][hat];
  return `<defs><radialGradient id="${g}s" cx=".38" cy=".25" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${t}"/><stop offset="1" stop-color="${white ? '#c79bff' : mix(t, '#8a1fa0', .38)}"/></radialGradient><radialGradient id="${g}e" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#5b1a78"/><stop offset="1" stop-color="#1c0530"/></radialGradient></defs>
<path d="${CR}" fill="url(#${g}s)"/><path d="M28 70c6-26 24-42 46-48" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="10" stroke-linecap="round"/>${[ring(100, 58, 6, 8, 4.5, 7, a) + '<circle cx="100" cy="58" r="4.500" fill="#fff"/>', `<path d="${HEART}" ${at(100, 60, 1.5)} fill="${a}"/>`, `<path d="${GEM}" ${at(100, 58, 1.4)} fill="${a}"/>`][front]}<g fill="${b}"><circle cx="78" cy="58" r="4"/><circle cx="122" cy="58" r="4"/><circle cx="69" cy="65" r="2.600"/><circle cx="131" cy="65" r="2.600"/><circle cx="78" cy="193" r="3.500"/><circle cx="100" cy="196" r="4.500"/><circle cx="122" cy="193" r="3.500"/></g>
${eyes}<path d="${NOSE}" fill="${dark}"/><path d="M58 166q42 18 84 0${stitch(166, 68, 132, 7, 8)}" fill="none" stroke="#3a0d57" stroke-width="4.500" stroke-linecap="round"/>${hat === 3 && !crown ? `<path d="${TASH}" fill="${dark}"/>` : ''}${top}`;
}
function loteria(t, { a, b, eye, front, hat, crown }, hero) {
  const ink = '#1b1035', leafy = '#00a69a', bloom = (x, y, r, p, q) => ring(x, y, 9, r * .62, r * .3, r * .4, p) + `<circle cx="${x}" cy="${y}" r="${n1(r * .4)}" fill="${ink}"/><circle cx="${x}" cy="${y}" r="${n1(r * .22)}" fill="${q}"/>`;
  const far = (c) => (c.toLowerCase() === t.toLowerCase() ? '#ffffff' : c), inner = (x, c) => [ring(x, 100, 8, 15, 5, 9, c) + `<circle cx="${x}" cy="100" r="6" fill="${t}"/>`, `<circle cx="${x}" cy="100" r="15" fill="${c}"/><circle cx="${x}" cy="100" r="7" fill="${ink}"/>`, `<path d="${HEART}" ${at(x, 102, 1.75)} fill="${c}"/>`, `<path d="${GEM}" ${at(x, 100, 1.75)} fill="${c}"/>`][eye];
  const top = crown ? leaf(30, 46, -74, leafy) + leaf(170, 46, 74, leafy) + leaf(70, 14, -30, leafy) + leaf(130, 14, 30, leafy) + bloom(46, 30, 27, '#ffb000', '#ff3b6b') + bloom(154, 30, 27, '#ffb000', '#ff3b6b') + bloom(100, 8, 34, '#ff3b6b', '#ffb000')
    : ['', `<path d="${HAT}" fill="${b}" stroke="${ink}" stroke-width="5"/><path d="${BAND}" fill="none" stroke="${ink}" stroke-width="9"/>`, bloom(48, 30, 24, a, '#ffe08a') + bloom(152, 30, 24, a, '#ffe08a') + bloom(100, 10, 29, b, '#ffe08a'), '', leaf(136, 24, -30, leafy) + bloom(156, 32, 29, a, '#ffe08a')][hat];
  return `${hero ? `<path d="${CR}" fill="#ff3b6b" ${at(9, 8)}/>` : ''}<path d="${CR}" fill="${t}"${hero ? '' : ` stroke="${ink}" stroke-width="5"`}/>${[63, 137].map((x, i) => `<circle cx="${x}" cy="100" r="28" fill="${ink}"/>${inner(x, far(i ? b : a))}`).join('')}<path d="M100 122 86 146q7 5 14-3 7 8 14 3Z" fill="${ink}"/><path d="M54 160q46 22 92 0v22q-46 20-92 0Z" fill="${ink}"/><path d="${stitch(171, 66, 134, 6, 10)}" stroke="${t}" stroke-width="5"/>
${[ring(100, 58, 6, 9, 5, 8, a), `<path d="${HEART}" ${at(100, 60, 1.6)} fill="${a}"/>`, `<path d="${GEM}" ${at(100, 58, 1.4)} fill="${a}"/>`][front]}<g fill="${ink}"><circle cx="78" cy="54" r="4"/><circle cx="122" cy="54" r="4"/><circle cx="67" cy="62" r="3"/><circle cx="133" cy="62" r="3"/></g>${hat === 3 && !crown ? `<path d="${TASH}" fill="${ink}" stroke="${t}" stroke-width="3"/>` : ''}${top}`;
}
function neon(t, { a, b, eye, front, hat, crown }, hero) {
  // Petites têtes : un trait large et transparent fait la lueur, sans flou, bien plus léger. Grandes têtes : lueur dans skins.css
  const glow = (d, c, w) => (hero ? '' : `<path d="${d}" stroke="${c}" stroke-width="${n1(w * 3.4)}" opacity=".13"/><path d="${d}" stroke="${c}" stroke-width="${n1(w * 2)}" opacity=".25"/>`);
  const tube = (d, c, w = 5, tr = '') => `<g ${tr} fill="none" stroke-linecap="round" stroke-linejoin="round">${glow(d, c, w)}<path d="${d}" stroke="${c}" stroke-width="${w}"/><path d="${d}" stroke="#fff" stroke-width="${n1(w * .36)}" opacity=".85"/></g>`;
  const petal = (r) => `M0 0C${n1(r * .5)} ${n1(-r * .35)} ${n1(r * .42)} ${-r} 0 ${-r}C${n1(-r * .42)} ${-r} ${n1(-r * .5)} ${n1(-r * .35)} 0 0`;
  const bloom = (x, y, r, c, n = 6) => Array.from({ length: n }, (_, i) => tube(petal(r), c, 3.6, at(x, y, 1, (360 * i) / n))).join('');
  const inner = (x) => [bloom(x, 102, 13, b, 5), tube(`M${x - 8} 102a8 8 0 1 1 16 0a8 8 0 1 1-16 0`, b, 4), tube(HEART, b, 3, at(x, 103, 1.2)), tube(GEM, b, 3, at(x, 102, 1.1))][eye];
  const open = 'M29 58C17 70 12 82 12 96c0 25 9 42 24 53 8 6 10 12 11 21l2 17c1 13 9 21 22 21h58c13 0 21-8 22-21l2-17c1-9 3-15 11-21 15-11 24-28 24-53 0-14-5-26-17-38', w = hero ? 5.6 : 7;
  const top = crown ? bloom(100, 14, 27, '#ffb01f', 8) + bloom(48, 34, 21, '#ff4fa3') + bloom(152, 34, 21, '#ff4fa3') : ['', tube(HAT, b, 6) + tube(BAND, a, 5), bloom(100, 14, 25, b) + bloom(48, 34, 19, a) + bloom(152, 34, 19, a), '', bloom(156, 30, 25, b)][hat];
  return `${tube(crown || hat === 2 ? open : CR, t, w)}${[63, 137].map((x) => tube(`M${x - 22} 102a22 22 0 1 1 44 0a22 22 0 1 1-44 0`, a, w - 1) + inner(x)).join('')}${tube('M100 126 90 144h20Z', b, 4)}${hat === 3 && !crown ? tube(TASH, b, 5) : tube('M58 168q42 18 84 0' + stitch(168, 72, 128, 5, 7), a, 4.5)}${crown || [2, 1].includes(hat) ? '' : [bloom(100, 58, 11, a, 5), tube(HEART, a, 3, at(100, 58, 1.2)), tube(GEM, a, 3, at(100, 56, 1.1))][front]}${top}`;
}
const STYLES = { sucre, loteria, neon };
// crown : la grande couronne de fleurs, pour le logo et le gagnant
export function calavera(style, seed, color, { cls = 'crea', crown = false, fixed = false } = {}) {
  let x = (Number(seed) * 2654435761) >>> 0 || 1;
  const rnd = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; };
  for (let k = 0; k < 4; k++) rnd(2);
  const c = /^#[0-9a-f]{6}$/i.test(color) ? color : '#ffffff', P = style === 'neon' ? GLOW : DECO, i = rnd(5), j = (i + 1 + rnd(4)) % 5;
  let o = { a: P[i], b: P[j], eye: rnd(4), front: rnd(3), hat: rnd(5), crown };
  if (cls === 'skull') o = { a: style === 'neon' ? '#38f0e0' : style === 'sucre' ? '#ff3d8b' : '#ff3b6b', b: style === 'neon' ? '#ff4fa3' : '#ffb21a', eye: { sucre: 1, loteria: 0, neon: 2 }[style], front: 1, hat: 0, crown: true };
  const tint = cls === 'skull' && style === 'neon' ? '#ff4fa3' : c;
  return `<svg class="${cls}" aria-hidden="true" viewBox="-14 -34 228 254"${fixed ? '' : ` data-cal="${Number(seed) || 1},${c},${crown ? 1 : 0}"`}>${(STYLES[style] || sucre)(tint, o, cls === 'skull' || crown)}</svg>`;
}
