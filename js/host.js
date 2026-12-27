import { qrSvg } from './invite.js';
import { QUESTIONS } from './questions.js';
import { BLUFFS, WHO } from './extras.js';
import { YOUNG_QUESTIONS, YOUNG_BLUFFS, YOUNG_WHO } from './jeunes.js';
import { openRoom } from './net.js';
import { score, ranking, pickQuestions, plannedKind, tooClose, bluffOptions, bluffScores, whoScores, readerScore, duelScores, teamTotals, rushScore, RUSH_N, RUSH_MS, STEAL_PTS, MAX_PLAYERS } from './rules.js';
import { esc, pts, LETTERS, LEVELS, COLORS, store, shuffle, creature, skull, stayAwake, TEAMS, signed, cycleLook, themeLabel, levelLabel, freeLabel, FREE_PTS } from './common.js';
import { every, listen, onStop, nav, otherGame, crewOf, gameTabs, GAMES } from './life.js';
import { countGame } from './stats.js';
import { newTally, addGame, totals, totalScreen } from './tally.js';
import { sfx, unlock, setSound, soundOn } from './sound.js';

const BOARD_MS = 10000;
const SAVE = 'qm-game', REVEAL_MS = 15000, TALK_MS = 30000, GRACE_MS = 900, ALIVE_MS = 13000;
const LEN = { read: 25000, bluff: 60000, bluffVote: 35000, who: 25000, pick: 20000 }, STREAK_FOR_HIT = 3;
let G, room, app, online = false, sound = true, sendTimer = 0, lastSecond = -1, allIn = 0, local = null, lastTick = Date.now(), swapped = 0;

export const savedGame = () => { const g = store.get(SAVE, null); return g && (g.phase !== 'podium' || g.tally) && Date.now() - g.savedAt < 3 * 3600e3 && Object.keys(g.players).length ? g : null; };

// Avec `table`, pas d'écran de télé : ce moteur tourne sur le téléphone du joueur qui a lancé la partie.
// table = { id, onState, onStatus }, et la fonction renvoie de quoi lui parler en direct.
// from = { code, crew } quand on arrive de l'autre jeu : même salon, mêmes joueurs
export function startHost(root, resume, table = null, from = null) {
  app = root; local = table; online = false; lastSecond = -1; allIn = 0; lastTick = Date.now(); sound = soundOn(); swapped = from ? Date.now() : 0; unlock(); stayAwake();
  if (!local) document.body.className = 'host';
  const old = resume && savedGame();
  G = old || { code: from?.code || String(Math.floor(1000 + Math.random() * 9000)), phase: 'lobby', count: 20, secs: 20, fun: true, teams: 0, players: {}, order: 0, qs: [], n: -1, answers: {} };
  if (from) for (const c of from.crew) { G.players[c.id] = { ...c, ...blank(), team: -1 }; G.order = Math.max(G.order, c.joined); }
  if (!old) { G.young = store.get('qm-young', false); G.free = store.get('qm-free', false); }
  G.aloud = store.get('qm-aloud', true); // retenu d'une partie à l'autre
  G.tally = from?.tally || G.tally || newTally();
  G.mode = local ? 'table' : 'tv'; G.owner = local ? local.id : null;
  if (old && TIMED.includes(G.phase)) { G.startedAt = Date.now(); if (['question', 'vote', 'rush'].includes(G.phase)) G.answers = {}; }
  G.ready = G.ready || {};
  if (old && G.phase === 'reveal') G.nextAt = Date.now() + waitMs();
  if (old && G.phase === 'ready') G.nextAt = Date.now() + 3000;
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
  if (!GAMES[game] || game === 'quiz' || !['lobby', 'podium'].includes(G.phase)) return;
  store.set(SAVE, null); // la suite est sauvegardée par l'autre jeu
  nav.swap(game, { role: local ? 'table' : 'host', code: G.code, crew: crewOf(alive()), tally: G.tally });
}
const chef = () => (G.owner ? G.players[G.owner] : null) || alive().sort((a, b) => a.joined - b.joined)[0];
// Sans chrono, réservé au mode jeunes : une étape finit quand tout le monde a répondu, ou quand le chef passe à la suite
const free = () => !!(G.young && G.free);
const TIMED = ['pick', 'rush', 'read', 'bluff', 'question', 'vote'];
const dur = () => G.len || G.secs * 1000;
const waitMs = () => (cur()?.res || cur()?.rush ? TALK_MS : REVEAL_MS); // plus long après un vote, pour laisser parler
const cur = () => G.qs[G.n];
const foes = (p) => alive().filter((x) => x.id !== p.id && !(G.teams && x.team === p.team));
const smallest = () => { const n = Array(G.teams).fill(0); for (const p of list()) if (p.team < G.teams) n[p.team]++; return n.indexOf(Math.min(...n)); };
function dealTeams() { for (const p of list()) p.team = -1; if (G.teams) for (const p of shuffle(list())) p.team = smallest(); }
const tms = () => (G.teams ? teamTotals(list(), G.teams) : []);
const nameOf = (id) => G.players[id]?.name || '?';
// Qui doit agir dans la phase en cours, et l'a-t-il fait ?
const actors = () => (G.phase === 'read' ? alive().filter((p) => p.id === cur().reader) : G.phase === 'question' && cur().kind === 'reader' ? alive().filter((p) => p.id !== cur().reader) : alive());
const acted = (p) => (G.phase === 'rush' ? G.answers[p.id]?.a.length === RUSH_N : G.phase === 'bluff' ? !!cur().lies[p.id] : !!G.answers[p.id]);

