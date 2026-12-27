import { esc, pts, creature } from './common.js';
// Total du salon : les points et les victoires de chaque joueur, toutes parties et tous jeux confondus
export const newTally = () => ({ n: 0, p: {} });
export function addGame(t, players, winners) {
  t.n++;
  for (const { id, name, seed, color, score } of players) {
    const o = t.p[id] || { pts: 0, wins: 0, games: 0 };
    t.p[id] = { id, name, seed, color, pts: o.pts + score, wins: o.wins + (winners.includes(id) ? 1 : 0), games: o.games + 1 };
  }
  return t;
}
export function totals(t) {
  const l = Object.values(t.p).sort((a, b) => b.pts - a.pts || b.wins - a.wins);
  l.forEach((p, i) => { p.rank = i && p.pts === l[i - 1].pts && p.wins === l[i - 1].wins ? l[i - 1].rank : i + 1; });
  return l;
}
const wins = (n) => (n ? `${n} victoire${n > 1 ? 's' : ''}` : '');
const line = (p, me, short) => `<div class="${p.id === me ? 'meu' : ''}"><span>${p.rank}</span>${creature(p.seed, p.color)}<b>${esc(p.name)}</b><small>${short && p.wins ? p.wins + ' vict.' : wins(p.wins)}</small><strong>${pts(p.pts)}</strong></div>`;
const title = (n) => `Classement de la soirée, ${n} partie${n > 1 ? 's' : ''}`;
// Télé : écran entier, après le podium
export const totalScreen = (t) => { const l = totals(t); return `<h1>${title(t.n)}</h1><div class="tot ${l.length > 8 ? 'two' : ''}">${l.map((p) => line(p)).join('')}</div>`; };
// Téléphone : liste sous le résultat de la partie et dans le salon
export const totalList = (tot, me, min = 2) => (tot?.n >= min ? `<div class="tl"><p class="cy">${title(tot.n)}</p><div class="tot">${tot.l.map((p) => line(p, me, true)).join('')}</div></div>` : '');
