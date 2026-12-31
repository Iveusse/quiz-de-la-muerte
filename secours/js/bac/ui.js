export const plural = (n, a, b = a + 's') => `${n} ${n > 1 ? b : a}`;
export const STATUS = { ok: 'Valide', dup: 'Doublon', letter: 'Mauvaise lettre', empty: 'Rien', no: 'Refusée', steal: 'Vol', miss: 'Vol raté', stolen: 'Volé' };
// Avis du jeu sur une réponse qui a la bonne lettre et n'est pas un doublon
export const HINT = { yes: '✓ Mot reconnu', no: '? Mot inconnu', free: 'À vous de juger' };
// Lettre qui défile avant la manche
export function spin(el) { if (el) el.textContent = String.fromCharCode(65 + Math.floor(Math.random() * 26)); }
