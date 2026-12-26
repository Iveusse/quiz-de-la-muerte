export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pts = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const LETTERS = ['A', 'B', 'C', 'D'];
export const LEVELS = ['', 'Facile', 'Moyen', 'Difficile'];
export const COLORS = ['#ff6b6b', '#4dd8ff', '#ffd23f', '#7dea7a', '#c9a6ff', '#ff9de0', '#ffa552', '#5fe3c4', '#ffffff', '#9db4ff', '#d8e85a', '#ff8f70', '#8fd0a8', '#e0b0a0', '#b8c4d8', '#f0d9a0'];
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
// Petite créature symétrique, toujours la même pour une graine donnée
export function creature(seed, color) {
  let x = (Number(seed) * 2654435761) >>> 0 || 1, d = '';
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) {
    const on = rnd() < 0.55;
    if (r === 2 && c === 2) continue;
    if (on || (c >= 2 && r >= 1 && r <= 4)) for (const k of new Set([c, 6 - c])) d += `M${k} ${r}h1v1h-1z`;
  }
  return `<svg class="crea" aria-hidden="true" viewBox="0 0 7 7" shape-rendering="crispEdges"><path d="${d}" fill="${/^#[0-9a-f]{6}$/i.test(color) ? color : '#ffffff'}"/></svg>`;
}
const SK = ['..#######..', '.#########.', '###########', '##..###..##', '##..###..##', '#####.#####', '.####.####.', '..#######..', '..#.#.#.#..', '..#.#.#.#..'];
export const skull = () => `<svg class="skull" aria-hidden="true" viewBox="0 0 11 10" shape-rendering="crispEdges"><path fill="#fff" d="${SK.map((l, y) => [...l].map((c, i) => (c === '#' ? `M${i} ${y}h1v1h-1z` : '')).join('')).join('')}"/></svg>`;
let lock = null;
export async function stayAwake() {
  const ask = async () => { try { lock = await navigator.wakeLock.request('screen'); } catch {} };
  await ask();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ask(); });
}
