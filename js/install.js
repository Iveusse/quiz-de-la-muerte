import { store } from './common.js';
import { sheet } from './menu.js';
// Mettre le jeu sur l'écran d'accueil. Proposé à l'ouverture sur téléphone, sauf si c'est déjà fait, refusé, ou si on arrive par une invitation.
const KEY = 'qm-inst';
let ask = null, shown = false; // ask : la vraie fenêtre d'installation d'Android, quand le navigateur la propose
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; const b = document.querySelector('[data-inst]'); if (b) b.hidden = false; });
addEventListener('appinstalled', () => { store.set(KEY, 1); ask = null; document.querySelector('.mn [data-later]')?.click(); });
// En wifi local (tools/maison.mjs, sans https) : pas d'icône vers une adresse qui ne durera pas
export const installed = () => !isSecureContext || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export function device(ua = navigator.userAgent, touch = navigator.maxTouchPoints) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1), android = /Android/.test(ua);
  if (!ios && !android || /TV|Tizen|Web0S/i.test(ua)) return null;
  // Les navigateurs intégrés aux applis ne savent pas installer
  if (/Instagram|FBAN|FBAV|FB_IAB|Snapchat|musical_ly|TikTok|BytedanceWebview|LinkedInApp|; wv\)/i.test(ua)) return ios ? 'ios-appli' : 'android-appli';
  if (ios) return /CriOS|FxiOS|EdgiOS/.test(ua) ? 'ios-autre' : 'ios';
  return /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox/.test(ua) ? 'firefox' : 'android';
}
const share = '<svg class="shi" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M8 6.5 12 3l4 3.5M7 10H5v11h14V10h-2"/></svg>';
export const STEPS = {
  ios: [`Touche <b>Partager</b> ${share}. Si tu ne le vois pas, il est derrière les trois points <b>•••</b>.`, "Descends et choisis <b>Sur l'écran d'accueil</b>.", 'Touche <b>Ajouter</b>.'],
  'ios-autre': [`Touche <b>Partager</b> ${share}, en haut à côté de l'adresse ou dans le menu.`, "Choisis <b>Sur l'écran d'accueil</b>.", 'Touche <b>Ajouter</b>. Si tu ne trouves pas, ouvre le jeu dans Safari.'],
  'ios-appli': ["Tu es dans le navigateur d'une autre appli. Touche les trois points <b>•••</b>, puis <b>Ouvrir dans le navigateur</b>.", `Là, touche <b>Partager</b> ${share}, puis <b>Sur l'écran d'accueil</b>.`, 'Touche <b>Ajouter</b>.'],
  android: ['Touche les trois points <b>⋮</b> en haut à droite.', "Choisis <b>Ajouter à l'écran d'accueil</b> ou <b>Installer l'application</b>.", 'Confirme.'],
  samsung: ['Touche le menu <b>☰</b> en bas à droite.', "Choisis <b>Ajouter la page à</b>, puis <b>Écran d'accueil</b>.", 'Confirme.'],
  firefox: ['Touche les trois points <b>⋮</b>.', "Choisis <b>Installer</b> ou <b>Ajouter à l'écran d'accueil</b>.", 'Confirme.'],
  'android-appli': ["Tu es dans le navigateur d'une autre appli. Touche les trois points <b>⋮</b>, puis <b>Ouvrir dans Chrome</b> ou <b>dans le navigateur</b>.", "Là, touche <b>⋮</b>, puis <b>Ajouter à l'écran d'accueil</b>.", 'Confirme.'],
};
export function showInstall(auto = false) {
  const d = device() || 'android', s = sheet("Mets le jeu sur ton écran d'accueil", `<p>Il s'ouvre comme une vraie appli, en plein écran. C'est gratuit et ça ne prend pas de place.</p>
    <button type="button" class="go" data-inst ${ask ? '' : 'hidden'}>Installer maintenant</button>
    <ol class="ist">${STEPS[d].map((x) => `<li>${x}</li>`).join('')}</ol><div class="sp"></div>
    ${auto ? '<label class="ck1"><input type="checkbox" data-no><span>Ne plus afficher</span></label>' : ''}<button type="button" data-later>${auto ? 'Plus tard' : 'Fermer'}</button>`);
  const no = s.el.querySelector('[data-no]'); if (no) no.onchange = () => store.set(KEY, no.checked ? 1 : 0);
  s.el.querySelector('[data-later]').onclick = s.close;
  s.el.querySelector('[data-inst]').onclick = async () => { const a = ask; if (!a) return; ask = null; a.prompt(); const r = await a.userChoice.catch(() => null); if (r?.outcome === 'accepted') { store.set(KEY, 1); s.close(); } };
}
// Une fois par ouverture, tant que la case n'est pas cochée
export function offerInstall() { if (shown || installed() || !device() || store.get(KEY, 0)) return; shown = true; showInstall(true); }