function onMsg(m) {
  if (!m || typeof m.id !== 'string' || m.id.length > 40) return;
  let p = G.players[m.id];
  if (m.t === 'hi') {
    if (!p) {
      if (list().length >= MAX_PLAYERS) return;
      const taken = new Set(list().map((x) => x.color));
      p = G.players[m.id] = { id: m.id, name: '', seed: 1, color: COLORS.find((c) => !taken.has(c)) || COLORS[0], ...blank(), joined: ++G.order, seen: 0, team: -1 };
      if (G.teams) p.team = smallest();
      sfx.join();
    }
    const fresh = Date.now() - p.seen > ALIVE_MS;
    const name = String(m.name || '').trim().slice(0, 12) || 'Anonyme', seed = Math.abs(Math.floor(Number(m.seed))) || 1;
    const changed = p.name !== name || p.seed !== seed;
    p.name = name; p.seed = seed; p.seen = Date.now();
    if (fresh || changed) { draw(); soon(); } else if (Date.now() - swapped < 10000) soon(); // après un changement de jeu, on répond tout de suite
  } else if (m.t === 'bye' && p) {
    p.seen = 0; if (G.phase === 'lobby') delete G.players[m.id];
    draw(); soon();
  } else if (m.t === 'ans' && p && (G.phase === 'question' || G.phase === 'vote') && m.n === G.n && !G.answers[m.id] && Number.isInteger(m.i) && m.i >= 0 && m.i < cur().opts.length) {
    if (cur().reader === m.id || (cur().kind === 'bluff' && cur().opts[m.i].by.includes(m.id))) return;
    p.seen = Date.now();
    G.answers[m.id] = { i: m.i, ms: Math.min(Math.max(Number(m.ms) || 0, 0), dur()) };
    sfx.answer(); draw(); soon();
  } else if (m.t === 'duel' && p && G.phase === 'pick' && m.n === G.n && !G.answers[m.id] && foes(p).some((x) => x.id === m.to)) {
    p.seen = Date.now(); G.answers[m.id] = { to: m.to }; sfx.answer(); draw(); soon();
  } else if (m.t === 'rush' && p && G.phase === 'rush' && m.n === G.n && Array.isArray(m.a) && m.a.length <= RUSH_N && m.a.length > (G.answers[m.id]?.a.length || 0)) {
    p.seen = Date.now(); G.answers[m.id] = { a: m.a.map((x) => ({ i: Number(x?.i), ms: Number(x?.ms) || 0 })) }; draw(); soon();
  } else if (m.t === 'team' && p && G.phase === 'lobby' && Number.isInteger(m.i) && m.i >= 0 && m.i < G.teams) { p.team = m.i; p.seen = Date.now(); draw(); soon();
  } else if (m.t === 'read' && p && G.phase === 'read' && m.n === G.n && cur().reader === m.id) { begin('question', G.secs * 1000); sfx.question();
  } else if (m.t === 'lie' && p && G.phase === 'bluff' && m.n === G.n && !cur().lies[m.id]) {
    p.seen = Date.now();
    let t = String(m.text || '').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '').slice(0, 45); if (!t) return;
    t = t[0].toUpperCase() + t.slice(1);
    if (tooClose(t, cur().truths[0])) cur().bad[m.id] = (cur().bad[m.id] || 0) + 1; else { cur().lies[m.id] = t; delete cur().bad[m.id]; sfx.answer(); }
    draw(); soon();
  } else if (m.t === 'hit' && p && G.phase === 'reveal' && m.n === G.n && p.tok > 0 && m.to !== m.id && G.players[m.to] && !(G.teams && G.players[m.to].team === p.team)) {
    const to = G.players[m.to];
    if (m.k === 'steal' && !to.robbed && to.score > 0) {
      const v = Math.min(STEAL_PTS, to.score); to.score -= v; p.score += v; to.robbed = true; G.ev.push(`${p.name} vole ${v} points à ${to.name}`);
    } else if (m.k === 'fog' && !to.fog) { to.fog = p.name; G.ev.push(`${p.name} embrume l'écran de ${to.name}`); } else return;
    p.tok--; p.hits++; p.seen = Date.now(); sfx.hit(); draw(); soon();
  } else if (m.t === 'rdy' && p && G.phase === 'reveal' && m.n === G.n) {
    p.seen = Date.now(); if (G.ready[m.id]) return;
    G.ready[m.id] = true; sfx.answer(); draw(); soon();
  } else if (m.t === 'game' && p && chef()?.id === m.id) swap(m.g);
  else if (m.t === 'go' && (free() || G.phase !== 'reveal') && p && chef()?.id === m.id && m.phase === G.phase && m.n === G.n) advance();
}

