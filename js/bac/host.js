import { qrSvg } from '../invite.js';
import { themesOf, PEOPLE, FREE } from './themes.js';
import { unknown } from './lookup.js';
import { openRoom } from '../net.js';
import { score, ranking, same, verdicts, settleSteals, refused, needed, needRule, pickThemes, pickLetter, MAX_PLAYERS, MAX_LEN, NB } from './rules.js';
import { esc, pts, COLORS, store, shuffle, creature, skull, stayAwake, cycleLook, themeLabel, levelLabel, freeLabel, FREE_PTS } from '../common.js';
import { STATUS, HINT, spin, plural } from './ui.js';
import { every, listen, onStop, nav, otherGame, crewOf, gameTabs, GAMES } from '../life.js';
import { countGame } from '../stats.js';
import { newTally, addGame, totals, totalScreen } from '../tally.js';
import { sfx, unlock, setSound, soundOn } from '../sound.js';

const BOARD_MS = 10000;
const SAVE = 'pb-game', SPIN_MS = 4500, CHECK_MS = 30000, QUICK_MS = 7000, REVEAL_MS = 40000, GRACE_MS = 1500, ALIVE_MS = 13000;
const ROUNDS = [3, 5, 8, 10], SECS = [45, 60, 90, 120], TIMED = ['write', 'check'];
let G, room, app, online = false, sound = true, sendTimer = 0, lastSecond = -1, allIn = 0, local = null, lastTick = Date.now(), swapped = 0;

export const savedGame = () => { const g = store.get(SAVE, null); return g && (g.phase !== 'podium' || g.tally) && Date.now() - g.savedAt < 3 * 3600e3 && Object.keys(g.players).length ? g : null; };

// Avec `table`, pas d'écran de télé : ce moteur tourne sur le téléphone du joueur qui a lancé la partie.
// table = { id, onState, onStatus }, et la fonction renvoie de quoi lui parler en direct.
// from = { code, crew } quand on arrive de l'autre jeu : même salon, mêmes joueurs
export function startHost(root, resume, table = null, from = null) {
  app = root; local = table; online = false; lastSecond = -1; allIn = 0; lastTick = Date.now(); sound = soundOn(); swapped = from ? Date.now() : 0; unlock(); stayAwake();
  if (!local) document.body.className = 'host';
  const old = resume && savedGame();
  G = old || { code: from?.code || String(Math.floor(1000 + Math.random() * 9000)), phase: 'lobby', rounds: 5, secs: 60, players: {}, order: 0, n: -1, k: 0, next: [], themes: [], used: [], sheets: {}, votes: {}, grid: {}, unk: [], known: [], ready: {} };
  if (!old) { G.young = store.get('qm-young', false); G.free = store.get('qm-free', false); mix(); }
  if (from) for (const c of from.crew) { G.players[c.id] = { ...c, ...blank() }; G.order = Math.max(G.order, c.joined); }
  G.tally = from?.tally || G.tally || newTally();
  G.mode = local ? 'table' : 'tv'; G.owner = local ? local.id : null;
  if (old && TIMED.includes(G.phase)) G.startedAt = Date.now();
  if (old && G.phase === 'reveal') G.nextAt = Date.now() + REVEAL_MS;
  if (old && G.phase === 'ready') G.nextAt = Date.now() + SPIN_MS;
  room = openRoom(G.code, { onMsg, onStatus: (s) => { online = s; if (s) push(); draw(); if (local) local.onStatus(s); } });
  onStop(() => { clearTimeout(sendTimer); room.close(); });
  every(tick, 100);
  every(push, 2000);
  if (from) { G.savedAt = Date.now(); store.set(SAVE, G); }
  if (local) return { code: G.code, send: onMsg, ctl, push };
  listen(app, 'click', onClick);
  listen(window, 'keydown', (e) => { if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); advance(); } });
  draw();
}

