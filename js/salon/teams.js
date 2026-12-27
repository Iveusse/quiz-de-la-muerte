// Équipes du salon, valables pour tous les jeux. Règles pures, testées dans tests/salon.test.mjs.
// Chaque joueur porte p.team : 0 à n - 1, ou -1 s'il n'a pas encore choisi. Jamais plus d'un joueur d'écart.
export const sizes = (l, n) => { const s = Array(n).fill(0); for (const p of l) if (p.team >= 0 && p.team < n) s[p.team]++; return s; };
export const smallest = (l, n) => { const s = sizes(l, n); return s.indexOf(Math.min(...s)); };
export function deal(l, n, shuffle) { for (const p of l) p.team = -1; if (n) for (const p of shuffle(l)) p.team = smallest(l, n); }
// Peut-on aller dans l'équipe i, sachant que tout le monde devra tenir dans des équipes équilibrées ?
export function canJoin(l, n, id, i) {
  if (!Number.isInteger(i) || i < 0 || i >= n) return false;
  const s = sizes(l.filter((p) => p.id !== id), n), low = Math.floor(l.length / n), extra = l.length % n;
  s[i]++;
  return s.every((x) => x <= low + (extra ? 1 : 0)) && s.filter((x) => x > low).length <= extra;
}
// Place ceux qui n'ont pas d'équipe, puis rééquilibre en déplaçant les derniers arrivés
export function level(l, n) {
  if (!n) { for (const p of l) p.team = -1; return l; }
  const byAge = l.slice().sort((a, b) => a.joined - b.joined);
  for (const p of byAge) if (!(p.team >= 0 && p.team < n)) p.team = smallest(l, n);
  for (;;) {
    const s = sizes(l, n), max = Math.max(...s), min = Math.min(...s); if (max - min < 2) return l;
    byAge.filter((p) => p.team === s.indexOf(max)).pop().team = s.indexOf(min);
  }
}
export function trade(l, a, b) {
  const x = l.find((p) => p.id === a), y = l.find((p) => p.id === b);
  if (!x || !y || x.team === y.team) return false;
  [x.team, y.team] = [y.team, x.team]; return true;
}
