import { saw, mineText } from '../vu.js';
import { openRoom } from '../net.js';
import { startHost } from './host.js';
import { every, listen, onStop, nav } from '../life.js';
import { totalList } from '../tally.js';
import { bar, dot as mark, foot, endFoot, teamBoard, teamEnd, waiting, lostText } from '../ui.js';
import { bindBar } from '../menu.js';
import { probe } from '../report.js';
import { CLUE_LEN, clueProblem, PROBLEMS } from './rules.js';
import { keyOf } from './mots.js';
import { clueText, outcome } from './ui.js';
import { esc, pts, creature, petals, isNew, stayAwake, loadMe } from '../common.js';

// secret : { n, word } reçu pour moi seul, word = null pour l'imposteur. peek : le doigt est appuyé. sent : ce que j'ai fait à cette étape.
let app, room, code, me, S = null, joined = false, last = 0, t0 = 0, key = '', engine = null, born = 0, nextAt = 0;
let secret = null, asks = 0, peek = false, peeked = false, sent = null, draft = '';
const $ = (s) => app.querySelector(s), $$ = (s) => app.querySelectorAll(s);

// On arrive toujours du salon : le nom est déjà connu
export function startPlayer(root, c, auto = true) {
  app = root; code = c; document.body.className = 'phone';
  S = null; joined = false; last = 0; t0 = 0; key = ''; room = null; engine = null; secret = null; asks = 0; peek = false; peeked = false; sent = null; draft = '';
  me = loadMe();
  probe.get = () => ({ jeu: 'imposteur', partie: code, mode: S?.mode, phase: S?.phase, lance_la_partie: !!engine, dernier_message_s: last ? Math.round((Date.now() - last) / 1000) : null, moi: me.id, etat: S });
  if (auto === 'table') return;
  joined = true; stayAwake(); connect();
}
// Partie sans télé : ce téléphone tient la partie et joue aussi
export function startTable(root, resume, from = null) {
  startPlayer(root, null, 'table'); joined = true;
  engine = startHost(root, resume, { id: me.id, onState, onSecret, onStatus: () => draw() }, from); code = engine.code;
  room = { send: (_, m) => { if (m.t !== 'bye') engine.send(m); } }; connect();
}
function connect() {
  born = last = Date.now();
  if (!room) { const r = openRoom(code, { me: me.id, onState, onSecret, onStatus: (ok) => { if (ok) { hi(); tell(); } draw(); } }); room = r; onStop(() => r.close()); }
  every(hi, 4000);
  every(tick, 100);
  every(resend, 1200);
  if (engine) { hi(); engine.push(); }
  listen(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') hi(); else hide(); });
  // Le mot ne reste jamais à l'écran une fois le doigt levé, même si l'écran a changé entre-temps
  for (const e of ['pointerup', 'pointercancel', 'blur']) listen(window, e, hide);
  listen(window, 'keyup', hide);
  listen(window, 'pagehide', () => room.send('msg', { t: 'bye', id: me.id }));
  listen(window, 'pageshow', hi);
  draw();
}
const say = (t, x) => room.send('msg', { t, id: me.id, n: S?.n, ...x });
const tell = () => { const s = mineText(); if (s) room.send('msg', { t: 'vu', id: me.id, s }); };
const hi = () => room.send('msg', { t: 'hi', id: me.id, name: me.name, seed: me.seed });
const my = () => S?.players.find((p) => p.id === me.id);
const left = () => S.free ? 1e9 : S.len - (performance.now() - t0);
const TIMED = ['word', 'clue', 'talk', 'vote', 'guess'];
const playing = () => S.ids.includes(me.id);
const myTurn = () => S.phase === 'clue' && S.turn === me.id;
const known = () => secret?.n === S.n;
const nameOf = (id) => S.players.find((x) => x.id === id)?.name || '?';
const boss = () => S.chef === me.id;

function onState(s) {
  // Retour au salon, ou autre jeu : on suit, sans rescanner
  if (s.give) return;
  if (s.game && s.game !== 'imposteur') return nav.swap(s.game, { role: 'player', code });
  const round = !S || S.n !== s.n, fresh = round || S.phase !== s.phase || S.clues.length !== s.clues.length;
  last = Date.now(); if (fresh && (round || S.phase !== s.phase)) { scrollTo(0, 0); isNew(); } S = s;
  const start = performance.now() - (s.len - s.left);
  if (TIMED.includes(s.phase) && (fresh || Math.abs(start - t0) > 1500)) t0 = start;
  if (round) { peek = false; peeked = false; asks = 0; }
  if (fresh) { sent = null; draft = ''; if (myTurn()) navigator.vibrate?.(80); }
  if (s.phase === 'reveal') { nextAt = Date.now() + s.left; if (fresh) saw(keyOf({ w: s.word })); }
  if (round && s.n) need();
  draw();
}
function onSecret(s) {
  if (!s || typeof s.n !== 'number' || !(s.word === null || typeof s.word === 'string')) return;
  secret = { n: s.n, word: s.word }; if (S) { paint(); draw(); }
}
function need() { if (TIMED.includes(S?.phase) && playing() && !known()) say('need', { c: ++asks }); }
// Ce qui n'est pas arrivé repart : la demande du mot, puis mon action tant que l'hôte ne l'a pas confirmée
function resend() {
  if (!S || !my()) return;
  need();
  if (sent && !my().done && TIMED.includes(S.phase)) say(...sent);
}
function act(t, x) { if (sent || !S) return; sent = [t, { ...x }]; say(t, x); draw(); }

function paint() {
  const el = $('[data-hold]'); if (!el) return;
  el.classList.toggle('on', peek);
  el.innerHTML = !known() ? '<small>Un instant</small><b>Ton mot arrive...</b>' : !peek ? '<small>Ton mot secret</small><b>Garde le doigt appuyé</b>'
    : secret.word === null ? '<small>Tu n\'as pas de mot</small><b>Tu es l\'imposteur</b>' : `<small>Le mot secret est</small><b>${esc(secret.word)}</b>`;
}
function hide() { if (!peek) return; peek = false; paint(); const ok = $('[data-seen]'); if (ok) ok.disabled = false; }
function bindHold() {
  const el = $('[data-hold]'); if (!el) return;
  const on = () => { if (!known()) return; peek = true; peeked = true; paint(); };
  el.onpointerdown = (e) => { if (e.button) return; on(); };
  el.onkeydown = (e) => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); on(); } };
  el.oncontextmenu = (e) => e.preventDefault();
  paint();
}
function tick() {
  banner();
  if (!S) return draw();
  const nx = $('[data-next]');
  if (nx) {
    const ms = Math.max(0, nextAt - Date.now()), r = S.players.filter((p) => p.r).length;
    nx.textContent = S.free ? (boss() ? 'Passe à la suite quand tu veux' : `${nameOf(S.chef)} passe à la suite`) : S.paused ? 'En pause' : `${S.last ? 'Podium' : 'Manche suivante'} dans ${Math.ceil(ms / 1000)} s`;
    $('[data-rd]').textContent = r ? `${r} prêt${r > 1 ? 's' : ''}` : '';
    if (!S.paused && !S.free) $('.nb i').style.width = (ms / S.wait) * 100 + '%';
  }
  const an = $('[data-ans]'), l = S.players.filter((p) => S.ids.includes(p.id) && !p.off);
  if (an) an.textContent = `${l.filter((p) => p.done).length} sur ${l.length} ${S.phase === 'vote' ? 'ont voté' : S.phase === 'word' ? 'ont vu leur mot' : 'sont prêts'}`;
  if (!TIMED.includes(S.phase)) return;
  const s = Math.max(0, Math.ceil(left() / 1000)), n = $('[data-left]');
  if (n && n.textContent !== String(s)) { n.textContent = s; $$('.bar i').forEach((b, i, a) => b.classList.toggle('on', i < Math.ceil(((s * 1000) / S.len) * a.length))); }
  // Temps écoulé : ce qui est déjà tapé part, si c'est valable
  if (left() <= 0 && draft.trim() && !sent) { if (myTurn() && !S.oral && !problem(draft)) act('clue', { i: S.clues.length, w: draft.trim() }); else if (S.phase === 'guess' && S.imp === me.id) act('guess', { w: draft.trim() }); }
}
// Le bandeau vit hors de l'écran de jeu, pour ne pas fermer le clavier en pleine saisie
function banner() {
  const lost = joined && S && Date.now() - last > 9000; let b = document.querySelector('.lost');
  if (!lost) return b?.remove();
  if (!b) { b = document.createElement('div'); b.className = 'net lost'; document.body.append(b); }
  const t = lostText(S); if (b.textContent !== t) b.textContent = t;
}
const problem = (w) => clueProblem(w, known() ? secret.word : null, S.clues.map((c) => c.w));
function draw() {
  if (!joined) return;
  const p = my(), ph = S?.phase;
  // On ne redessine que si l'écran change, pour ne jamais perdre un appui ni le clavier
  const k = JSON.stringify([ph, S?.n, !!p, S?.chef === me.id, !S && Date.now() - born > 7000, S?.clues.length, sent, ph === 'word' && known(), ph === 'podium' && [S.chef, S.players.length], ph === 'reveal' && [p?.r, S.paused, S.players.map((x) => x.name)]]);
  if (k === key) return; key = k;
  app.innerHTML = `<div class="ph im ${ph || ''}">${!S || !p || !views[ph] ? waiting(S, code, Date.now() - born > 7000) : views[ph](p) + pass()}</div>`;
  const ft = $('.ft'), ps = $('.pass'); if (ft && ps) ft.append(ps);
  bindBar(app, () => ({ S, me, code, engine, hi, send: say }));
  bindHold();
  const on = (s, f) => $$(s).forEach((b) => { b.onclick = () => f(b); });
  on('[data-seen]', () => act('rdy', { p: 'word' })); on('[data-talk]', () => act('rdy', { p: 'talk' }));
  on('[data-said]', () => act('clue', { i: S.clues.length })); on('[data-to]', (b) => act('vote', { to: b.dataset.to }));
  on('[data-home]', (b) => { nav.page = b.dataset.home; say('salon'); }); on('[data-pause]', () => say('pause'));
  on('[data-rdy]', (b) => { b.disabled = true; b.textContent = 'On attend la suite'; say('rdy', { p: 'reveal' }); });
  on('[data-go]', (b) => { b.disabled = true; setTimeout(() => { b.disabled = false; }, 1500); say('go', { phase: S.phase, i: S.clues.length }); });
  const f = $('form'); if (f) {
    const el = f.querySelector('input'), err = f.querySelector('[role=status]');
    el.value = draft; el.oninput = () => { draft = el.value; err.textContent = ''; };
    f.onsubmit = (e) => { e.preventDefault(); const w = draft.trim();
      if (S.phase === 'guess') { if (w) { el.blur(); act('guess', { w }); } return; }
      const bad = problem(w); if (bad) { err.textContent = PROBLEMS[bad]; return; }
      el.blur(); act('clue', { i: S.clues.length, w }); };
  }
  tick();
}
const top = (p) => bar(S.phase === 'podium' ? "L'imposteur, terminé" : `Manche ${S.k + 1} sur ${S.rounds}`, pts(p.score));
const clock = () => S.free ? '<p class="cy">Prenez votre temps</p>' : `<div class="time"><div class="bar">${'<i></i>'.repeat(20)}</div><span data-left></span></div>`;
const count = () => '<p class="cen" data-ans></p>';
const pass = () => (S.free && boss() && TIMED.includes(S.phase) ? '<button class="pass" data-go>Continuer sans attendre</button>' : '');
const hold = () => (playing() ? '<button type="button" class="hold1" data-hold></button>' : '<p class="cen">Une manche est en cours. Tu joues à la prochaine.</p>');
const cat = () => `<p class="cen">Catégorie : <b class="ye">${esc(S.cat)}</b></p>`;
const row = (id, right, cls = '', small = '') => { const x = S.players.find((y) => y.id === id); return `<div class="${cls}">${creature(x?.seed || 1, x?.color)}<p><b>${x ? mark(x, S.teams) : ''}${id === me.id ? 'Toi' : esc(x?.name || '?')}</b>${small ? `<small>${small}</small>` : ''}</p><span>${right}</span></div>`; };
const clues = () => `<div class="rs">${S.ids.map((id) => row(id, clueText(S.clues, id, S.turn === id), S.turn === id ? 'top' : '')).join('')}</div>`;
const word1 = (id, label, ph, btn) => `<form class="lie" autocomplete="off"><label for="${id}">${label}</label><input id="${id}" maxlength="${id === 'gs' ? 40 : CLUE_LEN}" placeholder="${ph}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><p class="alert" role="status"></p><button class="go">${btn}</button></form>`;
const board = () => `${teamBoard(S.teams, S.tms)}<div class="tb">${S.players.map((x) => `<div class="${x.id === me.id ? 'meu' : ''}"><span>${x.rank}</span>${creature(x.seed, x.color)}<b>${mark(x, S.teams)}${esc(x.name)}</b><span>${pts(x.score)}</span>${S.phase === 'reveal' ? `<span class="g ${x.gain ? 'ye' : ''}">${x.gain ? '+' + pts(x.gain) : 0}</span>` : ''}</div>`).join('')}</div>`;
const verdict = (p) => {
  const mine = S.imp === me.id, good = S.votes[me.id] === S.imp;
  if (S.res.cancel) return 'Manche annulée';
  if (!playing()) return 'À toi de jouer bientôt';
  return mine ? (!S.res.caught ? 'Ni vu ni connu !' : S.res.guessed ? 'Sauvé de justesse !' : 'Démasqué !') : good ? 'Bien vu !' : S.res.caught && p.gain ? 'Les autres ont vu clair' : 'Tu t\'es fait avoir !';
};
const views = {
  word: (p) => `${top(p)}${clock()}<div class="mid"><p>La catégorie</p><h1>${esc(S.cat)}</h1>${hold()}${playing() ? '<p class="mut">Le mot se cache dès que tu lèves le doigt. Tu pourras le revoir à tout moment.</p>' : ''}</div>
    ${playing() ? `<div class="ft">${count()}<button class="go" data-seen ${sent || !peeked ? 'disabled' : ''}>${sent ? 'On attend les autres' : "C'est vu"}</button></div>` : '<div class="ft"></div>'}`,
  clue: (p) => `${top(p)}${clock()}${cat()}${hold()}${!myTurn() ? `<h1>Au tour de ${esc(nameOf(S.turn))}</h1>`
    : sent ? "<h1>C'est parti !</h1>" : S.oral ? "<h1>À toi ! Dis un seul mot à voix haute</h1><button class=\"go\" data-said>C'est dit</button>" : word1('cl', '<b>À toi ! Un indice, un seul mot</b>', 'Ton indice', 'Envoyer')}${clues()}<div class="sp"></div>`,
  talk: (p) => `${top(p)}${clock()}<h1>Qui est l'imposteur ?</h1><p>Discutez, accusez, défendez-vous.</p>${cat()}${hold()}${clues()}<div class="sp"></div>
    ${playing() ? `<div class="ft">${count()}<button class="go" data-talk ${sent ? 'disabled' : ''}>${sent ? 'On attend les autres' : 'Prêt à voter'}</button></div>` : '<div class="ft"></div>'}`,
  vote: (p) => `${top(p)}${clock()}<h1>Qui est l'imposteur ?</h1>${!playing() ? hold() : `<div class="pa vo">${S.ids.filter((id) => id !== me.id).map((id) => { const x = S.players.find((y) => y.id === id), c = S.oral ? '' : clueText(S.clues, id), to = sent?.[1].to; return `<button type="button" class="opt ${to === id ? 'sel' : to ? 'dim' : ''}" data-to="${esc(id)}" ${sent ? 'disabled' : ''}>${creature(x?.seed || 1, x?.color)}<span>${esc(x?.name || '?')}${c ? `<small>${c}</small>` : ''}</span></button>`; }).join('')}</div>`}<div class="sp"></div><div class="ft">${count()}</div>`,
  guess: (p) => `${top(p)}${clock()}${S.imp === me.id ? `<h1>Démasqué !</h1><p>Dernière chance : quel était le mot secret ?</p>${cat()}${sent ? '<p class="cen">Réponse envoyée...</p>' : word1('gs', '<b>Le mot secret</b>', 'Ta réponse', 'Je tente')}${clues()}`
    : `<div class="mid"><div class="giant">${creature(S.players.find((x) => x.id === S.imp)?.seed || 1, S.players.find((x) => x.id === S.imp)?.color)}</div><h1>${esc(nameOf(S.imp))} était l'imposteur</h1><p>S'il trouve le mot secret, il marque quand même.</p></div>`}<div class="sp"></div>${S.free && boss() ? '<div class="ft"></div>' : ''}`,
  reveal: (p) => `${top(p)}<div class="tres ${p.gain ? 'good' : 'bad'}"><div class="rea ${p.gain ? 'yay' : 'nay'}">${creature(p.seed, p.color)}</div><h1>${verdict(p)}</h1><span class="n">${p.gain ? '+' + pts(p.gain) : 0}</span></div>
    <div class="card im1"><p>Le mot secret : <b class="ye">${esc(S.word)}</b></p><p>${esc(outcome({ res: S.res, imp: S.imp, guess: S.guess, name: nameOf }))}</p></div>
    ${S.res.cancel ? '' : `<div class="rs">${S.ids.map((id) => row(id, S.votes[id] ? 'vote <b>' + (S.votes[id] === me.id ? 'toi' : esc(nameOf(S.votes[id]))) + '</b>' : 'pas de vote', id === S.imp ? 'top' : '', [id === S.imp ? "L'imposteur" : '', S.oral ? '' : clueText(S.clues, id)].filter(Boolean).join(' : '))).join('')}</div>`}${board()}<div class="sp"></div>${foot(S, p, boss(), S.last ? 'Voir le podium' : 'Manche suivante')}`,
  podium: (p) => { const w = S.players.filter((x) => x.rank === 1); return `${top(p)}${petals()}<div class="win"><div class="giant">${creature(w[0].seed, w[0].color, true)}</div><h1>${S.teams ? teamEnd(S.tms, p.team) : w.length > 1 ? 'Égalité\u00a0!' : p.rank === 1 ? 'Tu gagnes !' : esc(w[0].name) + ' gagne\u00a0!'}</h1></div>
    ${board()}${S.aw.map(([t, n, v]) => `<p>${esc(t)} : <b class="ye">${esc(n)}</b>, ${esc(v)}</p>`).join('')}${totalList(S.tot, me.id)}<div class="sp"></div>${endFoot(S, boss())}`; },
};