const list = () => Object.values(G.players);
const alive = () => list().filter((p) => Date.now() - p.seen < ALIVE_MS);
// Passer à l'autre jeu, entre deux parties
function swap(game) {
  if (!GAMES[game] || game === 'bac' || !['lobby', 'podium'].includes(G.phase)) return;
  store.set(SAVE, null); // la suite est sauvegardée par l'autre jeu
  nav.swap(game, { role: local ? 'table' : 'host', code: G.code, crew: crewOf(alive()), tally: G.tally });
}
const chef = () => (G.owner ? G.players[G.owner] : null) || alive().sort((a, b) => a.joined - b.joined)[0];
// Sans chrono, réservé au mode jeunes : une étape finit quand tout le monde a fini, ou quand le chef passe à la suite
const free = () => !!(G.young && G.free);
const dur = () => (G.phase === 'check' ? G.len : G.secs * 1000);
const last = () => G.n + 1 >= G.rounds;
const editable = () => G.phase === 'lobby' || (G.phase === 'reveal' && !last());
const acted = (p) => (G.phase === 'write' ? !!G.sheets[p.id]?.done : !!G.votes[p.id]?.ok);
const filled = (p) => (G.sheets[p.id]?.a || []).filter((x, i) => x.w || G.sheets[p.id].steal?.i === i).length;

function onMsg(m) {
  if (!m || typeof m.id !== 'string' || m.id.length > 40) return;
  let p = G.players[m.id];
  if (m.t === 'hi') {
    if (!p) {
      if (list().length >= MAX_PLAYERS) return;
      const taken = new Set(list().map((x) => x.color));
      p = G.players[m.id] = { id: m.id, name: '', seed: 1, color: COLORS.find((c) => !taken.has(c)) || COLORS[0], ...blank(), joined: ++G.order, seen: 0 };
      sfx.join();
    }
    const fresh = Date.now() - p.seen > ALIVE_MS;
    const name = String(m.name || '').trim().slice(0, 12) || 'Anonyme', seed = Math.abs(Math.floor(Number(m.seed))) || 1;
    const changed = p.name !== name || p.seed !== seed;
    p.name = name; p.seed = seed; p.seen = Date.now();
    if (fresh || changed) { draw(); soon(); } else if (Date.now() - swapped < 10000) soon(); // après un changement de jeu, on répond tout de suite
    return;
  }
  if (!p) return;
  if (m.t === 'bye') {
    p.seen = 0; if (G.phase === 'lobby') delete G.players[m.id];
    draw(); soon();
    return;
  }
  p.seen = Date.now();
  if (m.t === 'sheet' && G.phase === 'write' && m.n === G.n && Array.isArray(m.a)) {
    const old = G.sheets[m.id], rev = Number(m.rev) || 0;
    if (old && rev <= old.rev) return soon();
    const st = m.steal, steal = st && !p.stole && Number.isInteger(st.i) && st.i >= 0 && st.i < NB && st.to !== m.id && G.players[st.to] ? { i: st.i, to: st.to } : null;
    G.sheets[m.id] = { rev, done: !!m.done, steal, a: Array.from({ length: NB }, (_, i) => ({ w: String(m.a[i]?.w || '').replace(/\s+/g, ' ').trim().slice(0, MAX_LEN), ms: Math.min(Math.max(Number(m.a[i]?.ms) || 0, 0), G.secs * 1000) })) };
    if (m.done && !old?.done) sfx.answer();
    if (!m.done) allIn = 0;
    draw(); soon();
  } else if (m.t === 'chk' && G.phase === 'check' && m.n === G.n && m.k === G.k && Array.isArray(m.no)) {
    const old = G.votes[m.id], rev = Number(m.rev) || 0;
    if (old && rev <= old.rev) return soon();
    G.votes[m.id] = { rev, ok: !!m.ok, no: [...new Set(m.no)].filter((id) => id !== m.id && G.grid[id]?.[G.k].st === 'ok') };
    if (!m.ok) allIn = 0; else if (!old?.ok) sfx.answer();
    draw(); soon();
  } else if (m.t === 'rdy' && G.phase === 'reveal' && m.n === G.n) {
    if (G.ready[m.id]) return;
    G.ready[m.id] = true; sfx.answer(); draw(); soon();
  } else if (m.t === 'ctl' && chef()?.id === m.id && ['theme', 'mix', 'rounds', 'secs', 'level', 'free'].includes(m.a)) ctl(m.a, m.i, m.v);
  else if (m.t === 'game' && chef()?.id === m.id) swap(m.g);
  else if (m.t === 'go' && (['lobby', 'podium'].includes(G.phase) || (free() && m.n === G.n && (G.phase !== 'check' || m.k === G.k))) && chef()?.id === m.id && m.phase === G.phase) advance();
}

