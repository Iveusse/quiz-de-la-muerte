import { $, skull, store, applyTheme, lookPicker, bindLooks } from './common.js';
import { stopAll, nav, gameTabs } from './life.js';
import { countVisit, showStats } from './stats.js';
import { openReport, reportTab } from './report.js';
import { scan } from './scan.js';
import * as quizHost from './host.js';
import * as quizPlayer from './player.js';
import * as bacHost from './bac/host.js';
import * as bacPlayer from './bac/player.js';

const MODS = { quiz: { ...quizHost, ...quizPlayer }, bac: { ...bacHost, ...bacPlayer } };
const TEXT = { quiz: 'Cet écran pose les questions, les autres répondent au téléphone.', bac: 'Cet écran donne la lettre et les thèmes, les autres écrivent au téléphone.' };
const app = $('#app'), code = new URLSearchParams(location.search).get('p');
applyTheme();
countVisit();
reportTab();
// Chaque jeu a sa feuille de style, une seule est active à la fois
const dress = (game) => document.querySelectorAll('link[data-game]').forEach((l) => { l.media = l.dataset.game === game ? 'all' : 'not all'; });

// Change de jeu sur place : le salon, les joueurs, le son et le plein écran restent
nav.swap = (game, { role, code, crew, tally }) => {
  if (!MODS[game]) return;
  stopAll(); dress(game); store.set('last-game', game);
  const m = MODS[game];
  if (role === 'player') m.startPlayer(app, code, true);
  else if (role === 'table') m.startTable(app, false, { code, crew, tally });
  else m.startHost(app, false, null, { code, crew, tally });
};
function open(game, start) { dress(game); store.set('last-game', game); start(MODS[game]); }

// Le code reste dans l'adresse, pour revenir dans la partie si la page se recharge
function join(c) { history.replaceState(null, '', '?p=' + c); open('quiz', (m) => m.startPlayer(app, c)); }

function home(game) {
  const saved = Object.entries(MODS).map(([k, m]) => [k, m.savedGame()]).filter((x) => x[1]);
  dress('quiz'); document.body.className = 'home';
  app.innerHTML = `<main class="ph start">${skull()}<h1>Jeux de la muerte</h1>${gameTabs(game, 'data-pick')}
    <button class="go" id="new">Avec une télé</button><p>${TEXT[game]}</p>
    <button class="go" id="tab">Sans télé</button><p>Autour de la table : tu lances la partie et tu joues aussi.</p>
    ${saved.map(([k, g]) => `<button data-old="${k}">Reprendre le ${k === 'quiz' ? 'quiz' : 'petit bac'} (${g.code})</button>`).join('')}
    <form><label for="cd">Rejoindre une partie</label><button type="button" id="sc">Scanner le QR code</button><div><input id="cd" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required placeholder="ou le code" aria-label="Code à 4 chiffres"><button>Jouer</button></div></form>${lookPicker()}<button id="rp">Signaler un problème, proposer une idée</button></main>`;
  $('#rp').onclick = openReport;
  bindLooks(app);
  app.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => home(b.dataset.pick); });
  $('#new').onclick = () => open(game, (m) => m.startHost(app));
  $('#tab').onclick = () => open(game, (m) => m.startTable(app));
  saved.forEach(([k, g]) => { $(`[data-old=${k}]`).onclick = () => open(k, (m) => (g.mode === 'table' ? m.startTable : m.startHost)(app, true)); });
  $('#sc').onclick = () => scan(join);
  $('form').onsubmit = (e) => { e.preventDefault(); join($('#cd').value); };
}
// Le code ne dit pas à quel jeu on joue : si ce n'est pas le bon, le téléphone bascule tout seul
if (new URLSearchParams(location.search).has('stats')) showStats(app);
else if (/^\d{4}$/.test(code || '')) open('quiz', (m) => m.startPlayer(app, code));
else home(store.get('last-game', 'quiz') === 'bac' ? 'bac' : 'quiz');