function advance() {
  if (G.phase === 'lobby') start();
  else if (G.phase === 'reveal') next();
  else if (free() && TIMED.includes(G.phase)) endPhase();
  else if (G.phase === 'podium') lobby();
}
const blank = () => ({ score: 0, gain: 0, streak: 0, best: 0, time: 0, good: 0, tok: 0, fog: '', robbed: false, hits: 0, trapped: 0, reads: 0, won: 0, lost: 0, duels: 0 });
const toQuiz = ([theme, level, text, a, note]) => { const o = shuffle([0, 1, 2, 3]); return { kind: 'quiz', theme, level, text, note, opts: o.map((i) => a[i]), ok: o.indexOf(0) }; };
// Mode jeunes : ses propres questions, et sa propre mémoire de ce qui a déjà été vu
const deck = () => (G.young ? { q: YOUNG_QUESTIONS, bluff: YOUNG_BLUFFS, who: YOUNG_WHO, k: '-j' } : { q: QUESTIONS, bluff: BLUFFS, who: WHO, k: '' });
function start() {
  if (!alive().length) return;
  countGame(G, 'quiz', alive().length);
  G.qs = pickQuestions(deck().q, G.count, store.get('qm-seen' + deck().k, []), shuffle)
    .map(toQuiz);
  for (const p of list()) Object.assign(p, blank());
  if (G.teams && new Set(list().map((p) => p.team)).size < Math.min(G.teams, list().length)) dealTeams(); // pas d'équipe vide
  G.ev = [];
  G.n = -1; G.phase = 'ready'; G.nextAt = Date.now() + 3000; G.paused = false;
  sfx.start(); commit();
}
function next() {
  G.paused = false;
  if (G.n + 1 >= G.qs.length) { return finish(); }
  G.n++; G.answers = {}; G.ev = [];
  for (const p of list()) Object.assign(p, { robbed: false, won: 0, lost: 0 });
  const kind = plannedKind(G.n, G.fun, alive().length, G.aloud), q = cur(), D = deck();
  if (kind === 'who') {
    G.qs[G.n] = { kind, theme: 'Qui de nous ?', text: unseen('qm-who' + D.k, D.who, (w) => w), opts: alive().sort((a, b) => a.joined - b.joined).map((p) => ({ id: p.id, label: p.name, seed: p.seed, color: p.color })) };
    begin('vote', LEN.who);
  } else if (kind === 'bluff') {
    const [text, truths, note] = unseen('qm-bluff' + D.k, D.bluff, (b) => b[0]);
    G.qs[G.n] = { kind, theme: 'Le bluff', text, truths, note, lies: {}, bad: {}, opts: [] };
    begin('bluff', LEN.bluff);
  } else if (kind === 'duel' && alive().every((p) => foes(p).length)) {
    // Des questions courtes, faciles ou moyennes, jamais vues si possible
    const old = new Set(store.get('qm-seen' + D.k, [])), later = new Set(G.qs.map((x) => x.text));
    const pool = shuffle(D.q.filter((x) => x[1] < 3 && x[2].length <= 72 && !later.has(x[2])));
    const rush = [...pool.filter((x) => !old.has(x[2])), ...pool.filter((x) => old.has(x[2]))].slice(0, RUSH_N).map(toQuiz);
    rush.forEach((x) => remember('qm-seen' + D.k, x.text, D.q.length));
    G.qs[G.n] = { kind, theme: 'Le duel', text: 'Le duel', opts: [], rush }; begin('pick', LEN.pick);
  } else {
    remember('qm-seen' + D.k, q.text, D.q.length);
    if (kind === 'reader') {
      const r = shuffle(alive()).sort((a, b) => a.reads - b.reads)[0]; r.reads++;
      q.kind = 'reader'; q.reader = r.id; begin('read', LEN.read);
    } else begin('question', G.secs * 1000);
  }
  sfx.question();
}
function begin(phase, len) { G.phase = phase; G.len = len; G.answers = {}; G.startedAt = Date.now(); allIn = 0; lastSecond = -1; commit(); }
function remember(key, text, total) { const l = store.get(key, []); l.push(text); store.set(key, l.slice(-Math.floor(total * 0.8))); }
function unseen(key, all, text) {
  const old = new Set(store.get(key, [])), l = shuffle(all), x = l.find((e) => !old.has(text(e))) || l[0];
  remember(key, text(x), all.length); return x;
}
function endPhase() {
  const q = cur();
  if (G.phase === 'pick') {
    // Pas choisi à temps : le hasard s'en charge
    q.duel = {}; for (const p of alive()) { const f = foes(p); if (G.answers[p.id]) q.duel[p.id] = G.answers[p.id].to; else if (f.length) q.duel[p.id] = shuffle(f)[0].id; }
    begin('rush', RUSH_N * RUSH_MS + 2500); return sfx.start();
  }
  if (G.phase === 'read') return begin('question', G.secs * 1000);
  if (G.phase === 'bluff') { q.opts = bluffOptions(q.lies, q.truths, shuffle); return begin('vote', LEN.bluffVote); }
  reveal();
}
function reveal() {
  const q = cur(), votes = Object.fromEntries(Object.entries(G.answers).map(([id, a]) => [id, a.i]));
  if (q.kind === 'who' || q.kind === 'bluff') {
    const who = q.kind === 'who' && whoScores(votes), gain = who ? who.gain : bluffScores(q.opts, votes);
    q.res = q.opts.map((o, i) => ({ label: o.label, seed: o.seed, color: o.color, ok: !!o.ok, top: who ? who.top.includes(i) : !!o.ok, by: (o.by || []).map(nameOf), v: Object.keys(votes).filter((id) => votes[id] === i).map(nameOf) }));
    if (who) q.res.sort((a, b) => b.v.length - a.v.length);
    else { q.res.sort((a, b) => b.ok - a.ok || b.v.length - a.v.length); for (const o of q.opts) for (const id of o.by) if (G.players[id]) G.players[id].trapped += Object.values(votes).filter((i) => q.opts[i] === o).length; }
    for (const p of list()) { p.gain = gain[p.id] || 0; p.score += p.gain; }
  } else if (q.kind === 'duel') {
    const before = Object.fromEntries(list().map((p) => [p.id, p.score]));
    for (const p of list()) { const a = G.answers[p.id]?.a || []; p.gain = a.reduce((s, x, k) => s + rushScore(x.i === q.rush[k].ok, free() ? RUSH_MS / 2 : x.ms), 0); p.score += p.gain; }
    const d = duelScores(q.duel, Object.fromEntries(list().map((p) => [p.id, p.gain])), before);
    for (const p of list()) if (d[p.id]) { p.won = d[p.id].won; p.lost = d[p.id].lost; p.score += p.won - p.lost; if (p.won) p.duels++; }
    G.ev = Object.keys(d).filter((id) => d[id].won).sort((a, b) => d[b].won - d[a].won).map((id) => `${nameOf(id)} prend ${pts(d[id].won)} à ${nameOf(q.duel[id])}`);
    if (!G.ev.length) G.ev = ['Aucun duel gagné'];
  } else {
    const gains = [];
    for (const p of list()) {
      if (p.id === q.reader) continue;
      const a = G.answers[p.id], ok = !!a && a.i === q.ok;
      p.gain = a ? (free() ? ok * FREE_PTS : score(ok, a.ms, dur())) : 0; p.score += p.gain;
      gains.push(p.gain);
      p.streak = ok ? p.streak + 1 : 0; p.best = Math.max(p.best, p.streak);
      if (ok) { p.good++; p.time += a.ms; }
      if (G.fun && ok && p.streak % STREAK_FOR_HIT === 0 && list().length > 1) p.tok = Math.min(2, p.tok + 1);
      p.fog = '';
    }
    const r = G.players[q.reader]; if (r) { r.gain = readerScore(gains); r.score += r.gain; }
  }
  G.phase = 'reveal'; G.ready = {}; G.nextAt = Date.now() + waitMs(); sfx.reveal(); commit();
}
function lobby() { G.phase = 'lobby'; G.n = -1; G.qs = []; G.answers = {}; commit(); }
// Fin de partie : on ajoute les points au total du salon. La télé montre le podium, puis le total.
function finish() {
  const best = tms().filter((t) => t.rank === 1).map((t) => t.i);
  const won = G.teams ? list().filter((p) => best.includes(p.team)) : ranking(list()).filter((p) => p.rank === 1);
  countGame(G, 'quiz', alive().length, true);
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
  } else if (G.phase === 'ready') { if (now >= G.nextAt) next(); else live(Math.ceil((G.nextAt - now) / 1000)); }
  else if (TIMED.includes(G.phase)) {
    const left = dur() - (now - G.startedAt), here = actors();
    if (!allIn && here.length && here.every(acted)) allIn = now;
    if ((!free() && left <= -GRACE_MS) || (allIn && now - allIn > 700) || (G.phase === 'read' && !here.length)) return endPhase();
    if (free()) return;
    const s = Math.max(0, Math.ceil(left / 1000));
    if (s !== lastSecond) { if (s <= 5 && s > 0) sfx.tick(); lastSecond = s; live(s); }
  } else if (G.phase === 'reveal') {
    if (G.paused) return;
    // Tout le monde est prêt : inutile d'attendre la fin du compte à rebours
    const here = alive(), all = here.length > 0 && here.every((p) => G.ready[p.id]);
    const bar = !local && app.querySelector('.nb i'); if (bar && !free()) bar.style.width = Math.max(0, ((G.nextAt - now) / waitMs()) * 100) + '%';
    if ((!free() && now >= G.nextAt) || all) next(); else live(Math.ceil((G.nextAt - now) / 1000));
  }
}
function live(s) {
  if (local) return;
  const n = app.querySelector('[data-left]'); if (n && n.textContent !== String(s)) n.textContent = s;
  app.querySelectorAll('.bar i').forEach((b, i, all) => b.classList.toggle('on', i < Math.ceil(((s * 1000) / dur()) * all.length)));
}

