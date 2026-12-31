// Règles pures, testées dans tests/rules.test.mjs
export const MAX_PLAYERS = 16;
// Même barème pour toutes les difficultés : 500 pour la bonne réponse, jusqu'à 500 de rapidité
export function score(ok, ms, durationMs) {
  if (!ok) return 0;
  const t = Math.min(Math.max(ms, 0), durationMs);
  return 500 + Math.round((500 * (1 - t / durationMs)) / 5) * 5;
}
export function ranking(players) {
  const l = players.slice().sort((a, b) => b.score - a.score || a.joined - b.joined);
  let rank = 0;
  return l.map((p, i) => { if (!i || p.score !== l[i - 1].score) rank = i + 1; return { ...p, rank }; });
}
// Ce qui identifie une question : son texte, plus l'image pour les drapeaux, qui ont tous le même texte
export const idOf = (q) => q[2] + (q[6] ? ' ' + q[6] : '');
// Du facile au difficile, thèmes équilibrés, questions jamais vues en priorité.
// seen : liste de textes, ou fonction (texte) => 0 si personne ne l'a vue, plus haut si elle est connue ou récente.
// Les séries (q[5], ex. les capitales) : au plus la moitié de la partie, et on évite deux fois la même famille.
export function pickQuestions(all, count, seen, shuffle) {
  const used = {}, fam = {}, out = [], old = typeof seen === 'function' ? null : new Set(seen), cap = Math.ceil(count / 2); let series = 0;
  const known = old ? (t) => (old.has(t) ? 1 : 0) : seen;
  const base = Math.floor(count / 3), extra = count % 3;
  const share = [base + (extra > 0), base + (extra > 1), base];
  share.forEach((want, k) => {
    const pool = shuffle(all.filter((q) => q[1] === k + 1)).map((q) => ({ q, v: known(idOf(q)) * 100 }));
    for (let i = 0; i < want && pool.length; i++) {
      const cost = ({ q, v }) => v + (used[q[0]] || 0) * 2 + (out.length && out[out.length - 1][0] === q[0] ? 1 : 0) + (q[5] ? (fam[q[5]] || 0) * 3 + (series >= cap ? 20 : 0) : 0);
      let b = 0, low = Infinity;
      pool.forEach((x, j) => { const c = cost(x); if (c < low) { low = c; b = j; } });
      const { q } = pool.splice(b, 1)[0];
      used[q[0]] = (used[q[0]] || 0) + 1; if (q[5]) { fam[q[5]] = (fam[q[5]] || 0) + 1; series++; } out.push(q);
    }
  });
  return out;
}
// La moins connue d'une liste, au hasard parmi les ex aequo
export function freshest(all, text, known, shuffle, n = 1) {
  return shuffle(all).map((x) => [known(text(x)), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
}

// Manches surprises : 5e, 15e... Qui de nous, 7e, 17e... duel, 10e, 20e... bluff, et le lecteur en 3e, 8e, 13e...
// aloud = false : pas de question lue à voix haute, pour jouer à distance
export function plannedKind(n, fun, active, aloud = true) {
  if (!fun || active < 3) return 'quiz';
  const i = n + 1;
  if (i % 10 === 5) return 'who';
  if (i % 10 === 7) return 'duel';
  if (i % 10 === 0) return 'bluff';
  return aloud && i % 5 === 3 ? 'reader' : 'quiz';
}
export const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(le |la |les |un |une |des |du |de la |de l'|l'|d'|en )/, '').replace(/[^a-z0-9]/g, '');
// Trop proche de la vérité pour servir de piège ?
export function tooClose(lie, truth) {
  const a = norm(lie), b = norm(truth);
  return !a || a === b || (a.length >= 5 && b.includes(a) && a.length > b.length * 0.6) || (b.length >= 4 && a.includes(b));
}
// Bluffs identiques fusionnés, vérité ajoutée, faux de secours s'il manque des choix
export function bluffOptions(lies, answers, shuffle) {
  const out = [{ label: answers[0], ok: true, by: [] }];
  for (const [id, text] of Object.entries(lies)) {
    const same = out.find((o) => norm(o.label) === norm(text));
    if (same) { if (!same.ok) same.by.push(id); } else out.push({ label: text, by: [id] });
  }
  for (const d of answers.slice(1)) if (out.length < 4 && !out.some((o) => norm(o.label) === norm(d))) out.push({ label: d, by: [] });
  return shuffle(out);
}
export const TRUTH_PTS = 750, TRAP_PTS = 250, WHO_PTS = 500, STEAL_PTS = 300;
// Coups bas : temps laissé pour s'en servir avant la suite. Plus long quand il vient d'être gagné, rien si on l'a laissé passer.
export const HIT_NEW_MS = 12000, HIT_KEPT_MS = 7000;
// Brume : le temps de lire la question, puis 5 vraies secondes de gêne. Jamais plus de 60 % du chrono.
export const FOG_MS = 5000;
export const fogMs = (chars, len) => Math.min(FOG_MS + (chars ? Math.min(5000, Math.max(2000, 1000 + chars * 50)) : 0), len > 0 ? len * 0.6 : Infinity);
export const hitWait = (p, fresh) => (!p.tok ? 0 : fresh ? HIT_NEW_MS : p.lazy ? 0 : HIT_KEPT_MS);
export function bluffScores(opts, votes) {
  const gain = {};
  for (const [id, i] of Object.entries(votes)) {
    const o = opts[i]; if (!o) continue;
    if (o.ok) gain[id] = (gain[id] || 0) + TRUTH_PTS;
    else for (const a of o.by) if (a !== id) gain[a] = (gain[a] || 0) + TRAP_PTS;
  }
  return gain;
}
// Ceux qui votent comme la majorité marquent. Un vote partout : pas de majorité, pas de points.
export function whoScores(votes) {
  const n = {}; for (const i of Object.values(votes)) n[i] = (n[i] || 0) + 1;
  const max = Math.max(0, ...Object.values(n)), top = max >= 2 ? Object.keys(n).filter((i) => n[i] === max).map(Number) : [], gain = {};
  for (const [id, i] of Object.entries(votes)) if (top.includes(i)) gain[id] = WHO_PTS;
  return { gain, top };
}
// Le lecteur ne répond pas : il gagne la moyenne des bonnes réponses, les erreurs ne comptent pas
export function readerScore(gains) {
  const g = gains.filter((x) => x > 0);
  return g.length ? Math.round(g.reduce((a, b) => a + b, 0) / g.length / 5) * 5 : 0;
}

// Duel : si je marque plus que mon duelliste, je prends les points qu'il a gagnés pendant la rafale.
// S'il a tout raté, je lui prends jusqu'à 300 points de son total. Plusieurs vainqueurs se partagent le butin.
export const DUEL_MIN = 300;
export function duelScores(picks, gains, totals) {
  const out = {}, o = (id) => (out[id] = out[id] || { won: 0, lost: 0 });
  for (const t of new Set(Object.values(picks))) {
    const win = Object.keys(picks).filter((id) => picks[id] === t && (gains[id] || 0) > (gains[t] || 0));
    const pot = gains[t] > 0 ? gains[t] : Math.min(DUEL_MIN, totals[t] || 0);
    if (!win.length || !pot) continue;
    const each = Math.floor(pot / win.length);
    for (const id of win) o(id).won += each;
    o(t).lost += each * win.length;
  }
  return out;
}
// Score d'équipe : les points s'additionnent. Une équipe plus petite est compensée (x1,5 à 2 contre 3)
export function teamTotals(players, nb) {
  const l = Array.from({ length: nb }, (_, i) => { const m = players.filter((p) => p.team === i); return { i, n: m.length, sum: m.reduce((a, p) => a + p.score, 0) }; }).filter((t) => t.n);
  const max = Math.max(1, ...l.map((t) => t.n));
  for (const t of l) { t.mult = max / t.n; t.score = Math.round(t.sum * t.mult); }
  l.sort((a, b) => b.score - a.score || a.i - b.i);
  l.forEach((t, k) => { t.rank = k && t.score === l[k - 1].score ? l[k - 1].rank : k + 1; });
  return l;
}

// La rafale du duel : 4 questions de 8 secondes, 250 points maxi chacune, donc 1 000 en tout comme une question normale
export const RUSH_N = 4, RUSH_MS = 8000;
export function rushScore(ok, ms) { return ok ? 100 + Math.round((150 * (1 - Math.min(Math.max(ms, 0), RUSH_MS) / RUSH_MS)) / 5) * 5 : 0; }
