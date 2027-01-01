import { saw, heard, seenBy } from '../vu.js';
import { openRoom } from '../net.js';
import { pace } from '../pace.js';
import { ranking, freshest, teamTotals, MAX_PLAYERS } from '../rules.js';
import { MIN_PLAYERS, CLUE_LEN, toursFor, pickImpostor, clueProblem, isCaught, isGuess, roundScores } from './rules.js';
import { wordsOf, keyOf } from './mots.js';
import { esc, pts, COLORS, store, shuffle, creature, petals, stayAwake, TEAMS } from '../common.js';
import { every, listen, onStop, nav, crewOf, chefOf, ALIVE_MS } from '../life.js';
import { teamPills, dot } from '../ui.js';
import { level, smallest } from '../salon/teams.js';
import { isFree } from '../salon/settings.js';
import { countGame } from '../stats.js';
import { newTally, addGame, totals, totalScreen } from '../tally.js';
import { sfx, unlock } from '../sound.js';
import { clueText, outcome } from './ui.js';

// Étapes d'une manche : word (chacun lit son mot), clue (un indice chacun son tour), talk, vote, guess (dernière chance), reveal
const SAVE = 'im-game', BOARD_MS = 10000, GRACE_MS = 1500, REVEAL_MS = 30000;
const LEN = { word: 20000, clue: 30000, talk: 60000, vote: 30000, guess: 20000 }, TIMED = Object.keys(LEN);
const AWAY_MS = 25000; // absence au-delà de laquelle la manche est annulée, si elle ne peut plus se jouer
let G, room, app, online = false, lastSecond = -1, allIn = 0, local = null, lastTick = Date.now(), swapped = 0;

export const savedGame = () => { const g = store.get(SAVE, null); return g && g.salon && Date.now() - g.savedAt < 3 * 3600e3 && Object.keys(g.players).length ? g : null; };

// table = { id, onState, onSecret, onStatus } sans télé : ce moteur tourne sur le téléphone de celui qui a lancé la partie.
// from = { code, crew, teams, tally, salon } : le salon confie ses joueurs, ses équipes et ses réglages
export function startHost(root, resume, table = null, from = null) {
  app = root; local = table; online = false; lastSecond = -1; allIn = 0; lastTick = Date.now(); swapped = from ? Date.now() : 0; unlock(); stayAwake();
  if (!local) document.body.className = 'host';
  const old = !from && resume && savedGame();
  G = old || { code: from.code, phase: 'ready', players: {}, order: 0, n: 0, k: -1, ids: [], clues: [], votes: {}, ready: {}, been: {}, used: [], imp: null, word: null, res: null, guess: null, teams: from.teams, tally: from.tally, salon: from.salon };
  if (from) {
    const s = G.salon.set; Object.assign(G, { rounds: s.irounds, oral: s.oral, young: s.young, free: isFree(s) });
    for (const c of from.crew) { G.players[c.id] = { ...c, ...blank() }; G.order = Math.max(G.order, c.joined); }
  }
  G.boss = G.salon.boss; G.mode = local ? 'table' : 'tv'; G.owner = local ? local.id : null;
  if (old && TIMED.includes(G.phase)) G.startedAt = Date.now();
  if (old && G.phase === 'reveal') G.nextAt = Date.now() + REVEAL_MS;
  room = openRoom(G.code, { onMsg, onStatus: (s) => { online = s; if (s) push(); draw(); if (local) local.onStatus(s); } });
  onStop(() => { out.stop(); room.close(); });
  every(tick, 100);
  every(out.beat, 500);
  if (from) { const t = setTimeout(start, 0); onStop(() => clearTimeout(t)); } // une fois le téléphone branché sur ce moteur
  if (local) return { code: G.code, send: onMsg, push };
  listen(app, 'click', onClick);
  listen(window, 'keydown', (e) => { if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); advance(); } });
  draw();
}

