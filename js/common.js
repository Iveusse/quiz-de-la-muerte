export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pts = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const LETTERS = ['A', 'B', 'C', 'D'];
export const LEVELS = ['', 'Facile', 'Moyen', 'Difficile'];
export const COLORS = ['#ffffff', '#ffb02e', '#3fd6c8', '#ff8ac6', '#a9dd5c', '#ff8f6b', '#c7a6ff', '#7cc4ff', '#ffe066', '#ff6f7d', '#8fe3b0', '#e8b7ff', '#ffc9a3', '#b5ecff', '#d9c08c', '#c3c9e6'];
// Réglage commun aux deux jeux, retenu sur l'appareil qui tient la partie
export const levelLabel = (young) => `Niveau : ${young ? '8-20 ans' : 'adultes'}`;
export const freeLabel = (free) => `Chrono : ${free ? 'non' : 'oui'}`;
export const FREE_PTS = 500; // sans chrono, une bonne réponse vaut toujours pareil
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Tête de mort en sucre, toujours la même pour une graine donnée
const INK = '#1d0a29', DECO = ['#ff4f9a', '#12b5a8', '#ff8a1f', '#7a3cff', '#e6304a'];
const flower = (x, y, r, c, m = '#ffe08a') => [0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${(x + r * 0.62 * Math.cos(k * 1.0472)).toFixed(1)}" cy="${(y + r * 0.62 * Math.sin(k * 1.0472)).toFixed(1)}" r="${(r * 0.42).toFixed(1)}" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${(r * 0.4).toFixed(1)}" fill="${m}"/>`;
const heart = (x, y, r, c) => `<path transform="translate(${x} ${y}) scale(${(r / 5).toFixed(2)})" d="M0 5C-7 0-4-5 0-2 4-5 7 0 0 5z" fill="${c}"/>`;
const EYES = [
  (x, c) => flower(x, 19, 6, INK, c),
  (x, c) => `<circle cx="${x}" cy="19" r="5.4" fill="${INK}"/><circle cx="${x}" cy="19" r="2.2" fill="${c}"/>`,
  (x, c) => heart(x, 19, 6.4, INK) + `<circle cx="${x}" cy="18.6" r="1.6" fill="${c}"/>`,
  (x, c) => `<path d="M${x} 12.6l5 6.4-5 6.4-5-6.4z" fill="${INK}"/><circle cx="${x}" cy="19" r="1.9" fill="${c}"/>`,
];
const FRONT = [(c) => flower(20, 8.6, 4, c), (c) => heart(20, 8.2, 3.6, c), (c) => `<path d="M20 4l2.6 4.4L20 13l-2.6-4.6z" fill="${c}"/><circle cx="14.4" cy="9" r="1.2" fill="${c}"/><circle cx="25.6" cy="9" r="1.2" fill="${c}"/>`];
const HATS = [
  () => '',
  (c) => `<path d="M-1 5c5-2 9-1 11-3 1-7 4-9 10-9s9 2 10 9c2 2 6 1 11 3-6 4-36 4-42 0z" fill="${c}"/><path d="M10.4 1.4c6 2 13 2 19.2 0" fill="none" stroke="#ffe08a" stroke-width="1.8"/>`,
  (c, d) => flower(9, 4, 5.4, c) + flower(31, 4, 5.4, c) + flower(20, 0.6, 6.4, d),
  (c) => `<path d="M11 28.6c3-2.6 7-1.6 9 .4 2-2 6-3 9-.4-1 3.4-6 3.4-9 1.2-3 2.2-8 2.2-9-1.2z" fill="${INK}"/>`,
  (c) => flower(31, 5, 6.4, c),
];
export function creature(seed, color, cls = 'crea') {
  let x = (Number(seed) * 2654435761) >>> 0 || 1;
  const rnd = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; };
  for (let k = 0; k < 4; k++) rnd(2);
  const c = /^#[0-9a-f]{6}$/i.test(color) ? color : '#ffffff', a = DECO[rnd(5)], b = DECO[rnd(5)], e = EYES[rnd(4)], f = FRONT[rnd(3)], h = HATS[rnd(5)];
  return `<svg class="${cls}" aria-hidden="true" viewBox="-2 -8 44 48"><path d="M20 2C9 2 3 9 3 18c0 6 3 9 5 11v5c0 2 1 3.5 3 3.5h18c2 0 3-1.5 3-3.5v-5c2-2 5-5 5-11C37 9 31 2 20 2z" fill="${c}" stroke="${INK}" stroke-width="1"/>${f(a)}${e(12, c)}${e(28, c)}<path d="M20 23.5l-2.4 4.2h4.8z" fill="${INK}"/><path d="M11 32.5q9 2.6 18 0M14 31v3.6M17 31.6v3.8M20 31.8v3.8M23 31.6v3.8M26 31v3.6" stroke="${INK}" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="7.5" cy="25" r="1.2" fill="${b}"/><circle cx="32.5" cy="25" r="1.2" fill="${b}"/>${h(b, a)}</svg>`;
}
export const skull = () => creature(LOGO, '#fff7ea', 'skull');
const LOGO = 7;
export const TEAMS = [{ name: 'Calaveras', color: '#ffb02e' }, { name: 'Mariachis', color: '#3fd6c8' }, { name: 'Catrinas', color: '#ff8ac6' }, { name: 'Cactus', color: '#a9dd5c' }];
// Thèmes de couleurs, réglés sur chaque appareil : [clé, nom, fond, accent]. Couleurs complètes dans themes.css.
export const LOOKS = [['dark', 'Fiesta', '#241038', '#ff4f9a'], ['light', 'Fiesta claire', '#fff3f9', '#b0106a'], ['cenote', 'Cenote', '#06293a', '#7fe7f2'], ['cempa', 'Cempasúchil', '#3b0d16', '#ff9f1c'], ['desert', 'Désert', '#fcf2e0', '#c4541d'], ['neon', 'Néon', '#08080f', '#f4ff52'], ['papier', 'Papier', '#ffffff', '#4b2a7b'], ['confetti', 'Confettis', '#ffffff', '#ff4f9a']];
const look = () => LOOKS.find((l) => l[0] === store.get('qm-theme', 'dark')) || LOOKS[0];
export function applyTheme() {
  document.documentElement.dataset.theme = look()[0];
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', look()[2]);
}
export const setTheme = (k) => { store.set('qm-theme', k); applyTheme(); };
export const cycleLook = () => setTheme(LOOKS[(LOOKS.indexOf(look()) + 1) % LOOKS.length][0]);
export const themeLabel = () => 'Couleurs : ' + look()[1];
export const lookPicker = () => `<div class="lk" role="group" aria-label="Thème de couleurs"><span>Couleurs : <b>${look()[1]}</b></span>${LOOKS.map(([k, n, a, b]) => `<button type="button" data-look="${k}" aria-label="${n}" aria-pressed="${k === look()[0]}" style="--a:${a};--b:${b}"><i></i></button>`).join('')}</div>`;
export function bindLooks(root) {
  root.querySelectorAll('.lk').forEach((el) => { el.onclick = (e) => {
    const b = e.target.closest('[data-look]'); if (!b) return;
    setTheme(b.dataset.look); el.querySelector('span b').textContent = look()[1];
    el.querySelectorAll('[data-look]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }; });
}
// Identité du joueur, la même pour les deux jeux
export const loadMe = () => store.get('qm-me', null) || store.get('pb-me', null) || { id: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''), name: '', seed: 1 + Math.floor(Math.random() * 1e6) };
export const saveMe = (me) => store.set('qm-me', me);
export const signed = (n) => (n > 0 ? '+' + pts(n) : n < 0 ? '-' + pts(-n) : '0');
let lock = null;
export async function stayAwake() {
  const ask = async () => { try { lock = await navigator.wakeLock.request('screen'); } catch {} };
  await ask();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ask(); });
}
