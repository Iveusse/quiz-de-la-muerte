import { store } from './common.js';
// Ce que chacun a déjà vu. Chaque appareil retient les questions passées à l'écran, sous forme de marques de 3 caractères,
// et les donne au salon en arrivant. Celui qui tient la partie évite alors ce que les joueurs présents connaissent déjà.
const KEY = 'qm-vu', MAX = 2400, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function mark(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = (h ^ (h >>> 15)) >>> 0;
  return ABC[h & 63] + ABC[(h >>> 6) & 63] + ABC[(h >>> 12) & 63];
}
const split = (s) => (typeof s === 'string' && s.length <= MAX * 3 ? s.match(/[\w-]{3}/g) || [] : []);
let mine = null;
// Première fois : on reprend l'ancienne mémoire, qui gardait les textes entiers
function load() {
  if (mine) return mine;
  const s = store.get(KEY, null);
  mine = s !== null ? split(s) : ['qm-seen', 'qm-seen-j', 'qm-bluff', 'qm-bluff-j', 'qm-who', 'qm-who-j'].flatMap((k) => store.get(k, [])).map(mark);
  return mine;
}
export function saw(...texts) {
  const l = load(), last = texts.map(mark).filter((m) => l[l.length - 1] !== m); if (!last.length) return;
  const now = new Set(last); mine = [...l.filter((m) => !now.has(m)), ...now].slice(-MAX);
  store.set(KEY, mine.join(''));
}
export const mineText = () => load().join('');
// Mémoires reçues des autres joueurs, gardées le temps du salon
const others = new Map();
export function heard(id, s) { const l = split(s); if (l.length && (others.has(id) || others.size < 40)) others.set(id, new Map(l.map((m, i) => [m, (i + 1) / l.length]))); }
// 0 = personne ici ne l'a vue. Sinon, d'autant plus haut que beaucoup l'ont vue, et récemment.
export function seenBy(ids) {
  const l = load(), maps = [new Map(l.map((m, i) => [m, (i + 1) / l.length])), ...ids.map((id) => others.get(id)).filter(Boolean)];
  return (text) => { const m = mark(text); let n = 0; for (const x of maps) if (x.has(m)) n += 1 + x.get(m); return n; };
}