const list = () => Object.values(G.players);
const isHere = (p) => !!p && Date.now() - p.seen < ALIVE_MS;
const alive = () => list().filter(isHere);
const gone = (p) => !p || p.quit || (!!p.away && Date.now() - p.away > AWAY_MS);
function salon() {
  store.set(SAVE, null); // la suite est sauvegardée par le salon
  nav.swap('salon', { role: local ? 'table' : 'host', code: G.code, crew: crewOf(alive()), tally: G.tally, salon: { ...G.salon, boss: G.boss } });
}
const chef = () => chefOf(G);
const tms = () => (G.teams ? teamTotals(list(), G.teams) : []);
const free = () => !!(G.young && G.free);
const dur = () => LEN[G.phase] || 0;
const voided = () => !!G.res?.cancel;
const last = () => !voided() && G.k + 1 >= G.rounds;
const tours = () => toursFor(G.ids.length);
const speaker = () => (G.phase === 'clue' ? G.ids[G.clues.length % G.ids.length] : null);
const nameOf = (id) => G.players[id]?.name || '?';
// Qui doit agir dans l'étape en cours, et l'a-t-il fait ?
const actors = () => (G.phase === 'guess' ? [G.imp] : G.phase === 'clue' ? [speaker()] : G.ids).map((id) => G.players[id]).filter(isHere);
const acted = (p) => (G.phase === 'vote' ? !!G.votes[p.id] : G.phase === 'guess' ? G.guess !== null : G.phase === 'clue' ? false : !!G.ready[p.id]);

