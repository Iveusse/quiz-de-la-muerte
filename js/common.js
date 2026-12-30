import { calavera } from './calavera.js';
export const $ = (s, r = document) => r.querySelector(s);
// Et une espace insécable avant ? ! : ; et », pour ne jamais les laisser seuls à la ligne
export const esc = (s) => String(s).replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pts = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const LETTERS = ['A', 'B', 'C', 'D'];
export const LEVELS = ['', 'Facile', 'Moyen', 'Difficile'];
export const COLORS = ['#ffffff', '#ffb02e', '#3fd6c8', '#ff8ac6', '#a9dd5c', '#ff8f6b', '#c7a6ff', '#7cc4ff', '#ffe066', '#ff6f7d', '#8fe3b0', '#e8b7ff', '#ffc9a3', '#b5ecff', '#d9c08c', '#c3c9e6'];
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
// Têtes de mort au style du thème en cours. crown : couronne de fleurs du gagnant.
export const creature = (seed, color, crown = false) => calavera(look()[0], seed, color, { crown });
export const skull = () => calavera(look()[0], 7, '#ffffff', { cls: 'skull', crown: true });
export const TEAMS = [{ name: 'Calaveras', color: '#ffb02e' }, { name: 'Mariachis', color: '#3fd6c8' }, { name: 'Catrinas', color: '#ff8ac6' }, { name: 'Cactus', color: '#a9dd5c' }];
// Styles, réglés sur chaque appareil : [clé, nom, couleur du navigateur]. Tout le reste est dans skins.css et js/calavera.js.
export const LOOKS = [['sucre', 'Sucre', '#a5188f'], ['loteria', 'Lotería', '#006b65'], ['neon', 'Néon', '#150720']];
const look = () => LOOKS.find((l) => l[0] === store.get('qm-theme', 'sucre')) || LOOKS[0];
export function applyTheme() {
  document.documentElement.dataset.theme = look()[0];
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', look()[2]);
}
export function setTheme(k) {
  store.set('qm-theme', k); applyTheme();
  // Les têtes déjà à l'écran changent de matière sur place
  document.querySelectorAll('svg[data-cal]').forEach((el) => { const [seed, color, crown] = el.dataset.cal.split(','); el.outerHTML = calavera(k, seed, color, { cls: el.getAttribute('class'), crown: crown === '1' }); });
}
export const cycleLook = () => setTheme(LOOKS[(LOOKS.indexOf(look()) + 1) % LOOKS.length][0]);
export const themeLabel = () => 'Style : ' + look()[1];
export const lookPicker = () => `<div class="lk" role="group" aria-label="Style">${LOOKS.map(([k, n]) => `<button type="button" data-look="${k}" aria-pressed="${k === look()[0]}">${calavera(k, 7, '#ffffff', { cls: 'skull', crown: true, fixed: true })}<b>${n}</b></button>`).join('')}</div>`;
export function bindLooks(root) {
  root.querySelectorAll('.lk').forEach((el) => { el.onclick = (e) => {
    const b = e.target.closest('[data-look]'); if (!b) return;
    setTheme(b.dataset.look); el.querySelectorAll('[data-look]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }; });
}
// Pétales qui tombent sur l'écran du gagnant
export const petals = () => `<div class="petals" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37 + 4) % 100}%;animation-delay:${((i * 53) % 40) / 10}s;animation-duration:${4 + (i % 5) * .7}s;--k:${i % 4}"></i>`).join('')}</div>`;
// Nouvel écran : les animations d'arrivée ne jouent qu'à ce moment, pas à chaque mise à jour
let calm = 0;
export function isNew() { const r = document.documentElement; r.dataset.new = '1'; clearTimeout(calm); calm = setTimeout(() => { delete r.dataset.new; }, 1200); }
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
