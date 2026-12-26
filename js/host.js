import { qrSvg } from './invite.js';
import { QUESTIONS } from './questions.js';
import { openRoom } from './net.js';
import { score, ranking, pickQuestions, MAX_PLAYERS } from './rules.js';
import { esc, pts, LETTERS, LEVELS, COLORS, store, shuffle, creature, skull, stayAwake } from './common.js';
import { sfx, unlock, setSound } from './sound.js';

const SAVE = 'qm-game', REVEAL_MS = 15000, GRACE_MS = 900, ALIVE_MS = 13000;
let G, room, app, online = false, sound = true, sendTimer = 0, lastSecond = -1, allIn = 0, local = null, lastTick = Date.now();

export const savedGame = () => { const g = store.get(SAVE, null); return g && g.phase !== 'podium' && Date.now() - g.savedAt < 3 * 3600e3 && Object.keys(g.players).length ? g : null; };

// Avec `table`, pas d'écran de télé : ce moteur tourne sur le téléphone du joueur qui a lancé la partie.
// table = { id, onState, onStatus }, et la fonction renvoie de quoi lui parler en direct.
export function startHost(root, resume, table = null) {
  app = root; local = table; unlock(); stayAwake();
  if (!local) document.body.className = 'host';
  const old = resume && savedGame();
  G = old || { code: String(Math.floor(1000 + Math.random() * 9000)), phase: 'lobby', count: 20, secs: 20, players: {}, order: 0, qs: [], n: -1, answers: {} };
  G.mode = local ? 'table' : 'tv'; G.owner = local ? local.id : null;
  if (old && G.phase === 'question') { G.startedAt = Date.now(); G.answers = {}; }
  G.ready = G.ready || {};
  if (old && G.phase === 'reveal') G.nextAt = Date.now() + REVEAL_MS;
  if (old && G.phase === 'ready') G.nextAt = Date.now() + 3000;
  room = openRoom(G.code, { onMsg, onStatus: (s) => { online = s; if (s) push(); draw(); if (local) local.onStatus(s); } });
  setInterval(tick, 100);
  setInterval(push, 2000);
  if (local) return { code: G.code, send: onMsg, ctl, push };
  app.addEventListener('click', onClick);
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); advance(); } });
  draw();
}

const list = () => Object.values(G.players);
const alive = () => list().filter((p) => Date.now() - p.seen < ALIVE_MS);
const chef = () => (G.owner ? G.players[G.owner] : null) || alive().sort((a, b) => a.joined - b.joined)[0];
const dur = () => G.secs * 1000;

function onMsg(m) {
  if (!m || typeof m.id !== 'string' || m.id.length > 40) return;
  let p = G.players[m.id];
  if (m.t === 'hi') {
    if (!p) {
      if (list().length >= MAX_PLAYERS) return;
      const taken = new Set(list().map((x) => x.color));
      p = G.players[m.id] = { id: m.id, name: '', seed: 1, color: COLORS.find((c) => !taken.has(c)) || COLORS[0], score: 0, gain: 0, streak: 0, best: 0, time: 0, good: 0, joined: ++G.order, seen: 0 };
      sfx.join();
    }
    const fresh = Date.now() - p.seen > ALIVE_MS;
    const name = String(m.name || '').trim().slice(0, 12) || 'Anonyme', seed = Math.abs(Math.floor(Number(m.seed))) || 1;
    const changed = p.name !== name || p.seed !== seed;
    p.name = name; p.seed = seed; p.seen = Date.now();
    if (fresh || changed) { draw(); soon(); }
  } else if (m.t === 'bye' && p) {
    p.seen = 0; if (G.phase === 'lobby') delete G.players[m.id];
    draw(); soon();
  } else if (m.t === 'ans' && p && G.phase === 'question' && m.n === G.n && !G.answers[m.id] && [0, 1, 2, 3].includes(m.i)) {
    p.seen = Date.now();
    G.answers[m.id] = { i: m.i, ms: Math.min(Math.max(Number(m.ms) || 0, 0), dur()) };
    sfx.answer(); draw(); soon();
  } else if (m.t === 'rdy' && p && G.phase === 'reveal' && m.n === G.n) {
    p.seen = Date.now(); if (G.ready[m.id]) return;
    G.ready[m.id] = true; sfx.answer(); draw(); soon();
  } else if (m.t === 'go' && G.phase !== 'reveal' && p && chef()?.id === m.id && m.phase === G.phase && m.n === G.n) advance();
}

