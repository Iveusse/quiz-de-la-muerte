// Cycle de vie d'un jeu. Tout ce qu'un jeu démarre passe par ici, pour pouvoir l'arrêter proprement et ouvrir l'autre.
const stops = [];
export const onStop = (f) => { stops.push(f); };
export const every = (f, ms) => { const t = setInterval(f, ms); onStop(() => clearInterval(t)); };
export const listen = (el, ev, f) => { el.addEventListener(ev, f); onStop(() => el.removeEventListener(ev, f)); };
export const stopAll = () => { stops.splice(0).forEach((f) => f()); };

export const GAMES = { quiz: 'Quiz', bac: 'Petit bac' };
export const otherGame = (g) => (g === 'quiz' ? 'bac' : 'quiz');
// Rempli par main.js : nav.swap(jeu, { role: 'host' | 'table' | 'player', code, crew })
export const nav = {};
// Joueurs transmis à l'autre jeu : ils gardent leur place, leur couleur et leur tête
export const crewOf = (players) => players.map(({ id, name, seed, color, joined, seen }) => ({ id, name, seed, color, joined, seen }));
export const gameTabs = (g, attr) => `<div class="gm" role="group" aria-label="Choix du jeu">${Object.entries(GAMES).map(([k, n]) => `<button type="button" ${attr}="${k}" aria-pressed="${k === g}">${n}</button>`).join('')}</div>`;
