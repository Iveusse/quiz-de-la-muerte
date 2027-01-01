import { esc } from '../common.js';
// Morceaux communs à la télé et aux téléphones
const WORDS = { none: "Pas d'indice", out: 'Absent', said: '✓' };
// Les indices d'un joueur, dans l'ordre. now : c'est à lui.
export const clueText = (clues, id, now = false) => [...clues.filter((c) => c.id === id).map((c) => (c.st === 'ok' ? `<b>${esc(c.w)}</b>` : WORDS[c.st])), ...(now ? ['...'] : [])].join(', ');
// Une phrase pour dire comment la manche s'est finie. Texte brut, à passer dans esc().
export function outcome({ res, imp, guess, name }) {
  if (res.cancel === 'gone') return `${name(imp)} a quitté la manche. Elle est annulée.`;
  if (res.cancel === 'few') return 'Plus assez de joueurs. La manche est annulée.';
  if (res.cancel) return 'La manche est annulée, sans points.';
  if (!res.caught) return `${name(imp)} s'en sort sans se faire prendre !`;
  if (res.guessed) return `On a démasqué ${name(imp)}, qui trouve quand même le mot !`;
  return guess ? `On a démasqué ${name(imp)}, qui répond « ${guess} ». Raté !` : `On a démasqué ${name(imp)}, qui ne trouve pas le mot.`;
}