function advance() {
  if (G.phase === 'lobby') start();
  else if (G.phase === 'reveal') next();
  else if (G.phase === 'podium') lobby();
}
function start() {
  if (!alive().length) return;
  G.qs = pickQuestions(QUESTIONS, G.count, store.get('qm-seen', []), shuffle)
    .map(([theme, level, text, a, note]) => { const o = shuffle([0, 1, 2, 3]); return { theme, level, text, note, opts: o.map((i) => a[i]), ok: o.indexOf(0) }; });
  for (const p of list()) Object.assign(p, { score: 0, gain: 0, streak: 0, best: 0, time: 0, good: 0 });
  G.n = -1; G.phase = 'ready'; G.nextAt = Date.now() + 3000; G.paused = false;
  sfx.start(); commit();
}
function next() {
  G.paused = false;
  if (G.n + 1 >= G.qs.length) { G.phase = 'podium'; sfx.win(); return commit(); }
  G.n++; G.phase = 'question'; G.answers = {}; G.startedAt = Date.now(); allIn = 0; lastSecond = -1;
  const seen = store.get('qm-seen', []); seen.push(G.qs[G.n].text);
  store.set('qm-seen', seen.slice(-Math.floor(QUESTIONS.length * 0.8)));
  sfx.question(); commit();
}
function reveal() {
  const q = G.qs[G.n];
  for (const p of list()) {
    const a = G.answers[p.id], ok = !!a && a.i === q.ok;
    p.gain = a ? score(ok, a.ms, dur()) : 0; p.score += p.gain;
    p.streak = ok ? p.streak + 1 : 0; p.best = Math.max(p.best, p.streak);
    if (ok) { p.good++; p.time += a.ms; }
  }
  G.phase = 'reveal'; G.ready = {}; G.nextAt = Date.now() + REVEAL_MS; sfx.reveal(); commit();
}
function lobby() { G.phase = 'lobby'; G.n = -1; G.qs = []; G.answers = {}; commit(); }
function commit() { G.savedAt = Date.now(); store.set(SAVE, G); draw(); push(); }

function tick() {
  const now = Date.now(), gap = now - lastTick; lastTick = now;
  // Page mise en veille (partage du lien, appel...) : on ne compte pas ce temps comme une absence des joueurs
  if (gap > 3000) for (const p of list()) if (p.seen) p.seen += gap;
  if (G.phase === 'lobby') {
    const gone = list().filter((p) => p.id !== G.owner && now - p.seen > 30000);
    if (gone.length) { gone.forEach((p) => delete G.players[p.id]); draw(); soon(); }
  } else if (G.phase === 'ready') { if (now >= G.nextAt) next(); else live(Math.ceil((G.nextAt - now) / 1000)); }
  else if (G.phase === 'question') {
    const left = dur() - (now - G.startedAt), here = alive();
    if (!allIn && here.length && here.every((p) => G.answers[p.id])) allIn = now;
    if (left <= -GRACE_MS || (allIn && now - allIn > 700)) return reveal();
    const s = Math.max(0, Math.ceil(left / 1000));
    if (s !== lastSecond) { if (s <= 5 && s > 0) sfx.tick(); lastSecond = s; live(s); }
  } else if (G.phase === 'reveal') {
    if (G.paused) return;
    // Tout le monde est prêt : inutile d'attendre la fin du compte à rebours
    const here = alive(), all = here.length > 0 && here.every((p) => G.ready[p.id]);
    const bar = !local && app.querySelector('.nb i'); if (bar) bar.style.width = Math.max(0, ((G.nextAt - now) / REVEAL_MS) * 100) + '%';
    if (now >= G.nextAt || all) next(); else live(Math.ceil((G.nextAt - now) / 1000));
  }
}
function live(s) {
  if (local) return;
  const n = app.querySelector('[data-left]'); if (n && n.textContent !== String(s)) n.textContent = s;
  app.querySelectorAll('.bar i').forEach((b, i, all) => b.classList.toggle('on', i < Math.ceil((s / G.secs) * all.length)));
}

