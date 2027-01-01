import { heard } from '../vu.js';
import { qrSvg } from '../invite.js';
import { openRoom } from '../net.js';
import { pace } from '../pace.js';
import { MAX_PLAYERS } from '../rules.js';
import { themesOf } from '../bac/themes.js';
import { pickThemes, NB } from '../bac/rules.js';
import { esc, pts, COLORS, TEAMS, store, shuffle, creature, skull, stayAwake, cycleLook, themeLabel } from '../common.js';
import { every, listen, onStop, stopAll, nav, crewOf, chefOf, GAMES, THE, NEEDS, ALIVE_MS } from '../life.js';
import { newTally, totals } from '../tally.js';
import { sfx, unlock, setSound, soundOn } from '../sound.js';
import { deal, canJoin, level, smallest, trade } from './teams.js';
import { OPTS, loadSet, saveSet, mix, about } from './settings.js';

// Le salon : on y entre, on choisit le jeu, les réglages et les équipes, puis on lance. On y revient après chaque partie.
const SAVE = 'qm-salon', GONE_MS = 60000;
let G, room, app, local = null, online = false, lastTick = 0, swapped = 0, given = null;

const fresh = (g) => g && Date.now() - g.savedAt < 3 * 3600e3 && Object.keys(g.players).length ? g : null;
export const savedGame = () => fresh(store.get(SAVE, null));

// table = { id, onState, onStatus } sans télé : ce moteur tourne sur le téléphone de celui qui ouvre le salon.
// from = { code, crew, tally, salon } quand on revient d'un jeu, ou quand une télé prend le relais
export function startHost(root, resume, table = null, from = null) {
  app = root; local = table; online = false; lastTick = Date.now(); swapped = from ? Date.now() : 0; given = null; unlock(); stayAwake();
  if (!local) document.body.className = 'host';
  G = (resume && savedGame()) || { code: from?.code || String(Math.floor(1000 + Math.random() * 9000)), phase: 'lobby', players: {}, order: 0, teams: 0, how: 'hasard', pick: Object.hasOwn(GAMES, store.get('last-game', 'quiz')) ? store.get('last-game', 'quiz') : 'quiz', set: loadSet(), boss: null, last: null };
  if (from) {
    Object.assign(G, from.salon);
    for (const c of from.crew) { G.players[c.id] = { ...c }; G.order = Math.max(G.order, c.joined); }
    if (!G.set.next.length) mix(G.set);
  }
  G.tally = from?.tally || G.tally || newTally();
  settle();
  G.asks = {}; G.mode = local ? 'table' : 'tv'; G.owner = local ? local.id : null;
  room = openRoom(G.code, { onMsg, onStatus: (s) => { online = s; if (s) push(); draw(); if (local) local.onStatus(s); },
    // La télé à qui on a confié le salon a pris la main : ce téléphone redevient un simple joueur
    onState: local ? (s) => { if (given && s?.took === given) { const code = G.code; store.set(SAVE, null); nav.swap('salon', { role: 'player', code }); } } : undefined });
  onStop(() => { out.stop(); room.close(); });
  every(tick, 500);
  every(out.beat, 500);
  save();
  if (local) return { code: G.code, send: onMsg, push };
  listen(app, 'click', onClick);
  draw();
}
const save = () => { G.savedAt = Date.now(); store.set(SAVE, G); };
const list = () => Object.values(G.players).sort((a, b) => a.joined - b.joined);
const isHere = (p) => Date.now() - p.seen < ALIVE_MS;
const alive = () => list().filter(isHere);
const chef = () => chefOf(G);
const changed = () => { save(); draw(); soon(); };
const settle = () => { if (G.teams && G.how === 'hasard') level(list(), G.teams); };

