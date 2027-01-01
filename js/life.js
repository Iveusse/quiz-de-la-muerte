// Cycle de vie d'un jeu. Tout ce qu'un jeu démarre passe par ici, pour pouvoir l'arrêter proprement et ouvrir l'autre.
const stops = [];
export const onStop = (f) => { stops.push(f); };
export const every = (f, ms) => { const t = setInterval(f, ms); onStop(() => clearInterval(t)); };
export const listen = (el, ev, f) => { el.addEventListener(ev, f); onStop(() => el.removeEventListener(ev, f)); };
export const stopAll = () => { stops.splice(0).forEach((f) => f()); };

export const GAMES = { quiz: 'Quiz', bac: 'Petit bac', imposteur: "L'imposteur" };
// Le nom dans une phrase : « Lancer le quiz », « Règles de l'imposteur »
export const THE = { quiz: 'le quiz', bac: 'le petit bac', imposteur: "l'imposteur" };
export const ofGame = (g) => ('de ' + THE[g]).replace('de le ', 'du ');
// Nombre de joueurs qu'il faut pour lancer
export const NEEDS = { imposteur: 3 };
// Rempli par main.js :
// nav.swap(jeu ou 'salon', { role: 'host' | 'table' | 'player', code, crew, tally, salon }) et nav.home()
export const nav = {};
export const ALIVE_MS = 13000;
// Joueurs transmis du salon au jeu, et retour : ils gardent leur place, leur couleur, leur tête et leur équipe
export const crewOf = (players) => players.map(({ id, name, seed, color, joined, seen, team = -1 }) => ({ id, name, seed, color, joined, seen, team }));
// Celui qui commande : le joueur choisi, sinon celui dont le téléphone tient la partie, sinon le premier arrivé
export function chefOf(G) {
  const here = Object.values(G.players).filter((p) => Date.now() - p.seen < ALIVE_MS);
  return here.find((p) => p.id === G.boss) || (G.owner && G.players[G.owner]) || here.sort((a, b) => a.joined - b.joined)[0];
}
