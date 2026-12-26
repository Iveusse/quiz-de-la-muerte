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
