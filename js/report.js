import { rpc, LIVE } from './stats.js';
import { store } from './common.js';

// Signaler un problème ou proposer une idée. L'écran est envoyé en HTML : plus léger qu'une image, et on le réaffiche à l'identique.
export const probe = { get: null }; // rempli par le jeu en cours : jeu, code, état de la partie
const errors = [];
const note = (t) => { errors.push(new Date().toISOString().slice(11, 19) + ' ' + String(t).slice(0, 300)); if (errors.length > 10) errors.shift(); };
addEventListener('error', (e) => note(`${e.message} (${String(e.filename || '').split('/').pop()}:${e.lineno})`));
addEventListener('unhandledrejection', (e) => note('Promesse : ' + (e.reason?.message || e.reason)));

function screenHtml() {
  const app = document.querySelector('#app'), copy = app.cloneNode(true), from = app.querySelectorAll('input, select'), to = copy.querySelectorAll('input, select');
  // Ce qui est tapé ou choisi n'est pas dans le HTML : on l'y remet
  from.forEach((el, i) => { if (el.tagName === 'INPUT') to[i].setAttribute('value', el.value); else to[i].querySelectorAll('option').forEach((o, j) => { if (j === el.selectedIndex) o.setAttribute('selected', ''); else o.remove(); }); });
  return copy.innerHTML.slice(0, 80000);
}
function details() {
  const g = probe.get?.() || {};
  const d = {
    joueur: store.get('qm-me', null)?.name || '', page: document.body.className, theme: document.documentElement.dataset.theme,
    style: document.querySelector('link[data-game][media=all]')?.dataset.game || 'quiz', taille: [innerWidth, innerHeight, devicePixelRatio], defilement: Math.round(scrollY),
    appareil: navigator.userAgent, langue: navigator.language, installe: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    en_ligne: navigator.onLine, version: document.lastModified, heure: new Date().toISOString(), erreurs: errors, ...g,
  };
  if (JSON.stringify(d).length > 38000) delete d.etat;
  return d;
}
export function openReport() {
  if (document.querySelector('.rep')) return;
  const infos = details(), ecran = screenHtml(); // pris avant d'ouvrir la fenêtre
  const el = document.createElement('div'); el.className = 'rep';
  el.innerHTML = `<form role="dialog" aria-modal="true" aria-label="Signaler ou proposer"><h2>Un souci, une idée ?</h2>
    <div class="gm" role="group" aria-label="Type de message"><button type="button" data-kind="probleme" aria-pressed="true">Un problème</button><button type="button" data-kind="idee" aria-pressed="false">Une idée</button></div>
    <label for="rp-t">Raconte en quelques mots</label><textarea id="rp-t" rows="4" maxlength="2000" placeholder="Que s'est-il passé ?"></textarea>
    <label for="rp-m">Ton email, si tu veux qu'on te réponde (facultatif)</label><input id="rp-m" type="email" maxlength="254" autocomplete="email" inputmode="email" placeholder="prenom@exemple.fr">
    <p class="hint1">Il ne sert qu'à te répondre et il est effacé au bout de 90 jours.</p>
    <label class="ck1"><input type="checkbox" id="rp-e" checked><span>Joindre mon écran, avec les prénoms et réponses affichés</span></label>
    <p class="hint1">Sont aussi envoyés : ton nom de joueur, ton type de téléphone et l'état de la partie.</p>
    <p class="err" role="status"></p>
    <div class="rb"><button type="button" data-close>Annuler</button><button class="go">Envoyer</button></div></form>`;
  document.body.append(el);
  const f = el.querySelector('form'), t = el.querySelector('textarea'), err = el.querySelector('.err'), send = el.querySelector('.go');
  let kind = 'probleme';
  const close = () => { el.remove(); removeEventListener('keydown', esc, true); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', esc, true);
  el.querySelector('[data-close]').onclick = close;
  el.onclick = (e) => { if (e.target === el && !t.value.trim()) close(); };
  el.querySelectorAll('[data-kind]').forEach((b) => { b.onclick = () => {
    kind = b.dataset.kind; el.querySelectorAll('[data-kind]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    t.placeholder = kind === 'idee' ? 'Ce serait bien si...' : "Que s'est-il passé ?"; el.querySelector('#rp-e').checked = kind !== 'idee'; err.textContent = '';
  }; });
  f.onsubmit = async (e) => {
    e.preventDefault(); const message = t.value.trim(), withScreen = el.querySelector('#rp-e').checked;
    if (!message && (kind === 'idee' || !withScreen)) { err.textContent = 'Écris au moins quelques mots.'; t.focus(); return; }
    const email = el.querySelector('#rp-m').value.trim(), contact = email ? { email } : {};
    send.disabled = true; send.textContent = 'Envoi...'; err.textContent = '';
    const { etat, ...rest } = infos;
    try {
      if (location.hostname !== LIVE) throw new Error('local');
      const r = await rpc('muerte_report', { genre: kind, message, infos: { ...(withScreen ? infos : rest), ...contact }, ecran: withScreen ? ecran : null }, false);
      if (!r.ok || (await r.json()) !== true) throw new Error(r.status);
      f.innerHTML = '<h2>Merci !</h2><p>C\'est bien envoyé.</p><div class="rb"><button type="button" class="go">Retour au jeu</button></div>';
      f.querySelector('button').onclick = close; setTimeout(close, 4000);
    } catch { send.disabled = false; send.textContent = 'Réessayer'; err.textContent = "L'envoi n'est pas passé. Ton texte est gardé, vérifie la connexion."; }
  };
}
// Petit onglet sur le bord de l'écran, présent dans tous les écrans du téléphone
export function reportTab() {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'rtab'; b.textContent = 'Un souci ?';
  b.setAttribute('aria-label', 'Signaler un problème ou proposer une idée'); b.onclick = openReport; document.body.append(b);
}