function onMsg(m) {
  if (!m || typeof m.id !== 'string' || m.id.length > 40) return;
  if (m.t === 'tv') { if (local) give(m.id); return; }
  if (m.t === 'vu') return heard(m.id, m.s); // ce qu'il a déjà vu
  let p = G.players[m.id];
  if (m.t === 'hi') {
    const isNew = !p;
    if (isNew) {
      if (list().length >= MAX_PLAYERS) return;
      const taken = new Set(list().map((x) => x.color));
      p = G.players[m.id] = { id: m.id, name: '', seed: 1, color: COLORS.find((c) => !taken.has(c)) || COLORS[0], joined: ++G.order, seen: 0, team: -1 };
      settle(); sfx.join();
    }
    const back = !isHere(p), name = String(m.name || '').trim().slice(0, 12) || 'Anonyme', seed = Math.abs(Math.floor(Number(m.seed))) || 1;
    const diff = p.name !== name || p.seed !== seed;
    p.name = name; p.seed = seed; p.seen = Date.now();
    if (isNew || back || diff || Date.now() - swapped < 10000) changed();
    return;
  }
  if (!p) return;
  if (m.t === 'bye') { if (m.q) { delete G.players[m.id]; settle(); } else p.seen = 0; return changed(); }
  p.seen = Date.now();
  const l = list(), n = G.teams, free = n && G.how === 'joueurs';
  if (m.t === 'team' && free && canJoin(l, n, m.id, m.i)) { p.team = m.i; delete G.asks[m.id]; sfx.answer(); return changed(); }
  // Équipe pleine : on propose un échange, l'autre accepte ou non
  if (m.t === 'ask' && free && G.players[m.to] && G.players[m.to].team !== p.team && p.team >= 0) { G.asks[m.id] = m.to; return changed(); }
  if (m.t === 'reply' && G.asks[m.to] === m.id) { delete G.asks[m.to]; if (m.ok && G.teams) { trade(l, m.id, m.to); sfx.answer(); } return changed(); }
  if (chef()?.id !== m.id) return;
  if (m.t === 'set' && OPTS[m.k]?.includes(m.v)) { G.set[m.k] = m.v; if (m.k === 'young') { G.set.next = []; mix(G.set); } saveSet(G.set); }
  else if (m.t === 'mix') mix(G.set);
  else if (m.t === 'theme' && Number.isInteger(m.i) && m.i >= 0 && m.i < NB) {
    if (m.v && (!themesOf(G.set.young).includes(m.v) || G.set.next.includes(m.v))) return;
    G.set.next = G.set.next.map((t, j) => (j === m.i ? m.v || pickThemes(themesOf(G.set.young).filter((x) => !G.set.next.includes(x)), 1, [], shuffle)[0] : t));
  } else if (m.t === 'pick' && Object.hasOwn(GAMES, m.g)) { G.pick = m.g; store.set('last-game', m.g); }
  else if (m.t === 'teams' && [0, 2, 3, 4].includes(m.v)) { G.teams = m.v; G.asks = {}; if (G.how === 'hasard') deal(l, m.v, shuffle); else for (const x of l) x.team = -1; }
  else if (m.t === 'how' && ['hasard', 'joueurs'].includes(m.v)) { G.how = m.v; G.asks = {}; settle(); }
  else if (m.t === 'deal' && n) { G.asks = {}; deal(l, n, shuffle); sfx.start(); }
  else if (m.t === 'move' && n && canJoin(l, n, m.who, m.i)) G.players[m.who].team = m.i;
  else if (m.t === 'trade' && n) trade(l, m.a, m.b);
  else if (m.t === 'boss' && G.players[m.to]) G.boss = m.to;
  else if (m.t === 'go') return launch();
  else return;
  changed();
}
function launch() {
  const crew = alive(); if (crew.length < (NEEDS[G.pick] || 1)) return;
  // Moins de joueurs que d'équipes : une équipe vide n'a pas de sens
  const teams = Math.min(G.teams, crew.length) < 2 ? 0 : Math.min(G.teams, crew.length);
  store.set(SAVE, null); // la suite est sauvegardée par le jeu
  nav.swap(G.pick, { role: local ? 'table' : 'host', code: G.code, crew: level(crewOf(crew), teams), teams, tally: G.tally, salon: keep() });
}
const keep = () => ({ teams: G.teams, how: G.how, pick: G.pick, set: G.set, boss: G.boss, last: G.last });
// Une télé demande à afficher ce salon : on lui confie tout, elle devient l'écran qui tient la partie
function give(id) {
  given = id;
  room.send('state', { game: 'salon', give: id, code: G.code, crew: crewOf(list()).map((p) => ({ ...p, seen: isHere(p) ? 1 : 0 })), tally: G.tally, salon: { ...keep(), boss: chef()?.id || null } });
}
export const takeOver = (s, id) => { nav.swap('salon', { role: 'host', code: s.code, crew: s.crew.map((p) => ({ ...p, seen: p.seen ? Date.now() : 0 })), tally: s.tally, salon: { ...s.salon, took: id } }); };