function awards() {
  const fast = list().filter((p) => p.good >= 3).sort((a, b) => a.time / a.good - b.time / b.good)[0], run = list().sort((a, b) => b.best - a.best)[0], out = [];
  if (fast) out.push(['Plus rapide', fast.name, (fast.time / fast.good / 1000).toFixed(1).replace('.', ',') + ' s en moyenne']);
  if (run && run.best > 1) out.push(['Meilleure série', run.name, run.best + " d'affilée"]);
  return out;
}
const soon = () => { clearTimeout(sendTimer); sendTimer = setTimeout(push, 80); };
function push() {
  const q = G.qs[G.n], c = chef(), show = G.phase === 'reveal';
  const state = {
    mode: G.mode, paused: !!G.paused, note: show ? q.note : '', wait: REVEAL_MS, aw: G.phase === 'podium' ? awards() : [],
    phase: G.phase, count: G.count, n: G.n, total: G.qs.length || G.count, secs: G.secs, chef: c ? c.id : null,
    left: G.phase === 'question' ? Math.max(0, dur() - (Date.now() - G.startedAt)) : show && !G.paused ? Math.max(0, G.nextAt - Date.now()) : 0,
    q: q && (G.phase === 'question' || show) ? { text: q.text, opts: q.opts, theme: q.theme, level: q.level } : null,
    ok: show ? q.ok : null,
    players: ranking(list()).map((p) => ({ id: p.id, name: p.name, seed: p.seed, color: p.color, score: p.score, gain: p.gain, r: !!(show && G.ready[p.id]), rank: p.rank, streak: p.streak, a: G.answers[p.id] ? (show ? G.answers[p.id].i : true) : null, ms: show && G.answers[p.id] ? G.answers[p.id].ms : 0 })),
  };
  room.send('state', state);
  if (local) local.onState(state);
}

function onClick(e) {
  const b = e.target.closest('[data-do]'); if (!b) return;
  unlock();
  const a = b.dataset.do;
  if (a === 'next' && G.phase === 'lobby') document.documentElement.requestFullscreen?.().catch(() => {});
  ctl(a);
}
function ctl(a) {
  if (a === 'next') advance();
  if (a === 'pause') { G.paused = !G.paused; if (!G.paused) G.nextAt = Date.now() + 5000; draw(); soon(); }
  if (a === 'count') { G.count = { 10: 20, 20: 30, 30: 10 }[G.count]; draw(); soon(); }
  if (a === 'secs') { G.secs = { 10: 15, 15: 20, 20: 30, 30: 10 }[G.secs]; draw(); soon(); }
  if (a === 'sound') { sound = !sound; setSound(sound); draw(); }
  return sound;
}

const plural = (n, a, b = a + 's') => `${n} ${n > 1 ? b : a}`;
const chip = (p, extra = '') => `<div class="pl ${Date.now() - p.seen < ALIVE_MS ? '' : 'off'}" style="--c:${p.color}">${creature(p.seed, p.color)}<div><b>${esc(p.name)}</b>${extra}</div></div>`;

