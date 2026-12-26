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
const title = (n) => `Total du salon, ${n} parties`;
// Télé : écran entier, après le podium
export const totalScreen = (t) => { const l = totals(t); return `<h1>${title(t.n)}</h1><div class="tot ${l.length > 8 ? 'two' : ''}">${l.map((p) => line(p)).join('')}</div>`; };
// Téléphone : liste sous le résultat, à partir de la deuxième partie
export const totalList = (tot, me) => (tot?.n > 1 ? `<div class="tl"><p class="cy">${title(tot.n)}</p><div class="tot">${tot.l.map((p) => line(p, me, true)).join('')}</div></div>` : '');
// Salon : rappel du total entre deux parties
export const totalNote = (tot, me) => { const p = tot?.n && tot.l.find((x) => x.id === me); return p ? `<p class="cen tn">Total du salon : <b class="ye">${pts(p.pts)} points</b>, ${p.rank === 1 ? 'tu es en tête' : `tu es ${p.rank}e`}</p>` : ''; };
