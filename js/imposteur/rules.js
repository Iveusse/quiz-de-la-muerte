// Règles pures de l'imposteur, testées dans tests/imposteur.test.mjs
import { same } from '../bac/rules.js';
export const MIN_PLAYERS = 3, CLUE_LEN = 20;
// Imposteur non démasqué, mot deviné à la dernière chance, mot gardé secret par tous, bon vote
export const ESCAPE_PTS = 3000, GUESS_PTS = 2000, CAUGHT_PTS = 1000, VOTE_PTS = 1000;

// Deux tours d'indices, un seul à partir de 9 joueurs pour que la manche reste courte
export const toursFor = (n) => (n >= 9 ? 1 : 2);
// Au hasard, avec deux fois moins de chances pour ceux qui l'ont déjà été. Jamais exclu, sinon on le trouverait par élimination.
export function pickImpostor(ids, been, rnd = Math.random) {
  const w = ids.map((id) => (been[id] ? 1 : 2)); let x = rnd() * w.reduce((a, b) => a + b, 0);
  return ids.find((_, i) => (x -= w[i]) < 0) ?? ids[ids.length - 1];
}
// Ce qui cloche dans un indice tapé : '' si tout va bien. word = null pour l'imposteur :
// s'il tape le mot secret par hasard, le lui refuser lui donnerait la réponse.
export function clueProblem(text, word, clues) {
  const t = String(text || '').trim(), k = same(t);
  if (!k) return 'empty';
  if (/\s/.test(t.replace(/^(le|la|les|un|une|des|du|de la|de)\s+/i, ''))) return 'many';
  if (word && k === same(word)) return 'word';
  return clues.some((c) => c && same(c) === k) ? 'twice' : '';
}
export const PROBLEMS = { empty: 'Écris un mot.', many: 'Un seul mot, pas plus.', word: "C'est le mot secret, trouve autre chose.", twice: 'Cet indice a déjà été donné.' };
// Votes : { idVotant: idVisé }. Démasqué s'il a plus de voix que chacun des autres. Égalité : il s'en sort.
export function isCaught(votes, imp) {
  const n = {}; for (const to of Object.values(votes)) n[to] = (n[to] || 0) + 1;
  return !!n[imp] && Object.keys(n).every((id) => id === imp || n[id] < n[imp]);
}
// Dernière chance : une lettre fausse, en trop ou oubliée passe dans un mot de 5 lettres ou plus
export function isGuess(text, word) {
  const a = same(text), b = same(word);
  if (!a) return false;
  if (a === b) return true;
  if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
// Points de la manche, pour ceux qui l'ont jouée
export function roundScores(ids, imp, votes, caught, guessed) {
  const team = caught && !guessed ? CAUGHT_PTS : 0;
  return Object.fromEntries(ids.map((id) => [id, id === imp ? (caught ? (guessed ? GUESS_PTS : 0) : ESCAPE_PTS) : team + (votes[id] === imp ? VOTE_PTS : 0)]));
}