function draw() {
  if (local) return;
  app.innerHTML = `<main class="tv ${G.phase}">${views[G.phase]()}</main>${online ? '' : '<div class="net">Connexion en cours...</div>'}`;
  if (G.phase === 'question') { const s = Math.max(0, Math.ceil((dur() - (Date.now() - G.startedAt)) / 1000)); live(s); }
}
const views = {
  lobby() {
    const ps = list();
    return `<div class="lob"><div class="qr">${qrSvg(G.code)}<p>ou le code <b>${G.code}</b></p></div>
      <div class="lobr"><h1>${skull()}<span>Quiz de la muerte</span></h1><p class="big">Scanne le QR code pour jouer</p>
      <p class="cy">${ps.length ? plural(ps.length, 'joueur') + (ps.length > 1 ? ' connectés' : ' connecté') : 'On attend les joueurs...'}</p>
      <div class="pls">${ps.map((p) => chip(p)).join('')}</div></div></div>
      <footer><button data-do="count">${G.count} questions</button><button data-do="secs">${G.secs} secondes</button><button data-do="sound">Son ${sound ? 'activé' : 'coupé'}</button><button class="go" data-do="next" ${ps.length ? '' : 'disabled'}>Lancer</button></footer>`;
  },
  ready: () => `<div class="mid">${skull()}<h1>Préparez-vous</h1><div class="huge" data-left>3</div></div>`,
  question() {
    const q = G.qs[G.n], ps = list(), k = ps.length > 6 ? Math.min(8, Math.ceil(ps.length / (ps.length > 8 ? 2 : 1))) : 6;
    return `<header><span class="cy">${esc(q.theme)}, ${LEVELS[q.level].toLowerCase()}</span><span>Question ${G.n + 1} sur ${G.qs.length}</span></header>
      <div class="time"><span>Temps</span><div class="bar">${'<i></i>'.repeat(20)}</div><span class="sec" data-left></span></div>
      <h1 class="qt">${esc(q.text)}</h1>
      <div class="opts">${q.opts.map((o, i) => `<div class="opt o${i}"><b>${LETTERS[i]}</b><span>${esc(o)}</span></div>`).join('')}</div>
      <div class="row" style="--k:${k}">${ps.sort((a, b) => b.score - a.score || a.joined - b.joined).map((p) => chip(p, `<small>${G.answers[p.id] ? 'Répondu' : pts(p.score)}</small>`).replace('class="pl', `class="pl ${G.answers[p.id] ? 'done' : ''}`)).join('')}</div>`;
  },
  reveal() {
    const q = G.qs[G.n], ps = ranking(list()), good = ps.filter((p) => G.answers[p.id]?.i === q.ok).length, max = Math.max(1, ps[0]?.score || 1);
    return `<header><span class="cy">${esc(q.text)}</span><span class="nw">${G.n + 1} sur ${G.qs.length}</span></header>
      <div class="right o${q.ok}"><b>${LETTERS[q.ok]}</b><span>${esc(q.opts[q.ok])}</span><small>${plural(good, 'bonne réponse', 'bonnes réponses')} sur ${ps.length}</small></div>
      ${q.note ? `<p class="note">${esc(q.note)}</p>` : ''}
      <div class="rank ${ps.length > 8 ? 'two' : ''}">${ps.map((p) => `<div class="rk" style="--c:${p.color}"><span>${p.rank}</span>${creature(p.seed, p.color)}<div class="ln"><i style="width:${Math.max(2, (p.score / max) * 100)}%"></i><b>${esc(p.name)}</b></div><span class="sc">${pts(p.score)}</span><span class="gn ${p.gain ? 'plus' : ''}">${p.gain ? '+' + pts(p.gain) : 0}</span></div>`).join('')}</div>
      <footer><button data-do="pause">${G.paused ? 'Reprendre' : 'Pause'}</button><div class="nx"><p><span>${G.paused ? 'En pause' : `${G.n + 1 < G.qs.length ? 'Question suivante' : 'Podium'} dans <span class="ye" data-left></span> s`}</span><span>${Object.keys(G.ready).length} sur ${alive().length} prêts</span></p><div class="nb"><i></i></div></div><button class="go" data-do="next">${G.n + 1 < G.qs.length ? 'Suivante' : 'Podium'}</button></footer>`;
  },
  podium() {
    const ps = ranking(list()), top = ps.filter((p) => p.rank === 1), h = [38, 28, 19];
    const col = (p, i) => (p ? `<div class="st" style="--c:${p.color};--h:${h[Math.min(p.rank, 3) - 1]}rem">${creature(p.seed, p.color)}<b>${esc(p.name)}</b><small>${pts(p.score)}</small><div>${p.rank}</div></div>` : '<div class="st"></div>');
    return `<div class="pod"><div class="sts">${col(ps[1])}${col(ps[0])}${col(ps[2])}</div><div class="podr">
      <h1>${top.length > 1 ? 'Égalité !' : esc(top[0]?.name || '') + ' gagne !'}</h1>
      <div class="rest">${ps.slice(3).map((p) => `<p><span>${p.rank}. ${esc(p.name)}</span><span>${pts(p.score)}</span></p>`).join('')}</div>
      <div class="aw">${awards().map(([t, n, v]) => `<p>${t} : <b>${esc(n)}</b>, ${v}</p>`).join('')}</div>
      <button class="go" data-do="next">On rejoue</button></div></div>`;
  },
};