function awards() {
  const fast = list().filter((p) => p.good >= 3).sort((a, b) => a.time / a.good - b.time / b.good)[0], run = list().sort((a, b) => b.best - a.best)[0], out = [];
  if (fast && !free()) out.push(['Plus rapide', fast.name, (fast.time / fast.good / 1000).toFixed(1).replace('.', ',') + ' s en moyenne']);
  const liar = list().sort((a, b) => b.trapped - a.trapped)[0], bad = list().sort((a, b) => b.hits - a.hits)[0];
  if (run && run.best > 1) out.push(['Meilleure série', run.name, run.best + " d'affilée"]);
  if (liar && liar.trapped) out.push(['Roi du bluff', liar.name, plural(liar.trapped, 'victime')]);
  const duo = list().sort((a, b) => b.duels - a.duels)[0]; if (duo && duo.duels) out.push(['Terreur des duels', duo.name, plural(duo.duels, 'victoire')]);
  if (G.teams) { const b = ranking(list())[0]; out.unshift(['Meilleur joueur', b.name, pts(b.score) + ' points']); }
  if (bad && bad.hits) out.push(['Le plus fourbe', bad.name, plural(bad.hits, 'coup bas', 'coups bas')]);
  return out;
}
const soon = () => { clearTimeout(sendTimer); sendTimer = setTimeout(push, 80); };
function push() {
  const q = cur(), c = chef(), show = G.phase === 'reveal', timed = TIMED.includes(G.phase);
  const state = {
    game: 'quiz', mode: G.mode, paused: !!G.paused, note: (show && q.note) || '', wait: waitMs(), aw: G.phase === 'podium' ? awards() : [], tot: ['lobby', 'podium'].includes(G.phase) && G.tally.n ? { n: G.tally.n, l: totals(G.tally) } : null,
    phase: G.phase, count: G.count, fun: G.fun, aloud: G.aloud, young: !!G.young, free: free(), teams: G.teams, tms: tms(), len: dur(), ev: show ? G.ev : [], n: G.n, total: G.qs.length || G.count, secs: G.secs, chef: c ? c.id : null,
    left: timed ? Math.max(0, dur() - (Date.now() - G.startedAt)) : show && !G.paused ? Math.max(0, G.nextAt - Date.now()) : 0,
    q: q && (timed || show) ? {
      kind: q.kind, text: G.phase === 'pick' ? '' : q.text, theme: q.theme, level: q.level || 0, reader: q.reader || null, duel: q.duel || null, rush: q.rush && G.phase !== 'pick' ? q.rush.map((x) => ({ text: x.text, opts: x.opts, ok: x.ok })) : null, res: show ? q.res || null : null,
      opts: ['read', 'bluff', 'pick'].includes(G.phase) ? [] : q.kind === 'who' ? q.opts : q.kind === 'bluff' ? q.opts.map((o) => ({ label: o.label, by: o.by })) : q.opts,
    } : null,
    ok: show ? q.ok : null,
    players: ranking(list()).map((p) => ({ id: p.id, name: p.name, seed: p.seed, color: p.color, score: p.score, team: p.team, won: p.won, lost: p.lost, gain: p.gain, r: !!(show && G.ready[p.id]), rank: p.rank, streak: p.streak, tok: p.tok, fog: p.fog, robbed: p.robbed, bad: q?.bad?.[p.id] || 0, ra: show && q.rush ? (G.answers[p.id]?.a || []).map((x) => x.i) : null, a: G.phase === 'rush' ? (acted(p) ? true : null) : q?.rush && show ? null : G.phase === 'pick' ? (G.answers[p.id] ? true : null) : G.phase === 'bluff' ? (q.lies[p.id] ? true : null) : G.answers[p.id] ? (show ? G.answers[p.id].i : true) : null, ms: show && G.answers[p.id] ? G.answers[p.id].ms : 0 })),
  };
  room.send('state', state);
  if (local) local.onState(state);
}