function tick() {
  const now = Date.now(), gap = now - lastTick; lastTick = now;
  // Page mise en veille (partage du lien, appel...) : on ne compte pas ce temps comme une absence des joueurs
  if (gap > 3500) for (const p of list()) if (p.seen) p.seen += gap;
  const gone = list().filter((p) => p.id !== G.owner && now - p.seen > GONE_MS && now - swapped > GONE_MS);
  if (gone.length) { gone.forEach((p) => delete G.players[p.id]); settle(); changed(); }
  const k = list().map(isHere).join() + chef()?.id; if (k !== tick.k) { tick.k = k; changed(); }
}
function state() {
  const c = chef();
  return { game: 'salon', phase: 'lobby', mode: G.mode, owner: G.owner, took: G.took || null, chef: c ? c.id : null, teams: G.teams, how: G.how, pick: G.pick, set: G.set, asks: G.asks, last: G.last,
    tot: G.tally.n ? { n: G.tally.n, l: totals(G.tally) } : null,
    players: list().map((p) => ({ id: p.id, name: p.name, seed: p.seed, color: p.color, team: p.team, off: !isHere(p) })) };
}
const out = pace(() => { const s = state(); room.send('state', s); if (local) local.onState(s); }, () => { if (local) local.onState(state()); });
const push = () => out.now(), soon = () => out.soon();

function onClick(e) {
  const b = e.target.closest('[data-do]'); if (!b) return;
  unlock();
  if (b.dataset.do === 'sound') setSound(!soundOn());
  if (b.dataset.do === 'look') cycleLook();
  if (b.dataset.do === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
  if (b.dataset.do === 'quit') { stopAll(); return nav.home(); }
  draw();
}
const chip = (p) => `<div class="pl ${isHere(p) ? '' : 'off'}">${creature(p.seed, p.color)}<div><b>${esc(p.name)}</b>${G.tally.n ? `<small>${pts(G.tally.p[p.id]?.pts || 0)} pts</small>` : ''}</div></div>`;
function draw() {
  if (local) return;
  const ps = list(), c = chef(), wait = ps.filter((p) => !(p.team >= 0));
  app.innerHTML = `<main class="tv sal"><header><div class="ttl">${ps.length ? skull() : ''}<h1>Jeux de la muerte</h1></div><b>Salon ${G.code}</b></header>
    <div class="sl"><div class="qr">${qrSvg(G.code)}<p>Scanne pour entrer</p></div><div class="slr">
      ${!ps.length ? skull() + '<h2>On attend du monde...</h2><p class="big">Le premier arrivé choisit le jeu depuis son téléphone.</p>'
    : G.teams ? `<div class="tcs n${G.teams}">${TEAMS.slice(0, G.teams).map((t, i) => `<section style="--c:${t.color}"><h2>${t.name}</h2><div>${ps.filter((p) => p.team === i).map(chip).join('')}</div></section>`).join('')}</div>${wait.length ? `<p class="cy">Sans équipe : ${wait.map((p) => esc(p.name)).join(', ')}</p>` : ''}`
      : `<div class="pls">${ps.map(chip).join('')}</div>`}
      ${c ? `<p class="big"><b>${esc(c.name)}</b> choisit le jeu. Pour l'instant : <b class="ye">${GAMES[G.pick]}</b>, ${about(G.pick, G.set)}</p>` : ''}
      ${G.last ? `<p class="cy">Dernière partie, ${THE[G.last.game]} : ${esc(G.last.who)}</p>` : ''}</div></div>
    <footer class="tvf"><button data-do="sound">Son : ${soundOn() ? 'oui' : 'non'}</button><button data-do="look">${themeLabel()}</button><button data-do="full">Plein écran</button><button data-do="quit">Quitter</button></footer></main>${online ? '' : '<div class="net">Connexion en cours...</div>'}`;
}
