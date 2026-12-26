import { $, skull, applyTheme, flipTheme, themeLabel } from './common.js';
import { startHost, savedGame } from './host.js';
import { startPlayer, startTable } from './player.js';

applyTheme();
const app = $('#app'), code = new URLSearchParams(location.search).get('p');
if (/^\d{4}$/.test(code || '')) startPlayer(app, code);
else {
  const old = savedGame();
  document.body.className = 'home';
  app.innerHTML = `<main class="ph start">${skull()}<h1>Quiz de la muerte</h1>
    <button class="go" id="new">Avec une télé</button><p>Cet écran pose les questions, les autres jouent au téléphone.</p>
    <button class="go" id="tab">Sans télé</button><p>Autour de la table : tu lances la partie et tu joues aussi.</p>
    ${old ? `<button id="old">Reprendre la partie ${old.code}</button>` : ''}
    <form><label for="cd">Rejoindre avec un code</label><div><input id="cd" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required placeholder="0000"><button>Jouer</button></div></form><button id="th">${themeLabel()}</button></main>`;
  $('#th').onclick = (e) => { flipTheme(); e.target.textContent = themeLabel(); };
  $('#new').onclick = () => startHost(app);
  $('#tab').onclick = () => startTable(app);
  if (old) $('#old').onclick = () => (old.mode === 'table' ? startTable : startHost)(app, true);
  $('form').onsubmit = (e) => { e.preventDefault(); location.search = '?p=' + $('#cd').value; };
}