function onMsg(m) {
  if (!m || typeof m.id !== 'string' || m.id.length > 40) return;
  if (m.t === 'vu') return heard(m.id, m.s); // ce qu'il a déjà vu
  let p = G.players[m.id];
  if (m.t === 'hi') {
    if (!p) {
      if (list().length >= MAX_PLAYERS) return;
      const taken = new Set(list().map((x) => x.color));
      p = G.players[m.id] = { id: m.id, name: '', seed: 1, color: COLORS.find((c) => !taken.has(c)) || COLORS[0], ...blank(), joined: ++G.order, seen: 0, team: -1 };
      if (G.teams) p.team = smallest(list(), G.teams);
      sfx.join();
    }
    const back = !isHere(p), name = String(m.name || '').trim().slice(0, 12) || 'Anonyme', seed = Math.abs(Math.floor(Number(m.seed))) || 1;
    const changed = p.name !== name || p.seed !== seed;
    p.name = name; p.seed = seed; p.seen = Date.now(); p.quit = false;
    if (back || changed) { draw(); soon(); } else if (Date.now() - swapped < 10000) soon(); // après un changement de jeu, on répond tout de suite
    return;
  }
  if (!p) return;
  if (m.t === 'bye') {
    p.seen = 0; p.quit = !!m.q; if (m.q && G.phase === 'podium') delete G.players[m.id];
    draw(); soon();
    return;
  }
  p.seen = Date.now();
  const now = m.n === G.n, mine = G.ids.includes(m.id);
  // Chaque téléphone réclame son mot tant qu'il ne l'a pas. Rien de secret ne passe dans l'état commun.
  if (m.t === 'need') {
    if (!now || !mine || !G.word) return;
    const s = { n: G.n, word: m.id === G.imp ? null : G.word.w };
    if (local && m.id === local.id) local.onSecret(s); else room.tell(m.id, s, Number(m.c) > 3);
  } else if (m.t === 'rdy' && now && m.p === G.phase && ['word', 'talk', 'reveal'].includes(G.phase) && !G.ready[m.id] && (mine || G.phase === 'reveal')) {
    G.ready[m.id] = true; sfx.answer(); draw(); soon();
  } else if (m.t === 'clue' && now && speaker() === m.id && m.i === G.clues.length) {
    const w = String(m.w || '').trim().slice(0, CLUE_LEN);
    if (!G.oral && clueProblem(w, m.id === G.imp ? null : G.word.w, G.clues.map((c) => c.w))) return;
    sfx.answer(); addClue(G.oral ? { st: 'said', w: '' } : { st: 'ok', w });
  } else if (m.t === 'vote' && now && G.phase === 'vote' && mine && !G.votes[m.id] && m.to !== m.id && G.ids.includes(m.to)) {
    G.votes[m.id] = m.to; sfx.answer(); draw(); soon();
  } else if (m.t === 'guess' && now && G.phase === 'guess' && m.id === G.imp && G.guess === null) {
    G.guess = String(m.w || '').trim().slice(0, 40); settle();
  } else if (chef()?.id === m.id) {
    if (m.t === 'salon') salon();
    else if (m.t === 'boss' && G.players[m.to]) { G.boss = m.to; draw(); soon(); }
    else if (m.t === 'pause' && G.phase === 'reveal') ctl('pause');
    else if (m.t === 'void' && now && TIMED.includes(G.phase) && G.phase !== 'guess') cancel('chef');
    else if (m.t === 'go' && m.phase === G.phase && now && (G.phase !== 'clue' || m.i === G.clues.length)) advance();
  }
}
function advance() {
  if (G.phase === 'reveal') next();
  else if (free() && TIMED.includes(G.phase)) endPhase();
  else if (G.phase === 'podium') start(); // on rejoue, mêmes équipes et mêmes réglages
}
const blank = () => ({ score: 0, gain: 0, fled: 0, sharp: 0, framed: 0, oracle: 0, away: 0, quit: false });
function start() {
  const here = alive(); if (here.length < MIN_PLAYERS) return salon();
  for (const p of list()) if (!here.includes(p)) delete G.players[p.id];
  level(list(), G.teams);
  countGame(G, 'imposteur', here.length);
  for (const p of list()) Object.assign(p, blank());
  G.k = -1; G.res = null; G.been = {}; G.used = []; sfx.start(); next();
}
function next() {
  if (last()) return finish();
  const here = alive(); if (here.length < MIN_PLAYERS) return salon();
  if (!voided()) G.k++;
  G.n++; G.paused = false; G.ids = shuffle(here).map((p) => p.id); G.imp = pickImpostor(G.ids, G.been);
  const all = wordsOf(G.young), left = all.filter((x) => !G.used.includes(x.w));
  [G.word] = freshest(left.length ? left : all, keyOf, seenBy(G.ids), shuffle); G.used.push(G.word.w);
  G.clues = []; G.votes = {}; G.guess = null; G.res = null;
  for (const p of list()) p.gain = 0;
  sfx.question(); begin('word');
}
function begin(phase) { G.phase = phase; G.ready = {}; G.startedAt = Date.now(); allIn = 0; lastSecond = -1; commit(); }
// Au suivant. Ceux qui sont partis sont sautés.
function addClue(c) {
  if (c) G.clues.push({ id: speaker(), ...c });
  while (G.clues.length < G.ids.length * tours() && !isHere(G.players[G.ids[G.clues.length % G.ids.length]])) G.clues.push({ id: G.ids[G.clues.length % G.ids.length], st: 'out', w: '' });
  begin(G.clues.length < G.ids.length * tours() ? 'clue' : 'talk');
}
function endPhase() {
  if (G.phase === 'word') addClue();
  else if (G.phase === 'clue') addClue({ st: 'none', w: '' });
  else if (G.phase === 'talk') begin('vote');
  else if (G.phase === 'vote' && isCaught(G.votes, G.imp)) { sfx.hit(); begin('guess'); } else settle();
}
function settle() {
  const caught = isCaught(G.votes, G.imp), guessed = caught && isGuess(G.guess, G.word.w), gain = roundScores(G.ids, G.imp, G.votes, caught, guessed);
  G.res = { caught, guessed };
  for (const id of G.ids) { const p = G.players[id]; if (!p) continue; p.gain = gain[id]; p.score += gain[id]; if (id !== G.imp && G.votes[id] === G.imp) p.sharp++; if (id !== G.imp) p.framed += Object.values(G.votes).filter((to) => to === id).length; }
  const i = G.players[G.imp]; if (i) { if (!caught) i.fled++; if (guessed) i.oracle++; }
  show();
}
// Manche annulée : pas de points, et elle ne compte pas dans le nombre de manches
function cancel(why) { G.res = { cancel: why, caught: false, guessed: false }; show(); }
function show() {
  if (!voided()) G.been[G.imp] = true;
  saw(keyOf(G.word)); G.phase = 'reveal'; G.ready = {}; G.paused = false; G.nextAt = Date.now() + REVEAL_MS; sfx.reveal(); commit();
}
function finish() {
  const best = tms().filter((t) => t.rank === 1).map((t) => t.i);
  const won = G.teams ? list().filter((p) => best.includes(p.team)) : ranking(list()).filter((p) => p.rank === 1);
  countGame(G, 'imposteur', alive().length, true);
  addGame(G.tally, list(), won.map((p) => p.id));
  G.salon.last = { game: 'imposteur', who: won.length ? (G.teams ? best.map((i) => 'les ' + TEAMS[i].name).join(' et ') : won.map((p) => p.name).join(' et ')) + ((G.teams || won.length > 1) ? ' gagnent' : ' gagne') : '' };
  G.phase = 'podium'; G.board = false; G.boardAt = G.tally.n > 1 ? Date.now() + BOARD_MS : 0; sfx.win(); commit();
}
function commit() { G.savedAt = Date.now(); store.set(SAVE, G); draw(); push(); }

