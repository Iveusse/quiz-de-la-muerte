import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { store, pts, skull } from './common.js';

// Compteurs : un numéro au hasard par navigateur, et les parties lancées et finies. Jamais de nom ni de réponse.
// Rien n'est compté en local ou pendant les tests, et le jeu continue si l'envoi échoue.
export const LIVE = 'iveusse.github.io';
const uuid = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
export const rpc = (name, body, keepalive = true) => fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, { method: 'POST', keepalive, headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const count = (name, body) => { if (location.hostname === LIVE) rpc(name, body).catch(() => {}); };

export function countVisit() {
  const v = store.get('qm-visitor', null) || uuid();
  store.set('qm-visitor', v); count('muerte_visit', { v });
}
export function countGame(G, game, players, done = false) {
  if (!done || !G.gid) G.gid = uuid();
  count('muerte_game', { g: G.gid, jeu: game, joueurs: Math.min(16, Math.max(1, players)), fini: done });
}
// Page des chiffres : ?stats dans l'adresse
export async function showStats(app) {
  document.body.className = 'home';
  const page = (body) => { app.innerHTML = `<main class="ph start">${skull()}<h1>Les chiffres</h1>${body}<button id="back">Retour aux jeux</button></main>`; app.querySelector('#back').onclick = () => { location.href = location.pathname; }; };
  page('<p>Chargement...</p>');
  try {
    const r = await rpc('muerte_stats', {}); if (!r.ok) throw new Error(r.status);
    const s = await r.json(), n = (x) => pts(Number(x) || 0);
    const box = (big, name, rows) => `<section class="nb1"><strong>${n(big)}</strong><b>${name}</b>${rows.map(([k, v]) => `<div><span>${k}</span><span>${v}</span></div>`).join('')}</section>`;
    page(box(s.visiteurs, s.visiteurs > 1 ? 'visiteurs différents' : 'visiteur différent', [["Aujourd'hui", n(s.visiteurs_jour)], ['Sur 7 jours', n(s.visiteurs_7j)]])
      + box(s.finies, s.finies > 1 ? 'parties jouées' : 'partie jouée', [["Aujourd'hui", n(s.finies_jour)], ['Sur 7 jours', n(s.finies_7j)], ['Quiz', n(s.quiz)], ['Petit bac', n(s.bac)], ...(s.imposteur === undefined ? [] : [["L'imposteur", n(s.imposteur)]]), ['Lancées sans être finies', n(s.lancees - s.finies)], ['Joueurs par partie', s.joueurs_moyenne ? String(s.joueurs_moyenne).replace('.', ',') : '0']])
      + '<p>Compté depuis le 27 décembre 2026.</p>');
  } catch { page('<p>Impossible de lire les chiffres. Vérifie la connexion et réessaie.</p>'); }
}