function onClick(e) {
  const g = e.target.closest('[data-game]'); if (g) { unlock(); return swap(g.dataset.game); }
  const b = e.target.closest('[data-do]'); if (!b) return;
  unlock();
  const a = b.dataset.do;
  if (a === 'next' && G.phase === 'lobby') document.documentElement.requestFullscreen?.().catch(() => {});
  ctl(a);
}
function ctl(a) {
  if (a === 'board') { G.board = !G.board; G.boardAt = 0; draw(); }
  if (a === 'next') advance();
  if (a === 'pause') { G.paused = !G.paused; if (!G.paused) G.nextAt = Date.now() + 5000; draw(); soon(); }
  if (a === 'count') { G.count = { 10: 20, 20: 30, 30: 10 }[G.count]; draw(); soon(); }
  if (a === 'secs') { G.secs = { 10: 15, 15: 20, 20: 30, 30: 10 }[G.secs]; draw(); soon(); }
  if (a === 'level' && G.phase === 'lobby') { G.young = !G.young; store.set('qm-young', G.young); draw(); soon(); }
  if (a === 'free' && G.phase === 'lobby' && G.young) { G.free = !G.free; store.set('qm-free', G.free); draw(); soon(); }
  if (a === 'aloud') { G.aloud = !G.aloud; store.set('qm-aloud', G.aloud); draw(); soon(); }
  if (a === 'fun') { G.fun = !G.fun; draw(); soon(); }
  if (a === 'teams') { G.teams = { 0: 2, 2: 3, 3: 4, 4: 0 }[G.teams]; dealTeams(); draw(); soon(); }
  if (a === 'theme') { cycleLook(); draw(); }
  if (a === 'sound') { sound = !sound; setSound(sound); draw(); }
  return sound;
}

