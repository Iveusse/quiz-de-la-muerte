import { store, shuffle } from '../common.js';
import { themesOf } from '../bac/themes.js';
import { pickThemes, NB } from '../bac/rules.js';
// Réglages de tous les jeux, gardés sur l'appareil qui tient le salon. qtv : avec une télé, la question n'est que sur la télé
export const OPTS = { young: [false, true], free: [false, true], count: [10, 20, 30], secs: [10, 15, 20, 30], fun: [true, false], aloud: [true, false], qtv: [false, true], rounds: [3, 5, 8, 10], bsecs: [45, 60, 90, 120], irounds: [3, 5, 8], oral: [true, false] };
const BASE = { young: false, free: false, count: 20, secs: 20, fun: true, aloud: true, qtv: false, rounds: 5, bsecs: 60, irounds: 5, oral: true };
export function loadSet() {
  const old = store.get('qm-set', {}), s = {};
  for (const k in BASE) s[k] = OPTS[k].includes(old[k]) ? old[k] : BASE[k];
  s.next = []; mix(s); return s;
}
export function saveSet({ next, ...s }) { store.set('qm-set', s); }
const seen = (s) => store.get(s.young ? 'pb-seen-j' : 'pb-seen', []);
export function mix(s) { s.next = pickThemes(themesOf(s.young), NB, [...seen(s), ...s.next], shuffle); }
export const isFree = (s) => !!(s.young && s.free);
export const about = (g, s) => g === 'imposteur' ? `${s.irounds} manches, ${s.oral ? 'à voix haute' : 'au clavier'}, ${s.young ? '8-20 ans' : 'adultes'}${isFree(s) ? ', sans chrono' : ''}` : `${g === 'quiz' ? `${s.count} questions` : `${s.rounds} manches`}, ${s.young ? '8-20 ans' : 'adultes'}, ${isFree(s) ? 'sans chrono' : `${g === 'quiz' ? s.secs : s.bsecs} s`}`;
