import { esc, pts, creature, TEAMS } from './common.js';
// Petits morceaux d'écran communs au salon et aux jeux
const icon = (d) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
export const MENU = icon('M4 7h16M4 12h16M4 17h16'), BACK = icon('M15 5l-7 7 7 7'), HELP = icon('M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18v.4');
export const menuBtn = `<button type="button" class="ib" data-menu aria-label="Menu">${MENU}</button>`;
export const bar = (title, right = '') => `<header class="hb">${menuBtn}<b>${title}</b><span>${right}</span></header>`;
export const backBar = (title) => `<header class="hb"><button type="button" class="ib" data-back aria-label="Retour au salon">${BACK}</button><b>${title}</b><span></span></header>`;
export const helpBtn = `<button type="button" class="ib" data-rules aria-label="Règles">${HELP}</button>`;
export const dot = (p, teams) => (teams && TEAMS[p.team] ? `<i class="dot" style="background:${TEAMS[p.team].color}"></i>` : '');
const mult = (t) => (t.mult > 1 ? `<small>x${t.mult.toFixed(1).replace('.', ',').replace(',0', '')}</small>` : '');
export const teamBoard = (teams, tms) => (teams ? `<div class="tms">${tms.map((t) => `<div style="--c:${TEAMS[t.i].color}"><span>${t.rank}</span><b>${TEAMS[t.i].name}</b>${mult(t)}<strong>${pts(t.score)}</strong></div>`).join('')}</div>` : '');
export const teamPills = (teams, tms) => (teams ? `<span class="tp">${tms.map((t) => `<i style="--c:${TEAMS[t.i].color}">${TEAMS[t.i].name} <b>${pts(t.score)}</b></i>`).join('')}</span>` : '');
export const teamEnd = (tms, team) => { const w = tms.filter((t) => t.rank === 1); return w.length > 1 ? 'Égalité\u00a0!' : w[0].i === team ? 'Ton équipe gagne\u00a0!' : `Les ${TEAMS[w[0].i].name} gagnent\u00a0!`; };
export const face = (p, cls = '') => `<span class="fc ${cls}">${creature(p.seed, p.color)}<b>${esc(p.name)}</b></span>`;
// Bas d'écran entre deux étapes : celui qui commande passe à la suite, les autres se disent prêts
const waited = (S) => { const l = Object.keys(S.hold || {}).map((id) => S.players.find((x) => x.id === id)?.name).filter(Boolean); return l.length > 2 ? `${l.length} coups bas se préparent` : l.length ? `Coup bas de ${esc(l.join(' et '))} en vue` : 'Coup bas !'; };
// Le dernier coup bas joué, toujours visible, sinon ceux qu'on attend
const news = (S) => { const e = S.game === 'quiz' && !S.q?.duel && S.ev?.length ? esc(S.ev[S.ev.length - 1]) : S.want ? waited(S) : ''; return e ? `<p class="cen"><b>${e}</b></p>` : ''; };
export const foot = (S, p, boss, label) => `<div class="ft">${news(S)}<p class="nxl"><span data-next></span><span class="cy" data-rd></span></p>${S.free ? '' : '<div class="nb"><i></i></div>'}
  <div class="set">${boss ? `${S.free ? '' : `<button data-pause>${S.paused ? 'Reprendre' : 'Pause'}</button>`}<button class="go" data-go ${S.want ? 'disabled' : ''}>${S.want ? 'Ça arrive' : label}</button>` : `<button class="go" data-rdy ${p.r ? 'disabled' : ''}>${p.r ? 'On attend la suite' : 'Je suis prêt'}</button>`}</div></div>`;
export const endFoot = (S, boss) => (boss ? '<div class="ft"><div class="set"><button data-home>Autre jeu</button><button data-home="teams">Équipes</button></div><button class="go" data-go>On rejoue</button></div>'
  : `<div class="ft"><p class="cen"><b>${esc(S.players.find((x) => x.id === S.chef)?.name || 'Le chef')} choisit la suite...</b></p></div>`);
// Pas encore dans la partie : on cherche, ou c'est complet. Toujours une sortie.
export const waiting = (S, code, slow) => `<div class="mid"><h1>${S && S.players.length >= 16 ? 'Le salon est complet' : slow ? `Personne dans le salon ${esc(code)}` : 'On cherche le salon...'}</h1><p>${S && S.players.length >= 16 ? '16 joueurs, c\'est le maximum.' : slow ? "Vérifie le code. S'il est bon, le téléphone ou la télé qui tient le salon doit rester allumé sur le jeu." : 'Salon ' + esc(code)}</p></div><button type="button" data-out>Retour à l'accueil</button>`;
export const lostText = (S) => (S?.mode === 'table' ? `Le téléphone de ${S.players.find((x) => x.id === S.owner)?.name || 'celui qui a ouvert le salon'} ne répond plus. Le jeu doit y rester ouvert.` : 'La télé ne répond plus, on réessaie...');
// Drapeau à reconnaître : le code vient de l'hôte, on n'accepte que deux lettres
export const flagUrl = (c) => `vendor/drapeaux/${c}.svg`;
export const flag = (c) => (/^[a-z]{2}$/.test(c || '') ? `<div class="flag"><img src="${flagUrl(c)}" alt="Drapeau à reconnaître"></div>` : '');
