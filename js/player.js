import { openRoom } from './net.js';
import { esc, pts, LETTERS, LEVELS, store, creature, stayAwake } from './common.js';

let app, room, code, me, S = null, joined = false, last = 0, t0 = 0, mine = null, key = '';
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export function startPlayer(root, c) {
  app = root; code = c; document.body.className = 'phone';
  me = store.get('qm-me', null) || { id: uid(), name: '', seed: 1 + Math.floor(Math.random() * 1e6) };
  form();
}
function form() {
  app.innerHTML = `<form class="ph join"><p class="cy">Partie ${esc(code)}</p><h1>Ton nom de joueur</h1>
    <label for="nm">Prénom ou surnom, 12 lettres maxi</label><input id="nm" maxlength="12" autocomplete="off" required value="${esc(me.name)}">
    <div class="pick"><span id="cr"></span><button type="button" id="re">Changer de créature</button></div>
    <div class="sp"></div><button class="go">Je suis prêt</button></form>`;
  const paint = () => { app.querySelector('#cr').innerHTML = creature(me.seed, '#ffd23f'); };
  paint();
  app.querySelector('#re').onclick = () => { me.seed = 1 + Math.floor(Math.random() * 1e6); paint(); };
  app.querySelector('form').onsubmit = (e) => {
    e.preventDefault(); const n = app.querySelector('#nm').value.trim(); if (!n) return;
    me.name = n; store.set('qm-me', me); joined = true; stayAwake(); connect();
  };
}
function connect() {
  last = Date.now();
  room = openRoom(code, { onState, onStatus: (ok) => { if (ok) hi(); draw(); } });
  setInterval(hi, 4000);
  setInterval(tick, 100);
  setInterval(resend, 1200);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') hi(); });
  addEventListener('pagehide', () => room.send('msg', { t: 'bye', id: me.id }));
  addEventListener('pageshow', hi);
  draw();
}
const hi = () => room.send('msg', { t: 'hi', id: me.id, name: me.name, seed: me.seed });
const my = () => S?.players.find((p) => p.id === me.id);
function resend() { if (S?.phase === 'question' && mine && mine.n === S.n && !my()?.a) room.send('msg', { t: 'ans', id: me.id, ...mine }); }
function onState(s) {
  const fresh = !S || S.phase !== s.phase || S.n !== s.n;
  last = Date.now(); S = s;
  if (s.phase === 'question' && fresh) { t0 = performance.now() - (s.secs * 1000 - s.left); mine = null; }
  if (s.phase === 'reveal' && fresh && my()?.gain) navigator.vibrate?.(80);
  draw();
}
const left = () => S.secs * 1000 - (performance.now() - t0);
function tick() {
  if (Date.now() - last > 9000 !== !!app.querySelector('.lost')) draw(true);
  if (S?.phase !== 'question') return;
  const s = Math.max(0, Math.ceil(left() / 1000)), n = app.querySelector('[data-left]');
  if (n && n.textContent !== String(s)) { n.textContent = s; app.querySelectorAll('.bar i').forEach((b, i, l) => b.classList.toggle('on', i < Math.ceil((s / S.secs) * l.length))); }
  if (left() <= 0) app.querySelectorAll('.pa button').forEach((b) => { b.disabled = true; });
}
function draw(force) {
  if (!joined) return;
  const lost = Date.now() - last > 9000, p = my();
  // On ne redessine que si l'écran change, pour ne jamais perdre un appui
  const k = JSON.stringify([lost, S?.phase, S?.n, mine, S?.chef === me.id, p?.score, p?.rank, p?.color, S?.phase === 'lobby' && S.players.length]);
  if (!force && k === key) return; key = k;
  app.innerHTML = `<div class="ph ${S?.phase || ''}">${!S || !p ? wait() : views[S.phase](p)}</div>${lost ? '<div class="net lost">La télé ne répond plus, on réessaie...</div>' : ''}`;
  app.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => answer(+b.dataset.i); });
  const go = app.querySelector('[data-go]'); if (go) go.onclick = () => { go.disabled = true; setTimeout(() => { go.disabled = false; }, 1500); room.send('msg', { t: 'go', id: me.id, phase: S.phase, n: S.n }); };
  if (S?.phase === 'question') tick();
}
function answer(i) {
  if (mine || S.phase !== 'question' || left() <= 0) return;
  mine = { n: S.n, i, ms: Math.round(performance.now() - t0) };
  room.send('msg', { t: 'ans', id: me.id, ...mine }); draw();
}
const wait = () => `<div class="mid"><h1>${S && S.players.length >= 16 ? 'La partie est complète' : 'On cherche la télé...'}</h1><p>Partie ${esc(code)}</p></div>`;
const top = (p) => `<header><span class="who">${creature(p.seed, p.color)}${esc(p.name)}</span><span>${pts(p.score)} pts</span></header>`;
const lead = (t) => (S.chef === me.id ? `<button class="go" data-go>${t}</button>` : '');
const views = {
  lobby: (p) => `<div class="mid"><div class="giant">${creature(p.seed, p.color)}</div><h1>${esc(p.name)}, t'es dedans !</h1><p>${S.chef === me.id ? "Tu es le premier arrivé, c'est toi qui lances quand tout le monde est là." : 'Regarde la télé, ça va commencer.'}</p></div>${lead('Lancer la partie')}`,
  ready: (p) => `${top(p)}<div class="mid"><h1>Prépare tes pouces</h1></div>`,
  question: (p) => `${top(p)}<div class="time"><div class="bar">${'<i></i>'.repeat(20)}</div><span data-left></span></div>
    <p class="cy">${esc(S.q.theme)}, ${LEVELS[S.q.level].toLowerCase()}</p><h1>${esc(S.q.text)}</h1>
    <div class="pa">${S.q.opts.map((o, i) => `<button data-i="${i}" class="opt o${i} ${mine ? (mine.i === i ? 'sel' : 'dim') : ''}" ${mine ? 'disabled' : ''}><b>${LETTERS[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>`,
  reveal: (p) => {
    const ok = p.a === S.ok, above = S.players.filter((x) => x.score > p.score).pop();
    return `${top(p)}<div class="mid res ${ok ? 'good' : 'bad'}"><h1>${ok ? 'Bien joué !' : p.a === null ? 'Trop tard !' : 'Raté !'}</h1><div class="huge">${ok ? '+' + pts(p.gain) : '0'}</div>
      <p>${ok ? `Répondu en ${(p.ms / 1000).toFixed(1).replace('.', ',')} s` : `C'était ${LETTERS[S.ok]}, ${esc(S.q.opts[S.ok])}`}</p>${p.streak > 1 ? `<p class="ye">${p.streak} bonnes réponses d'affilée</p>` : ''}
      <p class="pos">${p.rank === 1 ? 'Tu es en tête' : `${p.rank}e, à ${pts(above.score - p.score)} points derrière ${esc(above.name)}`}</p></div>${lead(S.n + 1 < S.total ? 'Question suivante' : 'Voir le podium')}`;
  },
  podium: (p) => `${top(p)}<div class="mid"><div class="giant">${creature(p.seed, p.color)}</div><h1>${p.rank === 1 ? 'Victoire !' : `Tu finis ${p.rank}e`}</h1><p>${pts(p.score)} points</p></div>${lead('On rejoue')}`,
};
