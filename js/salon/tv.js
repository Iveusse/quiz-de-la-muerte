import { openRoom } from '../net.js';
import { esc, skull, stayAwake } from '../common.js';
import { every, onStop, stopAll, nav } from '../life.js';
import { takeOver } from './host.js';

// Télé ajoutée à un salon ouvert sur un téléphone : elle demande le relais, puis tient la partie à sa place
export function joinTv(app, code) {
  const id = 'tv' + Math.random().toString(36).slice(2, 12); let last = 0, busy = false, asked = 0;
  document.body.className = 'host'; stayAwake();
  const show = (t, p) => { app.innerHTML = `<main class="tv sal"><header><h1>Jeux de la muerte</h1><b>Salon ${esc(code)}</b></header><div class="mid">${skull()}<h2>${t}</h2><p class="big">${p}</p></div><footer class="tvf"><button>Quitter</button></footer></main>`; app.querySelector('button').onclick = () => { stopAll(); nav.home(); }; };
  show('On cherche le salon...', 'Le téléphone qui l\'a ouvert doit rester allumé sur le jeu.');
  const room = openRoom(code, { onState: (s) => {
    last = Date.now(); busy = s.game !== 'salon' || s.mode === 'tv';
    if (s.give === id) return takeOver(s, id);
    if (s.mode === 'tv') show('Ce salon a déjà une télé', 'Quitte le salon sur l\'autre écran, ou ouvre un nouveau salon ici.');
    else if (s.game !== 'salon') show('Partie en cours', 'La télé se branche toute seule dès le retour au salon.');
  }, onStatus: (ok) => { if (ok) ask(); } });
  const ask = () => { asked = Date.now(); room.send('msg', { t: 'tv', id }); };
  onStop(() => room.close());
  every(() => { if (!busy || Date.now() - asked > 6000) ask(); if (last && Date.now() - last > 12000) { last = 0; show('Le salon ne répond plus', 'On continue d\'essayer.'); } }, 1500);
}