function tick() {
  const now = Date.now(), gap = now - lastTick; lastTick = now;
  // Page mise en veille (partage du lien, appel...) : on ne compte pas ce temps comme une absence des joueurs
  if (gap > 3000) for (const p of list()) { if (p.seen) p.seen += gap; if (p.away) p.away += gap; }
  for (const p of list()) { if (isHere(p)) p.away = 0; else if (!p.away) p.away = now; }
  if (G.phase === 'podium' && G.boardAt && now >= G.boardAt) { G.boardAt = 0; G.board = true; draw(); }
  if (TIMED.includes(G.phase)) {
    // Après le vote, tout est joué : on va au bout même si quelqu'un part
    if (['word', 'clue', 'talk'].includes(G.phase)) {
      if (gone(G.players[G.imp])) return cancel('gone');
      if (G.ids.filter((id) => !gone(G.players[id])).length < MIN_PLAYERS) return cancel('few');
      if (G.phase === 'clue' && !isHere(G.players[speaker()])) return addClue({ st: 'out', w: '' });
    }
    const left = dur() - (now - G.startedAt), here = actors();
    if (!here.length || !here.every(acted)) allIn = 0; else if (!allIn) allIn = now;
    if ((!free() && left <= -GRACE_MS) || (allIn && now - allIn > 700) || (G.phase === 'guess' && gone(G.players[G.imp]))) return endPhase();
    if (free()) return;
    const s = Math.max(0, Math.ceil(left / 1000));
    if (s !== lastSecond) { if (s <= 5 && s > 0) sfx.tick(); lastSecond = s; live(s); }
  } else if (G.phase === 'reveal' && !G.paused) {
    const here = alive(), all = here.length > 0 && here.every((p) => G.ready[p.id]);
    const bar = !local && app.querySelector('.nb i'); if (bar && !free()) bar.style.width = Math.max(0, ((G.nextAt - now) / REVEAL_MS) * 100) + '%';
    if ((!free() && now >= G.nextAt) || all) next(); else live(Math.ceil((G.nextAt - now) / 1000));
  }
}
function live(s) {
  if (local) return;
  const n = app.querySelector('[data-left]'); if (n && n.textContent !== String(s)) n.textContent = s;
  app.querySelectorAll('.bar i').forEach((b, i, all) => b.classList.toggle('on', i < Math.ceil(((s * 1000) / dur()) * all.length)));
}
function awards() {
  const by = (k) => list().sort((a, b) => b[k] - a[k])[0], out = [], times = (n) => `${n} fois`;
  const liar = by('fled'), eye = by('sharp'), poor = by('framed'), seer = by('oracle');
  if (G.teams) { const b = ranking(list())[0]; if (b) out.push(['Meilleur joueur', b.name, pts(b.score) + ' points']); }
  if (liar?.fled) out.push(['Meilleur menteur', liar.name, `pas vu pas pris, ${times(liar.fled)}`]);
  if (eye?.sharp) out.push(['Fin limier', eye.name, `${eye.sharp} bon${eye.sharp > 1 ? 's' : ''} vote${eye.sharp > 1 ? 's' : ''}`]);
  if (poor?.framed) out.push(['Bouc émissaire', poor.name, `${poor.framed} vote${poor.framed > 1 ? 's' : ''}`]);
  if (seer?.oracle) out.push(['Devin', seer.name, `mot trouvé ${times(seer.oracle)}`]);
  return out;
}
// Ce que tout le monde reçoit. Ni le mot ni l'imposteur avant qu'ils soient révélés : voir « need » plus haut.
function state() {
  const c = chef(), timed = TIMED.includes(G.phase), shown = G.phase === 'reveal', open = shown || G.phase === 'guess';
  return {
    game: 'imposteur', mode: G.mode, owner: G.owner, code: G.code, teams: G.teams, tms: tms(), phase: G.phase, n: G.n, k: G.k, rounds: G.rounds, oral: !!G.oral, young: !!G.young, free: free(), paused: !!G.paused, chef: c ? c.id : null, len: dur(), wait: REVEAL_MS, last: last(),
    left: timed ? Math.max(0, dur() - (Date.now() - G.startedAt)) : shown && !G.paused ? Math.max(0, G.nextAt - Date.now()) : 0,
    cat: G.word && G.phase !== 'podium' ? G.word.cat : '', ids: [...G.ids], turn: speaker(), tours: tours(), clues: [...G.clues], // copies : le téléphone qui tient la partie compare l'ancien état au nouveau
    imp: open ? G.imp : null, votes: open ? { ...G.votes } : null, word: shown ? G.word.w : null, guess: shown ? G.guess : null, res: shown ? G.res : null,
    aw: G.phase === 'podium' ? awards() : [], tot: G.phase === 'podium' && G.tally.n ? { n: G.tally.n, l: totals(G.tally) } : null,
    players: ranking(list()).map((p) => ({ id: p.id, name: p.name, seed: p.seed, color: p.color, score: p.score, gain: p.gain, rank: p.rank, team: p.team, done: timed && acted(p), r: shown && !!G.ready[p.id], off: !isHere(p) })),
  };
}
const out = pace(() => { const s = state(); room.send('state', s); if (local) local.onState(s); }, () => { if (local) local.onState(state()); });
const push = () => out.now(), soon = () => out.soon();

