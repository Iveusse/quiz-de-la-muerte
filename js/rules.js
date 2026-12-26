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
// Du facile au difficile, thèmes équilibrés, questions jamais vues en priorité
export function pickQuestions(all, count, seen, shuffle) {
  const used = {}, out = [], old = new Set(seen), last = [];
  const base = Math.floor(count / 3), extra = count % 3;
  const share = [base + (extra > 0), base + (extra > 1), base];
  share.forEach((want, k) => {
    let pool = shuffle(all.filter((q) => q[1] === k + 1));
    pool = [...pool.filter((q) => !old.has(q[2])), ...pool.filter((q) => old.has(q[2]))];
    for (let i = 0; i < want && pool.length; i++) {
      const cost = (q) => (old.has(q[2]) ? 100 : 0) + (used[q[0]] || 0) * 2 + (last[last.length - 1] === q[0] ? 1 : 0);
      let b = 0;
      pool.forEach((q, j) => { if (cost(q) < cost(pool[b])) b = j; });
      const q = pool.splice(b, 1)[0];
      used[q[0]] = (used[q[0]] || 0) + 1; last.push(q[0]); out.push(q);
    }
  });
  return out;
}

// Manches surprises : 5e, 15e... Qui de nous, 10e, 20e... bluff, et le lecteur en 3e, 8e, 13e...
export function plannedKind(n, fun, active) {
  if (!fun || active < 3) return 'quiz';
  const i = n + 1;
  if (i % 10 === 5) return 'who';
  if (i % 10 === 0) return 'bluff';
  return i % 5 === 3 ? 'reader' : 'quiz';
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