function advance() {
  if (G.phase === 'lobby') start();
  else if (G.phase === 'reveal') next();
  else if (free() && G.phase === 'write') correct();
  else if (free() && G.phase === 'check') closeTheme();
  else if (G.phase === 'podium') { mix(); G.phase = 'lobby'; G.n = -1; commit(); }
}
const blank = () => ({ score: 0, gain: 0, good: 0, time: 0, dups: 0, noes: 0, stole: false, loot: 0 });
const seenKey = () => (G.young ? 'pb-seen-j' : 'pb-seen'), seen = () => store.get(seenKey(), []);
function mix() { G.next = pickThemes(themesOf(G.young), NB, [...seen(), ...G.next], shuffle); }
function start() {
  if (!alive().length) return;
  countGame(G, 'bac', alive().length);
  for (const p of list()) Object.assign(p, blank());
  G.n = -1; G.used = []; sfx.start(); next();
}
function next() {
  if (last()) { return finish(); }
  G.n++; G.paused = false; G.themes = G.next;
  store.set(seenKey(), [...seen(), ...G.themes].slice(-Math.floor(themesOf(G.young).length * 0.8)));
  G.letter = pickLetter(G.used, shuffle, G.young); G.used.push(G.letter);
  G.sheets = {}; G.votes = {}; G.grid = {}; G.unk = []; G.known = []; G.ready = {};
  G.phase = 'ready'; G.nextAt = Date.now() + SPIN_MS; sfx.question(); commit();
}
function begin(phase) { G.phase = phase; G.votes = {}; G.startedAt = Date.now(); allIn = 0; lastSecond = -1; commit(); }

// Fin de l'écriture : verdicts automatiques (lettre, doublons), puis un vote par thème
function correct() {
  G.grid = Object.fromEntries(list().map((p) => [p.id, Array.from({ length: NB }, (_, i) => ({ w: '', ms: 0, ...G.sheets[p.id]?.a[i], pts: 0 }))]));
  // Un vol par partie : la case du voleur ne compte ni comme réponse ni comme doublon
  const steals = Object.entries(G.sheets).filter(([id, s]) => s.steal && G.grid[id] && G.grid[s.steal.to]).map(([id, s]) => ({ id, ...s.steal }));
  for (const s of steals) { G.grid[s.id][s.i].w = ''; G.players[s.id].stole = true; }
  for (let i = 0; i < NB; i++) {
    const v = verdicts(Object.fromEntries(Object.entries(G.grid).map(([id, a]) => [id, a[i].w])), G.letter, PEOPLE.has(G.themes[i]));
    for (const id in G.grid) G.grid[id][i].st = v[id];
  }
  for (const s of steals) Object.assign(G.grid[s.id][s.i], { st: 'steal', to: s.to, w: 'Vole ' + G.players[s.to].name });
  hints(G.n);
  G.k = -1; nextTheme();
}
async function hints(n) {
  const words = [];
  for (const a of Object.values(G.grid)) a.forEach((c, i) => { if (c.st === 'ok' && !FREE.test(G.themes[i]) && c.w.split(' ').length < 5) words.push(c.w); });
  if (!words.length) return;
  try { const u = await unknown(words); if (G.n === n) { G.unk = u; G.known = words.filter((w) => !u.includes(w)); draw(); soon(); } } catch {}
}
function nextTheme() {
  do G.k++; while (G.k < NB && Object.values(G.grid).every((a) => ['empty', 'steal'].includes(a[G.k].st)));
  if (G.k >= NB) return reveal();
  // Rien à voter (que des doublons, des erreurs, ou joueur seul) : on passe vite
  G.len = Object.keys(G.grid).length > 1 && Object.values(G.grid).some((a) => a[G.k].st === 'ok') ? CHECK_MS : QUICK_MS;
  begin('check');
}
const hint = (w) => (FREE.test(G.themes[G.k]) ? 'free' : G.known?.includes(w) ? 'yes' : G.unk.includes(w) ? 'no' : 'free');
const sure = (w) => hint(w) === 'yes';
const against = (id) => Object.entries(G.votes).filter(([v, x]) => v !== id && x.no.includes(id)).length;
const others = (id) => new Set([...alive().map((p) => p.id), ...Object.keys(G.votes)].filter((v) => v !== id)).size;
function closeTheme() {
  const out = Object.keys(G.grid).filter((id) => G.grid[id][G.k].st === 'ok' && refused(against(id), others(id), sure(G.grid[id][G.k].w)));
  for (const id of out) G.grid[id][G.k].st = 'no';
  nextTheme();
}
function reveal() {
  for (const a of Object.values(G.grid)) for (const c of a) c.pts = free() ? (c.st === 'ok') * FREE_PTS : score(c.st === 'ok', c.ms, G.secs * 1000);
  for (let i = 0; i < NB; i++) settleSteals(Object.fromEntries(Object.entries(G.grid).map(([id, a]) => [id, a[i]])));
  for (const [id, a] of Object.entries(G.grid)) {
    const p = G.players[id]; if (!p) continue;
    p.gain = 0;
    for (const c of a) {
      p.gain += c.pts; if (c.st === 'steal') p.loot += c.pts;
      if (c.st === 'ok' || c.st === 'stolen') { p.good++; p.time += c.ms; } else if (c.st === 'dup') p.dups++; else if (c.st === 'no') p.noes++;
    }
    p.score += p.gain;
  }
  if (!last()) mix();
  G.phase = 'reveal'; G.ready = {}; G.paused = false; G.nextAt = Date.now() + REVEAL_MS; sfx.reveal(); commit();
}
// Fin de partie : on ajoute les points au total du salon. La télé montre le podium, puis le total.
function finish() {
  const won = ranking(list()).filter((p) => p.rank === 1);
  countGame(G, 'bac', alive().length, true);
  addGame(G.tally, list(), won.map((p) => p.id));
  G.phase = 'podium'; G.board = false; G.boardAt = G.tally.n > 1 ? Date.now() + BOARD_MS : 0; sfx.win(); commit();
}
function commit() { G.savedAt = Date.now(); store.set(SAVE, G); draw(); push(); }

