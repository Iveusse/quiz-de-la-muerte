// Toute la base : questions écrites à la main (questions.js, plus.js) et séries (series*.js)
import { QUESTIONS } from '../questions.js';
import { YOUNG_QUESTIONS, YOUNG_BLUFFS, YOUNG_WHO } from '../jeunes.js';
import { PLUS } from './plus.js';
import { BLUFFS, WHO } from '../extras.js';
import { MORE_BLUFFS, MORE_YOUNG_BLUFFS, MORE_WHO, MORE_YOUNG_WHO } from './surprises.js';
import { S1 } from './series1.js';
import { S2 } from './series2.js';
import { S3 } from './series3.js';
import { FLAGS } from './drapeaux.js';
import { idOf } from '../rules.js';

const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Fausses dates : proches, mais jamais dans le futur, et d'autant plus écartées que c'est ancien
export function nearYears(y) {
  const age = 2026 - y, max = age < 60 ? 5 : age < 300 ? 11 : 40, out = new Set();
  while (out.size < 3) { const x = y + Math.round((Math.random() * 2 - 1) * max); if (x !== y && x < 2026) out.add(String(x)); }
  return [...out];
}
export function readSeries([theme, family, ask, text]) {
  const rows = [], pools = {};
  for (const line of text.trim().split('\n')) {
    const [head, group, list] = line.split('|');
    for (const cell of list.split('; ')) {
      const k = cell.lastIndexOf('='), answer = cell.slice(k + 1).trim();
      (pools[group] ||= new Set()).add(answer);
      rows.push({ level: Number(head[0]), young: head[1] === 'j' ? Number(head[0]) : head[1] === 'k' ? 3 : 0, group, answer, img: family === 'drapeaux' ? cell.slice(0, k).trim() : null, text: ask.replace('$', cell.slice(0, k).trim()).replace(/vient les /, 'viennent les ') });
    }
  }
  return rows.map((r) => {
    const wrong = family === 'années' ? nearYears(Number(r.answer)) : mix([...pools[r.group]].filter((a) => a !== r.answer)).slice(0, 3);
    return { young: r.young, q: [theme, r.level, r.text, [r.answer, ...wrong], '', family, r.img] };
  });
}
export const SERIES = [...S1, ...S2, ...S3, FLAGS].flatMap(readSeries);
const joined = (...lists) => { const done = new Set(); return lists.flat().filter((q) => !done.has(idOf(q)) && done.add(idOf(q))); };
export const ALL = joined(QUESTIONS, PLUS.map((p) => p.q), SERIES.map((s) => s.q));
export const YOUNG_ALL = joined(YOUNG_QUESTIONS, PLUS.filter((p) => p.young).map((p) => p.q), SERIES.filter((s) => s.young).map(({ young, q }) => [q[0], young, ...q.slice(2)]));
// Ce que tire le quiz, en mode normal et en mode jeunes
export const DECKS = [
  { q: ALL, bluff: [...BLUFFS, ...MORE_BLUFFS], who: [...WHO, ...MORE_WHO] },
  { q: YOUNG_ALL, bluff: [...YOUNG_BLUFFS, ...MORE_YOUNG_BLUFFS], who: [...YOUNG_WHO, ...MORE_YOUNG_WHO] },
];
