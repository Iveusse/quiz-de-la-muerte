// Règles pures, testées dans tests/rules.test.mjs
export const MAX_PLAYERS = 16, NB = 5, MAX_LEN = 40;
export const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
// Mode jeunes : sans K, Q, U, W, X, Y et Z, qui ont trop peu de mots
export const YOUNG_ALPHABET = [...'ABCDEFGHIJLMNOPRSTV'];

// Réponse valide : 500 points, plus jusqu'à 500 selon la rapidité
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
const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[’`´]/g, "'").trim();
const bare = (s) => plain(s).replace(/^(le |la |les |un |une |des |du |de la |de l'|l'|d')(?=\S)/, '');
// Deux réponses sont les mêmes sans tenir compte des accents, majuscules, articles, tirets et pluriels
export function same(s) {
  const k = bare(s).replace(/[^a-z0-9]/g, '');
  return k.length > 3 ? k.replace(/[sx]$/, '') : k;
}
// Première lettre, avec ou sans l'article. Pour une personne, celle du prénom ou du nom.
export function goodLetter(word, letter, person = false) {
  const l = letter.toLowerCase(), first = (s) => s.replace(/^[^a-z0-9]+/, '')[0];
  if (same(word).length < 2) return false;
  return first(plain(word)) === l || first(bare(word)) === l || (person && plain(word).split(/[^a-z0-9]+/).some((w) => w[0] === l));
}
// Verdict automatique d'un thème. words = { idJoueur: réponse } -> { idJoueur: 'ok' | 'dup' | 'letter' | 'empty' }
export function verdicts(words, letter, person) {
  const out = {}, n = {};
  for (const [id, w] of Object.entries(words)) {
    out[id] = !String(w || '').trim() ? 'empty' : goodLetter(w, letter, person) ? 'ok' : 'letter';
    if (out[id] === 'ok') n[same(w)] = (n[same(w)] || 0) + 1;
  }
  for (const [id, w] of Object.entries(words)) if (out[id] === 'ok' && n[same(w)] > 1) out[id] = 'dup';
  return out;
}
// Refusée si plus de la moitié des autres joueurs sont contre. L'auteur ne compte pas.
// Un mot reconnu demande un refus de plus, sans dépasser l'unanimité des autres.
export const needed = (others, known = false) => Math.min(Math.max(1, others), Math.floor(others / 2) + 1 + (known ? 1 : 0));
export const refused = (against, others, known = false) => others > 0 && against >= needed(others, known);

export function pickThemes(all, count, avoid, shuffle) {
  const old = new Set(avoid), l = shuffle(all);
  return [...l.filter((t) => !old.has(t)), ...l.filter((t) => old.has(t)).sort((a, b) => avoid.lastIndexOf(a) - avoid.lastIndexOf(b))].slice(0, count);
}
export function pickLetter(used, shuffle, young = false) {
  const all = young ? YOUNG_ALPHABET : ALPHABET, free = all.filter((l) => !used.includes(l));
  return shuffle(free.length ? free : all)[0];
}
// « 2 refus, 3 si le mot est reconnu »
export const needRule = (others) => { const a = needed(others), b = needed(others, true); return `${a} refus${b > a ? `, ${b} si le mot est reconnu` : ''}`; };
// Vols d'un thème. cells = { id: { st, pts, to? } } : le voleur prend les points de sa cible si le mot est valide.
// Plusieurs voleurs sur le même mot se partagent les points. Voler un voleur, ou une réponse à 0, ne rapporte rien.
export function settleSteals(cells) {
  const by = {};
  for (const [id, c] of Object.entries(cells)) if (c.st === 'steal') (by[c.to] = by[c.to] || []).push(id);
  for (const [to, thieves] of Object.entries(by)) {
    const t = cells[to], won = t?.st === 'ok';
    for (const id of thieves) { cells[id].st = won ? 'steal' : 'miss'; cells[id].pts = won ? Math.floor(t.pts / thieves.length / 5) * 5 : 0; }
    if (won) { t.st = 'stolen'; t.pts = 0; t.by = thieves; }
  }
  return cells;
}
