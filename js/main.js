import { $, skull } from './common.js';
import { startHost, savedGame } from './host.js';
import { startPlayer } from './player.js';

const app = $('#app'), code = new URLSearchParams(location.search).get('p');
if (/^\d{4}$/.test(code || '')) startPlayer(app, code);
else {
  const old = savedGame();
  document.body.className = 'home';
  app.innerHTML = `<main class="ph start">${skull()}<h1>Quiz de la muerte</h1>
    <button class="go" id="new">Animer sur cet écran</button><p>Pour la télé : le QR code s'affiche ici.</p>
    ${old ? `<button id="old">Reprendre la partie ${old.code}</button>` : ''}
    <form><label for="cd">Rejoindre avec un code</label><div><input id="cd" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required placeholder="0000"><button>Jouer</button></div></form></main>`;
  $('#new').onclick = () => startHost(app);
  if (old) $('#old').onclick = () => startHost(app, true);
  $('form').onsubmit = (e) => { e.preventDefault(); location.search = '?p=' + $('#cd').value; };
}