function onClick(e) {
  const b = e.target.closest('[data-do]'); if (!b) return;
  unlock(); ctl(b.dataset.do);
}
function ctl(a) {
  if (a === 'salon') return salon();
  if (a === 'board') { G.board = !G.board; G.boardAt = 0; draw(); }
  if (a === 'next') return advance();
  if (a === 'pause') { G.paused = !G.paused; if (!G.paused) G.nextAt = Date.now() + 10000; }
  draw(); soon();
}

function draw() {
  if (local) return;
  const v = views[G.phase]; if (!v) return;
  app.innerHTML = `<main class="tv im ${G.phase}">${v()}${pass()}</main>${online ? '' : '<div class="net">Connexion en cours...</div>'}`;
  if (TIMED.includes(G.phase)) live(Math.max(0, Math.ceil((dur() - (Date.now() - G.startedAt)) / 1000)));
  if (G.phase === 'reveal' && !G.paused) live(Math.ceil((G.nextAt - Date.now()) / 1000));
}
const head = (t) => `<header><span class="cy">${t}</span>${teamPills(G.teams, tms())}<span class="nw">Manche ${G.k + 1} sur ${G.rounds}</span></header>`;
const pass = () => (free() && TIMED.includes(G.phase) ? '<button class="pass" data-do="next">Continuer sans attendre</button>' : '');
const timer = () => free() ? '' : `<div class="time"><span>Temps</span><div class="bar">${'<i></i>'.repeat(20)}</div><span class="sec" data-left></span></div>`;
const cat = () => `<h1 class="qt">${esc(G.word.cat)}</h1>`;
const size = (n) => `${n > 5 ? 'two' : ''} ${n > 10 ? 'many' : ''}`;
// Une ligne par joueur, avec ses indices. right : ce qui s'affiche au bout.
const grid = (right, cls = () => '') => `<div class="res ${size(G.ids.length)}">${G.ids.map((id) => { const p = G.players[id]; return `<div class="${cls(id)}">${creature(p?.seed || 1, p?.color)}<p><b>${p ? dot(p, G.teams) : ''}${esc(nameOf(id))}</b></p><span>${right(id)}</span></div>`; }).join('')}</div>`;
const said = (id) => clueText(G.clues, id, speaker() === id);
const ok = () => `<p class="big cen">${actors().filter(acted).length} sur ${actors().length} ${G.phase === 'vote' ? 'ont voté' : G.phase === 'word' ? 'ont vu leur mot' : 'sont prêts à voter'}</p>`;
const views = {
  ready: () => '',
  word: () => `${head('Chacun regarde son mot')}${timer()}<div class="mid"><p class="big">La catégorie du mot secret</p>${cat()}<p class="big">Un seul joueur n'en sait pas plus.</p></div>${ok()}`,
  clue: () => `${head(`Un indice d'un seul mot${tours() > 1 ? `, tour ${Math.floor(G.clues.length / G.ids.length) + 1} sur ${tours()}` : ''}`)}${timer()}${cat()}${grid(said, (id) => (id === speaker() ? 'top' : ''))}<p class="big cen"><b>${esc(nameOf(speaker()))}</b>, ${G.oral ? 'dis ton indice à voix haute' : 'tape ton indice'}</p>`,
  talk: () => `${head("Qui est l'imposteur ? Discutez")}${timer()}${cat()}${grid(said)}${ok()}`,
  vote: () => `${head('Votez sur vos téléphones')}${timer()}<h1 class="qt">Qui est l'imposteur ?</h1>${grid(said, (id) => (G.votes[id] ? 'voted' : ''))}${ok()}`,
  guess: () => `${head('Démasqué !')}${timer()}<div class="mid">${creature(G.players[G.imp]?.seed || 1, G.players[G.imp]?.color)}<h1>${esc(nameOf(G.imp))} était l'imposteur</h1><p class="big">Dernière chance : il peut encore trouver le mot secret.</p></div>`,
  reveal() {
    const o = outcome({ res: G.res, imp: G.imp, guess: G.guess, name: nameOf });
    return `${head('Résultat')}<div class="imr"><div><small>Le mot secret</small><b>${esc(G.word.w)}</b></div><div>${creature(G.players[G.imp]?.seed || 1, G.players[G.imp]?.color)}<p><small>L'imposteur</small><b>${esc(nameOf(G.imp))}</b></p></div></div><p class="big cen">${esc(o)}</p>
      ${voided() ? (G.oral ? '' : grid(said)) : grid((id) => `${G.votes[id] ? 'vote ' + esc(nameOf(G.votes[id])) : 'pas de vote'} <b class="${G.players[id]?.gain ? 'ye' : ''}">${G.players[id]?.gain ? '+' + pts(G.players[id].gain) : 0}</b>`, (id) => (id === G.imp ? 'top' : ''))}
      <footer>${free() ? '' : `<button data-do="pause">${G.paused ? 'Reprendre' : 'Pause'}</button>`}<div class="nx"><p><span>${free() ? `${esc(chef()?.name || '')} passe à la suite` : G.paused ? 'En pause' : `${last() ? 'Podium' : 'Manche suivante'} dans <span class="ye" data-left></span> s`}</span><span>${Object.keys(G.ready).length} sur ${alive().length} prêts</span></p>${free() ? '' : '<div class="nb"><i></i></div>'}</div><button class="go" data-do="next">${last() ? 'Podium' : 'Suivante'}</button></footer>`;
  },
  podium() {
    if (G.board) return `${totalScreen(G.tally)}<footer><button data-do="board">Voir le podium</button><button data-do="salon">Retour au salon</button><button class="go" data-do="next">On rejoue</button></footer>`;
    const ps = G.teams ? tms().map((t) => ({ ...t, name: 'Les ' + TEAMS[t.i].name, color: TEAMS[t.i].color, seed: t.i * 11 + 3 })) : ranking(list()), top = ps.filter((p) => p.rank === 1), h = [38, 28, 19];
    const col = (p) => (p ? `<div class="st" style="--c:${p.color};--h:${h[Math.min(p.rank, 3) - 1]}rem">${creature(p.seed, p.color, p.rank === 1)}<b>${esc(p.name)}</b><small>${pts(p.score)}</small><div>${p.rank}</div></div>` : '<div class="st"></div>');
    return `${petals()}<div class="pod"><div class="sts">${col(ps[1])}${col(ps[0])}${col(ps[2])}</div><div class="podr">
      <h1>${top.length > 1 ? 'Égalité\u00a0!' : esc(top[0]?.name || '') + (G.teams ? ' gagnent\u00a0!' : ' gagne\u00a0!')}</h1>
      <div class="rest">${ps.slice(3).map((p) => `<p><span>${p.rank}. ${esc(p.name)}</span><span>${pts(p.score)}</span></p>`).join('')}</div>
      <div class="aw">${awards().map(([t, n, v]) => `<p>${t} : <b>${esc(n)}</b>, ${v}</p>`).join('')}</div>
      ${G.tally.n > 1 ? '<button data-do="board">Classement de la soirée</button>' : ''}<button data-do="salon">Retour au salon</button><button class="go" data-do="next">On rejoue</button></div></div>`;
  },
};