function tick() {
  const now = Date.now(), gap = now - lastTick; lastTick = now;
  // Page mise en veille (partage du lien, appel...) : on ne compte pas ce temps comme une absence des joueurs
  if (gap > 3000) for (const p of list()) if (p.seen) p.seen += gap;
  if (G.phase === 'podium' && G.boardAt && now >= G.boardAt) { G.boardAt = 0; G.board = true; draw(); }
  if (G.phase === 'lobby') {
    const gone = list().filter((p) => p.id !== G.owner && now - p.seen > 30000);
    if (gone.length) { gone.forEach((p) => delete G.players[p.id]); draw(); soon(); }
  } else if (G.phase === 'ready') {
    if (now >= G.nextAt) { begin('write'); sfx.reveal(); } else if (!local) spin(app.querySelector('[data-spin]'));
  } else if (TIMED.includes(G.phase)) {
    const left = dur() - (now - G.startedAt), here = alive();
    if (!here.length || !here.every(acted)) allIn = 0; else if (!allIn) allIn = now;
    if ((!free() && left <= (G.phase === 'write' ? -GRACE_MS : 0)) || (allIn && now - allIn > 700)) return G.phase === 'write' ? correct() : closeTheme();
    if (free()) return;
    const s = Math.max(0, Math.ceil(left / 1000));
    if (s !== lastSecond) { if (s <= (G.phase === 'write' ? 10 : 3) && s > 0) sfx.tick(); lastSecond = s; live(s); }
  } else if (G.phase === 'reveal') {
    if (G.paused) return;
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
  const by = (k) => list().sort((a, b) => b[k] - a[k])[0], out = [];
  const fast = list().filter((p) => p.good >= 3).sort((a, b) => a.time / a.good - b.time / b.good)[0], good = by('good'), dup = by('dups'), thief = by('loot'), no = by('noes');
  if (fast && !free()) out.push(['Plus rapide', fast.name, Math.round(fast.time / fast.good / 1000) + ' s en moyenne']);
  if (good?.good) out.push(['Le plus original', good.name, plural(good.good, 'réponse valide', 'réponses valides')]);
  if (thief?.loot) out.push(['Pickpocket', thief.name, pts(thief.loot) + ' points volés']);
  if (dup?.dups) out.push(['Télépathe', dup.name, plural(dup.dups, 'doublon')]);
  if (no?.noes) out.push(['Le plus culotté', no.name, plural(no.noes, 'réponse refusée', 'réponses refusées')]);
  return out;
}
const names = (ids) => ids.map((id) => G.players[id]?.name || '?').join(' et ');
const thieves = (id) => names(Object.keys(G.grid).filter((x) => G.grid[x][G.k].st === 'steal' && G.grid[x][G.k].to === id));
const cell = (c) => ({ w: c.w, st: c.st, pts: c.pts, by: c.by ? names(c.by) : '' });
// Doublons côte à côte, puis les cases vides à la fin
const rows = () => { const o = { ok: 0, dup: 1, letter: 2, steal: 3, empty: 4 }; return ranking(list()).filter((p) => G.grid[p.id]).map((p) => ({ p, c: G.grid[p.id][G.k] })).sort((a, b) => o[a.c.st] - o[b.c.st] || (a.c.st === 'dup' ? same(a.c.w).localeCompare(same(b.c.w)) : 0)); };
const soon = () => { clearTimeout(sendTimer); sendTimer = setTimeout(push, 80); };
function push() {
  const c = chef(), timed = TIMED.includes(G.phase), show = G.phase === 'reveal';
  const state = {
    game: 'bac', mode: G.mode, phase: G.phase, n: G.n, k: G.k, rounds: G.rounds, secs: G.secs, young: !!G.young, free: free(), paused: !!G.paused, chef: c ? c.id : null, len: dur(), wait: REVEAL_MS,
    next: editable() ? G.next : [], themes: G.n >= 0 ? G.themes : [], letter: G.n >= 0 && G.phase !== 'ready' ? G.letter : null,
    left: timed ? Math.max(0, dur() - (Date.now() - G.startedAt)) : show && !G.paused ? Math.max(0, G.nextAt - Date.now()) : 0,
    rows: G.phase === 'check' ? rows().map(({ p, c: x }) => ({ id: p.id, w: x.w, st: x.st, by: thieves(p.id), u: x.st === 'ok' ? hint(x.w) : '', no: against(p.id), need: needed(others(p.id), sure(x.w)) })) : null,
    voters: alive().length,
    grid: show ? Object.fromEntries(Object.entries(G.grid).map(([id, a]) => [id, a.map(cell)])) : null,
    aw: G.phase === 'podium' ? awards() : [], tot: ['lobby', 'podium'].includes(G.phase) && G.tally.n ? { n: G.tally.n, l: totals(G.tally) } : null,
    players: ranking(list()).map((p) => ({ id: p.id, name: p.name, seed: p.seed, color: p.color, score: p.score, gain: p.gain, rank: p.rank, stole: !!p.stole, done: timed && acted(p), r: show && !!G.ready[p.id], rev: (G.phase === 'write' ? G.sheets : G.votes)[p.id]?.rev || 0 })),
  };
  room.send('state', state);
  if (local) local.onState(state);
}

function onClick(e) {
  const g = e.target.closest('[data-game]'); if (g) { unlock(); return swap(g.dataset.game); }
  const b = e.target.closest('[data-do]'); if (!b) return;
  unlock();
  if (b.dataset.do === 'next' && G.phase === 'lobby') document.documentElement.requestFullscreen?.().catch(() => {});
  ctl(b.dataset.do, Number(b.dataset.i));
}
const cycle = (l, v) => l[(l.indexOf(v) + 1) % l.length];
function ctl(a, i, v) {
  if (a === 'board') { G.board = !G.board; G.boardAt = 0; draw(); }
  if (a === 'next') advance();
  if (a === 'pause') { G.paused = !G.paused; if (!G.paused) G.nextAt = Date.now() + 10000; }
  if (a === 'rounds' && G.phase === 'lobby') G.rounds = cycle(ROUNDS, G.rounds);
  if (a === 'secs' && G.phase === 'lobby') G.secs = cycle(SECS, G.secs);
  if (a === 'level' && G.phase === 'lobby') { G.young = !G.young; store.set('qm-young', G.young); G.next = []; mix(); }
  if (a === 'free' && G.phase === 'lobby' && G.young) { G.free = !G.free; store.set('qm-free', G.free); }
  if (a === 'mix' && editable()) mix();
  // Sans thème précisé, on en tire un autre au hasard
  if (a === 'theme' && editable() && Number.isInteger(i) && i >= 0 && i < NB) {
    if (v && (!themesOf(G.young).includes(v) || G.next.includes(v))) return sound;
    G.next = G.next.map((t, j) => (j === i ? v || pickThemes(themesOf(G.young).filter((x) => !G.next.includes(x)), 1, seen(), shuffle)[0] : t));
  }
  if (a === 'look') cycleLook();
  if (a === 'sound') { sound = !sound; setSound(sound); }
  if (a !== 'next') { draw(); soon(); }
  return sound;
}

const totalOf = (p) => (G.tally.n ? `<small>${pts(G.tally.p[p.id]?.pts || 0)} au total</small>` : '');
const chip = (p, extra = '', cls = '') => `<div class="pl ${cls} ${Date.now() - p.seen < ALIVE_MS ? '' : 'off'}" style="--c:${p.color}">${creature(p.seed, p.color)}<div><b>${esc(p.name)}</b>${extra}</div></div>`;
function draw() {
  if (local) return;
  app.innerHTML = `<main class="tv ${G.phase}">${views[G.phase]()}${pass()}</main>${online ? '' : '<div class="net">Connexion en cours...</div>'}`;
  if (TIMED.includes(G.phase)) live(Math.max(0, Math.ceil((dur() - (Date.now() - G.startedAt)) / 1000)));
  if (G.phase === 'reveal' && !G.paused) live(Math.ceil((G.nextAt - Date.now()) / 1000));
}
const round = () => `<span class="nw">Manche ${G.n + 1} sur ${G.rounds}</span>`;
const pass = () => (free() && TIMED.includes(G.phase) ? '<button class="pass" data-do="next">Continuer sans attendre</button>' : '');
const timer = () => free() ? '' : `<div class="time"><span>Temps</span><div class="bar">${'<i></i>'.repeat(20)}</div><span class="sec" data-left></span></div>`;
const doers = (t) => { const ps = list(); return `<div class="row" style="--k:${ps.length > 6 ? Math.min(8, Math.ceil(ps.length / (ps.length > 8 ? 2 : 1))) : 6}">${ps.map((p) => chip(p, `<small>${t(p)}</small>`, acted(p) ? 'done' : '')).join('')}</div>`; };
const draws = () => `<div class="dr">${G.next.map((t, i) => `<button data-do="theme" data-i="${i}">${esc(t)}</button>`).join('')}<button class="mx" data-do="mix">Tirer 5 autres</button></div>`;
const views = {
  lobby() {
    const ps = list();
    return `<div class="lob"><div class="qr">${qrSvg(G.code)}<p>ou le code <b>${G.code}</b></p></div>
      <div class="lobr"><h1>${skull()}<span>Petit bac de la muerte</span></h1><div class="scan"><p class="big">Scanne le QR code pour jouer</p>${gameTabs('bac', 'data-game')}</div>
      <p class="cy">${ps.length ? plural(ps.length, 'joueur') + (ps.length > 1 ? ' connectés' : ' connecté') : 'On attend les joueurs...'}</p>
      <div class="pls">${ps.map((p) => chip(p, totalOf(p))).join('')}</div></div></div>
      <div><p class="cy lb">Thèmes de la première manche, touche pour en changer</p>${draws()}</div>
      <footer><div class="opt2"><button data-do="level">${levelLabel(G.young)}</button><button data-do="rounds">${G.rounds} manches</button>${G.young ? `<button data-do="free">${freeLabel(G.free)}</button>` : ''}${free() ? '' : `<button data-do="secs">${G.secs} secondes</button>`}<button data-do="sound">Son ${sound ? 'activé' : 'coupé'}</button><button data-do="look">${themeLabel()}</button></div><button class="go" data-do="next" ${ps.length ? '' : 'disabled'}>Lancer</button></footer>`;
  },
  ready: () => `<header><span class="cy">La lettre arrive...</span>${round()}</header><div class="play"><div class="let" data-spin>?</div><ol>${G.themes.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div><p class="big cen">Téléphones en main</p>`,
  write: () => `<header><span class="cy">Un mot par thème, qui commence par ${G.letter}</span>${round()}</header>${timer()}<div class="play"><div class="let">${G.letter}</div><ol>${G.themes.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>${doers((p) => (acted(p) ? 'Terminé' : `${filled(p)} sur ${NB}`))}`,
  check() {
    const r = rows();
    return `<header><span class="cy">Vérification, thème ${G.k + 1} sur ${NB}</span>${round()}</header>${timer()}<h1 class="ckh"><b>${G.letter}</b><span>${esc(G.themes[G.k])}</span></h1>
      <div class="ck ${r.length > 5 ? 'two' : ''} ${r.length > 10 ? 'many' : ''}">${r.map(({ p, c }) => { const no = against(p.id), out = c.st === 'ok' && refused(no, others(p.id), sure(c.w)); return `<div class="${c.st === 'ok' && !no ? 'h-' + hint(c.w) + ' ' : ''}s-${out ? 'no' : c.st}">${creature(p.seed, p.color)}<p><small>${esc(p.name)}${thieves(p.id) ? `, <span class="by">visé par ${esc(thieves(p.id))}</span>` : ''}</small><b>${esc(c.w) || '...'}</b></p><span>${c.st !== 'ok' ? STATUS[c.st] : out ? 'Refusée' : no ? `${no} refus sur ${needed(others(p.id), sure(c.w))}` : HINT[hint(c.w)]}</span></div>`; }).join('')}</div>
      <p class="cen">${G.len === QUICK_MS ? 'Rien à voter ici' : `Pas valable ? Refusez-la. Il faut ${needRule(alive().length - 1)}. <span class="cy nw">${alive().filter(acted).length} sur ${alive().length} ont validé</span>`}</p>`;
  },
  reveal() {
    const ps = ranking(list());
    return `<header><span class="cy">Résultats, lettre ${G.letter}</span>${round()}</header>
      <table class="gr ${ps.length > 8 ? 'many' : ''}"><thead><tr><th></th>${G.themes.map((t) => `<th>${esc(t)}</th>`).join('')}<th></th><th></th></tr></thead><tbody>${ps.map((p) => `<tr><td class="nm"><div>${creature(p.seed, p.color)}<b>${esc(p.name)}</b></div></td>${(G.grid[p.id] || Array(NB).fill({ w: '', st: 'empty' })).map((c) => `<td class="s-${c.st}">${esc(c.w) || '...'}</td>`).join('')}<td class="gn ${p.gain ? 'plus' : ''}">${p.gain ? '+' + pts(p.gain) : 0}</td><td class="sc">${pts(p.score)}</td></tr>`).join('')}</tbody></table>
      ${last() ? '' : `<div><p class="cy lb">Thèmes de la prochaine manche, touche pour en changer</p>${draws()}</div>`}
      <footer>${free() ? '' : `<button data-do="pause">${G.paused ? 'Reprendre' : 'Pause'}</button>`}<div class="nx"><p><span>${free() ? 'Suite quand tout le monde est prêt' : G.paused ? 'En pause' : `${last() ? 'Podium' : 'Manche suivante'} dans <span class="ye" data-left></span> s`}</span><span>${Object.keys(G.ready).length} sur ${alive().length} prêts</span></p>${free() ? '' : `<div class="nb"><i></i></div>`}</div><button class="go" data-do="next">${last() ? 'Podium' : 'Suivante'}</button></footer>`;
  },
  podium() {
    if (G.board) return `${totalScreen(G.tally)}<footer><button data-do="board">Voir le podium</button><button data-game="${otherGame('bac')}">Jouer au ${GAMES[otherGame('bac')].toLowerCase()}</button><button class="go" data-do="next">On rejoue</button></footer>`;
    const ps = ranking(list()), top = ps.filter((p) => p.rank === 1), h = [38, 28, 19];
    const col = (p) => (p ? `<div class="st" style="--c:${p.color};--h:${h[Math.min(p.rank, 3) - 1]}rem">${creature(p.seed, p.color)}<b>${esc(p.name)}</b><small>${pts(p.score)}</small><div>${p.rank}</div></div>` : '<div class="st"></div>');
    return `<div class="pod"><div class="sts">${col(ps[1])}${col(ps[0])}${col(ps[2])}</div><div class="podr">
      <h1>${top.length > 1 ? 'Égalité !' : esc(top[0]?.name || '') + ' gagne !'}</h1>
      <div class="rest">${ps.slice(3).map((p) => `<p><span>${p.rank}. ${esc(p.name)}</span><span>${pts(p.score)}</span></p>`).join('')}</div>
      <div class="aw">${awards().map(([t, n, v]) => `<p>${t} : <b>${esc(n)}</b>, ${v}</p>`).join('')}</div>
      ${G.tally.n > 1 ? '<button data-do="board">Total du salon</button>' : ''}      <button data-game="${otherGame('bac')}">Jouer au ${GAMES[otherGame('bac')].toLowerCase()}</button><button class="go" data-do="next">On rejoue</button></div></div>`;
  },
};
