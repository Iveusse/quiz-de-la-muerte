import { $, skull, store, applyTheme } from './common.js';
import { stopAll, nav } from './life.js';
import { countVisit, showStats } from './stats.js';
import { openReport } from './report.js';
import { showRules, looks, coffee, others } from './menu.js';
import { COFFEE } from './config.js';
import { scan } from './scan.js';
import { offerInstall } from './install.js';
import { joinTv } from './salon/tv.js';
import * as salonHost from './salon/host.js';
import * as salonPlayer from './salon/player.js';
import * as quizHost from './host.js';
import * as quizPlayer from './player.js';
import * as bacHost from './bac/host.js';
import * as bacPlayer from './bac/player.js';
import * as impHost from './imposteur/host.js';
import * as impPlayer from './imposteur/player.js';

const MODS = { salon: { ...salonHost, ...salonPlayer }, quiz: { ...quizHost, ...quizPlayer }, bac: { ...bacHost, ...bacPlayer }, imposteur: { ...impHost, ...impPlayer } };
const app = $('#app'), params = new URLSearchParams(location.search), code = params.get('p');
applyTheme();
countVisit();
// Chaque jeu a sa feuille de style, une seule est active à la fois. Le salon et l'imposteur prennent celle du quiz.
const dress = (game) => document.querySelectorAll('link[data-game]').forEach((l) => { l.media = l.dataset.game === (game === 'bac' ? 'bac' : 'quiz') ? 'all' : 'not all'; });

// Passe du salon à un jeu et retour, sur place : le code, les joueurs, le son et le plein écran restent
nav.swap = (game, { role, code, ...from }) => {
  const m = Object.hasOwn(MODS, game) && MODS[game]; if (!m) return;
  stopAll(); dress(game); scrollTo(0, 0);
  if (role === 'player') m.startPlayer(app, code, true);
  else if (role === 'table') m.startTable(app, false, { code, ...from });
  else m.startHost(app, false, null, { code, ...from });
};
nav.home = () => { history.replaceState(null, '', location.pathname); home(); };
const open = (game, start) => { stopAll(); dress(game); start(MODS[game]); };
// Le code reste dans l'adresse, pour revenir dans la partie si la page se recharge
const join = (c) => { history.replaceState(null, '', '?p=' + c); open('salon', (m) => m.startPlayer(app, c)); };

// Grand écran sans tactile : sans doute la télé ou l'ordinateur branché dessus
let tv = innerWidth >= 960 && !navigator.maxTouchPoints;
const top = '<header class="hb' + (COFFEE ? ' c4' : '') + '"><button type="button" class="tx" id="ru">Règles</button><button type="button" class="tx" id="lk">Style</button><button type="button" class="tx" id="rp">Un souci ?</button>' + (COFFEE ? '<button type="button" class="tx" id="cf">Un café ?</button>' : '') + '</header>';
function home() {
  const saved = Object.entries(MODS).map(([k, m]) => [k, m.savedGame()]).filter((x) => x[1]).sort((a, b) => b[1].savedAt - a[1].savedAt)[0];
  dress('quiz'); document.body.className = 'home';
  app.innerHTML = `<main class="ph start">${top}<div class="sp"></div><div class="hero">${skull()}<h1>Jeux de <span>la muerte</span></h1></div><p>À plusieurs, chacun sur son téléphone</p><div class="sp"></div>
    <div class="gm" role="group" aria-label="Cet écran est"><button type="button" data-tvm="" aria-pressed="${!tv}">Je joue ici</button><button type="button" data-tvm="1" aria-pressed="${tv}">Cet écran est la télé</button></div>
    <button class="go" id="new">Ouvrir un salon</button><button id="join">Rejoindre un salon</button>${saved ? `<button id="old">Reprendre le salon ${saved[1].code}</button>` : ''}<button type="button" class="tx" id="oj">Mes autres jeux</button></main>`;
  tools();
  app.querySelectorAll('[data-tvm]').forEach((b) => { b.onclick = () => { tv = !!b.dataset.tvm; home(); }; });
  $('#new').onclick = () => { if (tv) document.documentElement.requestFullscreen?.().catch(() => {}); open('salon', (m) => (tv ? m.startHost(app) : m.startTable(app))); };
  $('#join').onclick = joinPage; $('#oj').onclick = others;
  if (saved) $('#old').onclick = () => open(saved[0], (m) => (saved[1].mode === 'table' ? m.startTable : m.startHost)(app, true));
}
const tools = () => { $('#ru').onclick = () => showRules(); $('#lk').onclick = () => looks(true); $('#rp').onclick = openReport; if (COFFEE) $('#cf').onclick = coffee; };
function joinPage() {
  app.innerHTML = `<main class="ph start">${top}<div class="sp"></div><h1>${tv ? 'Brancher la télé' : 'Rejoindre un salon'}</h1>${tv ? '<p>Tape le code du salon ouvert sur le téléphone. Cet écran prend le relais.</p>' : '<button class="go" id="sc">Scanner le QR code</button>'}
    <form><label for="cd">${tv ? 'Code du salon' : 'Ou le code à 4 chiffres'}</label><div><input id="cd" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off" placeholder="4887"><button ${tv ? 'class="go"' : ''}>Entrer</button></div></form><div class="sp"></div><button id="bk">Retour</button></main>`;
  tools(); $('#bk').onclick = home;
  if (!tv) $('#sc').onclick = () => scan(join);
  $('form').onsubmit = (e) => { e.preventDefault(); const c = $('#cd').value; if (!tv) return join(c); document.documentElement.requestFullscreen?.().catch(() => {}); stopAll(); joinTv(app, c); };
}
if (params.has('stats')) showStats(app);
else if (/^\d{4}$/.test(code || '')) join(code);
else { home(); offerInstall(); }