const net = (p) => p.gain + p.won - p.lost;
const plural = (n, a, b = a + 's') => `${n} ${n > 1 ? b : a}`;
const totalOf = (p) => (G.tally.n ? `<small>${pts(G.tally.p[p.id]?.pts || 0)} au total</small>` : '');
const chip = (p, extra = '') => `<div class="pl ${Date.now() - p.seen < ALIVE_MS ? '' : 'off'}" style="--c:${p.color}">${creature(p.seed, p.color)}<div><b>${dot(p)}${esc(p.name)}</b>${extra}</div></div>`;
const dot = (p) => (G.teams && TEAMS[p.team] ? `<i class="dot" style="background:${TEAMS[p.team].color}"></i>` : '');
const teamBar = () => (G.teams ? `<div class="tbar">${tms().map((t) => `<div style="--c:${TEAMS[t.i].color}"><span>${t.rank}</span><b>${TEAMS[t.i].name}</b>${t.mult > 1 ? `<small>x${t.mult.toFixed(1).replace('.', ',').replace(',0', '')}</small>` : ''}<strong>${pts(t.score)}</strong></div>`).join('')}</div>` : '');
const evLine = () => (G.ev.length ? `<p class="ev">${(cur().duel ? G.ev.slice(0, 4) : G.ev.slice(-3)).map(esc).join('. ')}${cur().duel && G.ev.length > 4 ? '...' : ''}</p>` : '');

