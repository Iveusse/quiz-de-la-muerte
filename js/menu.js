import { esc, creature, lookPicker, bindLooks, saveMe } from './common.js';
import { GAMES, ofGame, nav, onStop, stopAll } from './life.js';
import { qrSvg, share, siteUrl } from './invite.js';
import { openReport } from './report.js';
import { setSound, soundOn, unlock } from './sound.js';
import { RULES } from './regles.js';
import { device, installed, showInstall } from './install.js';
import { COFFEE, JEUX } from './config.js';

export const others = () => window.open(JEUX, '_blank', 'noopener');
export const coffee = () => window.open(COFFEE, '_blank', 'noopener');

// Fenêtre plein écran, fermée d'elle-même si on change de jeu
export function sheet(title, html) {
  document.querySelector('.mn')?.remove();
  const el = document.createElement('div'); el.className = 'mn'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="mnb"><header><h2>${title}</h2><button type="button" class="ib" data-x aria-label="Fermer"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>${html}</div>`;
  document.body.append(el);
  const key = (e) => { if (e.key === 'Escape') close(); }, close = () => { el.remove(); removeEventListener('keydown', key, true); };
  addEventListener('keydown', key, true); onStop(close);
  el.querySelector('[data-x]').onclick = close; el.querySelector('[data-x]').focus({ preventScroll: true });
  return { el, close };
}
function confirm(title, text, yes, run) {
  const s = sheet(title, `<p>${text}</p><div class="sp"></div><button type="button" class="go" data-yes>${yes}</button><button type="button" data-no>Annuler</button>`);
  s.el.querySelector('[data-yes]').onclick = () => { s.close(); run(); }; s.el.querySelector('[data-no]').onclick = s.close;
}
export function showRules(game) {
  const list = (k) => `<dl>${RULES[k].list.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  const all = game && game !== 'salon' ? [game] : ['salon', ...Object.keys(GAMES)];
  sheet(all.length > 1 ? 'Les règles' : 'Règles ' + ofGame(game), all.map((k) => `${all.length > 1 ? `<h3>${k === 'salon' ? 'Le salon' : GAMES[k]}</h3>` : ''}${RULES[k].short ? `<p>${RULES[k].short}</p>` : ''}${list(k)}`).join(''));
}
export function addTv(code) {
  sheet('Ajouter une télé', `<ol class="stp"><li>Sur la télé ou l'ordinateur relié à la télé, ouvre<b>${esc(siteUrl().replace(/^https?:\/\//, ''))}</b></li><li>Choisis <b>Cet écran est la télé</b></li><li>Touche <b>Rejoindre un salon</b> et tape le code <strong>${esc(code)}</strong></li></ol><p>La télé prend le relais, personne ne rescanne. Les équipes et les points restent.</p><p>Si une partie est en cours, la télé se branche au retour au salon.</p>`);
}
export function invite(code) {
  const s = sheet('Inviter', `<div class="qrp">${qrSvg(code)}</div><p class="cen">Fais scanner ce QR code, ou donne le code <b class="ye">${esc(code)}</b>.</p><div class="sp"></div><button type="button" class="go" data-sh>Partager le lien</button>`);
  s.el.querySelector('[data-sh]').onclick = async (e) => { const t = await share(code); if (t) e.target.textContent = t; };
}
export function looks(sound) {
  const s = sheet('Style et son', `${lookPicker()}${sound ? '<button type="button" data-snd></button>' : '<p>Le son sort de l\'écran qui tient la partie : la télé, ou le téléphone qui a ouvert le salon.</p>'}`);
  bindLooks(s.el);
  const b = s.el.querySelector('[data-snd]'); if (!b) return;
  const paint = () => { b.textContent = `Son : ${soundOn() ? 'oui' : 'non'}`; }; paint(); b.onclick = () => { unlock(); setSound(!soundOn()); paint(); };
}
function profile(me, done) {
  const s = sheet('Ton nom et ta tête', `<form><label for="nm2">Prénom ou surnom, 12 lettres maxi</label><input id="nm2" maxlength="12" autocomplete="off" required value="${esc(me.name)}"><div class="face"><span></span><button type="button" data-re>Changer de tête</button></div><button class="go">C'est bon</button></form>`);
  let seed = me.seed; const paint = () => { s.el.querySelector('.face span').innerHTML = creature(seed, '#ffffff'); }; paint();
  s.el.querySelector('[data-re]').onclick = () => { seed = 1 + Math.floor(Math.random() * 1e6); paint(); };
  s.el.querySelector('form').onsubmit = (e) => { e.preventDefault(); const n = s.el.querySelector('#nm2').value.trim(); if (!n) return; me.name = n; me.seed = seed; saveMe(me); s.close(); done(); };
}
// c = { S, me, code, engine, send(t, x), hi(), teams() } : tout ce que le menu doit savoir de l'écran en cours
export function openMenu(c) {
  const { S, me, code, engine } = c, chef = S?.chef === me.id, salon = !S || S.game === 'salon', items = [];
  const add = (label, run, cls = '') => items.push([label, run, cls]);
  if (chef && !salon) add('Revenir au salon', () => (S.phase === 'podium' ? c.send('salon') : confirm('Revenir au salon ?', "La partie en cours s'arrête pour tout le monde, et ses points ne comptent pas.", 'Arrêter la partie', () => c.send('salon'))));
  if (chef && S.game === 'quiz' && S.mode === 'tv' && S.phase !== 'podium') add(S.ontv ? 'Question aussi sur les téléphones' : 'Question seulement sur la télé', () => c.send('ontv', { v: !S.ontv }));
  if (chef && S.game === 'imposteur' && ['word', 'clue', 'talk', 'vote'].includes(S.phase)) add('Annuler cette manche', () => confirm('Annuler la manche ?', "Un indice a trop parlé ? Le mot est dévoilé, personne ne marque, et une autre manche commence.", 'Annuler la manche', () => c.send('void')));
  if (chef && salon) add('Changer les équipes', () => c.teams());
  add("Inviter quelqu'un", () => invite(code));
  add('Voir les règles', () => showRules(S?.game), 'b');
  add('Style et son', () => looks(!!engine), 'b');
  add('Mon nom et ma tête', () => profile(me, c.hi), 'b');
  if (chef && S.players.length > 1) add('Donner la main à un autre', () => {
    const s = sheet('Donner la main', `<p>Qui choisit les jeux et passe à la suite ?</p><div class="tg">${S.players.filter((p) => p.id !== me.id).map((p) => `<button type="button" data-to="${esc(p.id)}">${creature(p.seed, p.color)}<span>${esc(p.name)}</span></button>`).join('')}</div>`);
    s.el.querySelectorAll('[data-to]').forEach((b) => { b.onclick = () => { s.close(); c.send('boss', { to: b.dataset.to }); }; });
  }, 'c');
  if (device() && !installed()) add("Installer l'appli", () => showInstall(), 'b');
  add('Un souci, une idée ?', openReport, 'c');
  add('Mes autres jeux', others, 'c');
  if (COFFEE) add('Offrez-moi un café', coffee, 'c');
  const s = sheet('Menu', `<div class="ml">${items.map(([l, , k], i) => `<button type="button" class="${k}" data-m="${i}">${l}</button>`).join('')}</div><div class="sp"></div><button type="button" class="qt1" data-q>Quitter le salon</button>`);
  s.el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { s.close(); items[+b.dataset.m][1](); }; });
  s.el.querySelector('[data-q]').onclick = () => { s.close(); confirm('Quitter le salon ?', engine ? "Le jeu tourne sur ton téléphone : si tu pars, tout le monde est arrêté. Tu pourras reprendre le salon depuis l'accueil." : 'Tu pourras revenir avec le code ' + esc(code) + '.', 'Quitter', () => {
    if (!engine) c.send('bye', { q: 1 });
    setTimeout(() => { stopAll(); nav.home(); }, engine ? 0 : 200);
  }); };
}
// Branche les boutons de la barre du haut
export function bindBar(root, ctx) {
  root.querySelectorAll('[data-out]').forEach((b) => { b.onclick = () => { stopAll(); nav.home(); }; });
  root.querySelectorAll('[data-menu]').forEach((b) => { b.onclick = () => openMenu(ctx()); });
  root.querySelectorAll('[data-rules]').forEach((b) => { b.onclick = () => showRules(b.dataset.rules || ctx().S?.game); });
}
