import { esc } from '../common.js';
// Réactions aux réponses des autres, pendant la vérification. Émojis d'avant 2018, pour que les vieilles télés les affichent.
export const EMOJIS = ['😂', '🤡', '💩', '🤮', '🤦', '🤥', '🐔', '🙈', '🔥', '👏'];
export const RX_MAX = 40; // par joueur et par thème
// Ajoute les réactions d'un joueur. Rend celles qui comptent : cible connue, pas soi-même, émoji de la liste.
export function addReactions(grid, k, from, l, left) {
  const ok = [];
  for (const x of Array.isArray(l) ? l.slice(0, 12) : []) {
    const [to, e] = Array.isArray(x) ? x : [], c = Object.prototype.hasOwnProperty.call(grid, to) ? grid[to][k] : null;
    if (!c || to === from || !Number.isInteger(e) || !EMOJIS[e] || ok.length >= left) continue;
    c.rx = c.rx || {}; c.rx[e] = (c.rx[e] || 0) + 1; ok.push([to, e]);
  }
  return ok;
}
export const total = (rx) => Object.values(rx || {}).reduce((a, b) => a + b, 0);
// Les plus reçues d'abord
export const chips = (rx, max = 4) => Object.entries(rx || {}).sort((a, b) => b[1] - a[1]).slice(0, max).map(([e, n]) => `<em>${EMOJIS[e] || ''}${n > 1 ? `<u>${n}</u>` : ''}</em>`).join('');
// L'émoji jaillit de la réponse visée, avec le nom de celui qui chambre
export function burst(el, e, name) {
  if (!el || !EMOJIS[e] || document.querySelectorAll('.boom').length > 24) return;
  const r = el.getBoundingClientRect(), b = document.createElement('div');
  b.className = 'boom'; b.innerHTML = `<i>${EMOJIS[e]}</i>${name ? `<b>${esc(name)}</b>` : ''}`;
  b.style.left = r.left + r.width * (0.3 + Math.random() * 0.5) + 'px'; b.style.top = Math.min(innerHeight * .74, Math.max(innerHeight * .24, r.top + r.height / 2)) + 'px'; // toujours visible, même si la réponse est plus bas
  b.style.setProperty('--x', Math.round(Math.random() * 80 - 40) + 'px'); b.style.setProperty('--r', Math.round(Math.random() * 50 - 25) + 'deg');
  document.body.append(b); setTimeout(() => b.remove(), 1700);
}