function draw() {
  if (local) return;
  app.innerHTML = `<main class="tv ${G.phase}">${views[G.phase]()}${TIMED.includes(G.phase) ? pass() : ''}</main>${online ? '' : '<div class="net">Connexion en cours...</div>'}`;
  if (TIMED.includes(G.phase)) { const s = Math.max(0, Math.ceil((dur() - (Date.now() - G.startedAt)) / 1000)); live(s); }
}
const head = (q) => `<header><span class="cy">${esc(q.theme)}${q.level ? ', ' + LEVELS[q.level].toLowerCase() : ''}</span><span class="nw">Question ${G.n + 1} sur ${G.qs.length}</span></header>`;
const pass = () => (free() ? '<button class="pass" data-do="next">Continuer sans attendre</button>' : '');
const timer = () => free() ? '' : `<div class="time"><span>Temps</span><div class="bar">${'<i></i>'.repeat(20)}</div><span class="sec" data-left></span></div>`;
const doers = (t) => { const ps = list(); return `<div class="row" style="--k:${ps.length > 6 ? Math.min(8, Math.ceil(ps.length / (ps.length > 8 ? 2 : 1))) : 6}">${ps.map((p) => chip(p, `<small>${acted(p) ? t : '...'}</small>`)).join('')}</div>`; };
const nextBar = () => `<footer>${free() ? '' : `<button data-do="pause">${G.paused ? 'Reprendre' : 'Pause'}</button>`}<div class="nx"><p><span>${free() ? 'Suite quand tout le monde est prêt' : G.paused ? 'En pause' : `${G.n + 1 < G.qs.length ? 'Question suivante' : 'Podium'} dans <span class="ye" data-left></span> s`}</span><span>${Object.keys(G.ready).length} sur ${alive().length} prêts</span></p>${free() ? '' : `<div class="nb"><i></i></div>`}</div><button class="go" data-do="next">${G.n + 1 < G.qs.length ? 'Suivante' : 'Podium'}</button></footer>`;
const special = () => {
  // Au-delà de 10 choix, on garde la vérité et ceux qui ont eu des votes
  const q = cur(), res = q.res.length > 10 ? q.res.filter((r) => r.ok || r.v.length) : q.res, n = res.length;
  return `<header><span class="cy">${esc(q.theme)}</span><span class="nw">${G.n + 1} sur ${G.qs.length}</span></header><h1 class="qs">${esc(q.text)}</h1>
    <div class="res ${n > 5 ? 'two' : ''} ${n > 10 ? 'many' : ''}">${res.map((r) => `<div class="${r.top ? 'top' : ''}">${r.color ? creature(r.seed, r.color) : ''}<p><b>${esc(r.label)}</b>${q.kind === 'bluff' ? `<small>${r.ok ? 'La vérité' : r.by.length ? 'Bluff de ' + r.by.map(esc).join(' et ') : 'Bluff du jeu'}</small>` : ''}</p><span>${r.v.length ? `${r.v.map(esc).join(', ')}` : 'Personne'}</span><strong>${r.v.length}</strong></div>`).join('')}</div>
    ${q.note ? `<p class="note">${esc(q.note)}</p>` : ''}${evLine()}${n <= 6 ? teamBar() : ''}${nextBar()}`;
};
const views = {
  lobby() {
    const ps = list();
    return `<div class="lob"><div class="qr">${qrSvg(G.code)}<p>ou le code <b>${G.code}</b></p></div>
      <div class="lobr"><h1>${skull()}<span>Quiz de la muerte</span></h1><div class="scan"><p class="big">Scanne le QR code pour jouer</p>${gameTabs('quiz', 'data-game')}</div>
      <p class="cy">${ps.length ? plural(ps.length, 'joueur') + (ps.length > 1 ? ' connectés' : ' connecté') : 'On attend les joueurs...'}</p>
      <div class="pls">${(G.teams ? ps.sort((a, b) => a.team - b.team) : ps).map((p) => chip(p, G.teams ? `<small>${TEAMS[p.team].name}</small>` : totalOf(p))).join('')}</div></div></div>
      <footer><div class="opt2"><button data-do="level">${levelLabel(G.young)}</button><button data-do="count">${G.count} questions</button>${G.young ? `<button data-do="free">${freeLabel(G.free)}</button>` : ''}${free() ? '' : `<button data-do="secs">${G.secs} s</button>`}<button data-do="teams">${G.teams ? G.teams + ' équipes' : 'Sans équipe'}</button><button data-do="fun">Surprises : ${G.fun ? 'oui' : 'non'}</button>${G.fun ? `<button data-do="aloud">Lecture : ${G.aloud ? 'oui' : 'non'}</button>` : ''}<button data-do="sound">Son ${sound ? 'activé' : 'coupé'}</button><button data-do="theme">${themeLabel()}</button></div><button class="go" data-do="next" ${ps.length ? '' : 'disabled'}>Lancer</button></footer>`;
  },
  ready: () => `<div class="mid">${skull()}<h1>Préparez-vous</h1><div class="huge" data-left>3</div></div>`,
  pick() {
    const q = cur();
    return `${head(q)}${timer()}<h1 class="qt">Le duel</h1><p class="big cen">Choisissez votre duelliste sur le téléphone.<br>Ensuite, 4 questions à toute vitesse. Le meilleur prend les points de l'autre.</p>${doers('A choisi')}`;
  },
  rush() {
    const q = cur(), ps = alive();
    return `${head(q)}${timer()}<h1 class="qt">4 questions, chacun à son rythme !</h1>
      <div class="rc ${ps.length > 8 ? 'two' : ''}">${ps.map((p) => { const k = G.answers[p.id]?.a.length || 0; return `<div>${creature(p.seed, p.color)}<b>${dot(p)}${esc(p.name)}</b><span>contre ${esc(nameOf(q.duel[p.id]))}</span><em>${Array.from({ length: RUSH_N }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</em></div>`; }).join('')}</div>`;
  },
  read() {
    const q = cur(), r = G.players[q.reader];
    return `${head(q)}<div class="mid">${creature(r.seed, r.color)}<h1>Écoutez ${esc(r.name)}</h1><p class="big">La question n'est que sur son téléphone. ${free() ? 'Les réponses arrivent quand c\'est lu.' : 'Le chrono part quand c\'est lu.'}</p></div>${timer()}`;
  },
  bluff() {
    const q = cur();
    return `${head(q)}${timer()}<h1 class="qt">${esc(q.text)}</h1><p class="big cen">Inventez une fausse réponse crédible sur votre téléphone. Le but : piéger les autres.</p>${doers('Envoyé')}`;
  },
  vote() {
    const q = cur(), n = q.opts.length;
    return `${head(q)}${timer()}<h1 class="qt">${esc(q.text)}</h1><div class="vt ${n > 8 ? 'many' : ''}">${q.opts.map((o) => `<div>${o.color ? creature(o.seed, o.color) : ''}<span>${esc(o.label)}</span></div>`).join('')}</div>${n > 8 ? `<p class="cy cen">${actors().filter(acted).length} votes sur ${actors().length}</p>` : doers('A voté')}`;
  },
  question() {
    const q = G.qs[G.n], ps = list(), k = ps.length > 6 ? Math.min(8, Math.ceil(ps.length / (ps.length > 8 ? 2 : 1))) : 6;
    return `<header><span class="cy">${esc(q.theme)}, ${LEVELS[q.level].toLowerCase()}</span><span>Question ${G.n + 1} sur ${G.qs.length}</span></header>
      ${timer()}
      <h1 class="qt">${q.kind === 'reader' ? `Question lue par ${esc(nameOf(q.reader))}` : esc(q.text)}</h1>
      <div class="opts">${q.opts.map((o, i) => `<div class="opt o${i}"><b>${LETTERS[i]}</b><span>${esc(o)}</span></div>`).join('')}</div>
      <div class="row" style="--k:${k}">${ps.sort((a, b) => b.score - a.score || a.joined - b.joined).map((p) => chip(p, `<small>${G.answers[p.id] ? 'Répondu' : pts(p.score)}</small>`).replace('class="pl', `class="pl ${G.answers[p.id] ? 'done' : ''}`)).join('')}</div>`;
  },
  reveal() {
    if (cur().res) return special();
    const q = G.qs[G.n], ps = ranking(list()), good = ps.filter((p) => G.answers[p.id]?.i === q.ok).length, max = Math.max(1, ps[0]?.score || 1);
    const answers = q.rush ? `<div class="ra ${ps.length > 8 ? 'two' : ''}">${q.rush.map((x, k) => `<div><p>${esc(x.text)}</p><b>${esc(x.opts[x.ok])}</b><small>${ps.filter((p) => G.answers[p.id]?.a[k]?.i === x.ok).length} sur ${ps.length}</small></div>`).join('')}</div>` : '';
    return `<header><span class="cy">${esc(q.text)}</span><span class="nw">${G.n + 1} sur ${G.qs.length}</span></header>
      ${answers || `<div class="right o${q.ok}"><b>${LETTERS[q.ok]}</b><span>${esc(q.opts[q.ok])}</span><small>${plural(good, 'bonne réponse', 'bonnes réponses')} sur ${ps.length - (q.reader ? 1 : 0)}</small></div>`}
      ${q.note ? `<p class="note">${esc(q.note)}</p>` : ''}
      ${evLine()}${teamBar()}
      <div class="rank ${ps.length > 8 ? 'two' : ''}">${ps.map((p) => `<div class="rk" style="--c:${p.color}"><span>${p.rank}</span>${creature(p.seed, p.color)}<div class="ln"><i style="width:${Math.max(2, (p.score / max) * 100)}%"></i><b>${dot(p)}${esc(p.name)}</b></div><span class="sc">${pts(p.score)}</span><span class="gn ${net(p) > 0 ? 'plus' : ''}">${signed(net(p))}</span></div>`).join('')}</div>
      ${nextBar()}`;
  },
  podium() {
    if (G.board) return `${totalScreen(G.tally)}<footer><button data-do="board">Voir le podium</button><button data-game="${otherGame('quiz')}">Jouer au ${GAMES[otherGame('quiz')].toLowerCase()}</button><button class="go" data-do="next">On rejoue</button></footer>`;
    const ps = G.teams ? tms().map((t) => ({ ...t, team: t.i, name: 'Les ' + TEAMS[t.i].name, color: TEAMS[t.i].color, seed: t.i * 11 + 3 })) : ranking(list()), top = ps.filter((p) => p.rank === 1), h = [38, 28, 19];
    const col = (p, i) => (p ? `<div class="st" style="--c:${p.color};--h:${h[Math.min(p.rank, 3) - 1]}rem">${creature(p.seed, p.color)}<b>${esc(p.name)}</b><small>${pts(p.score)}</small><div>${p.rank}</div></div>` : '<div class="st"></div>');
    return `<div class="pod"><div class="sts">${col(ps[1])}${col(ps[0])}${col(ps[2])}</div><div class="podr">
      <h1>${top.length > 1 ? 'Égalité !' : esc(top[0]?.name || '') + (G.teams ? ' gagnent !' : ' gagne !')}</h1>
      <div class="rest">${ps.slice(3).map((p) => `<p><span>${p.rank}. ${esc(p.name)}</span><span>${pts(p.score)}</span></p>`).join('')}</div>
      <div class="aw">${awards().map(([t, n, v]) => `<p>${t} : <b>${esc(n)}</b>, ${v}</p>`).join('')}</div>
      ${G.tally.n > 1 ? '<button data-do="board">Total du salon</button>' : ''}      <button data-game="${otherGame('quiz')}">Jouer au ${GAMES[otherGame('quiz')].toLowerCase()}</button><button class="go" data-do="next">On rejoue</button></div></div>`;
  },
};
