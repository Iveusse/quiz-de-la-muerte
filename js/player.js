import { saw, mineText } from './vu.js';
import { flag } from './ui.js';
import { RUSH_N, RUSH_MS, fogMs } from './rules.js';
import { openRoom } from './net.js';
import { startHost } from './host.js';
import { every, listen, onStop, nav } from './life.js';
import { totalList } from './tally.js';
import { bar, dot as mark, foot, endFoot, teamBoard, teamEnd, waiting, lostText } from './ui.js';
import { bindBar } from './menu.js';
import { probe } from './report.js';
import { esc, pts, LETTERS, LEVELS, creature, petals, isNew, stayAwake, signed, loadMe } from './common.js';

let app, room, code, me, S = null, joined = false, last = 0, t0 = 0, mine = null, key = '', engine = null, born = 0, nextAt = 0, holdAt = 0, draft = '', badSeen = 0, hit = null, kept = false, rush = [], rt0 = 0, flash = null;

// On arrive toujours du salon : le nom est déjà connu
export function startPlayer(root, c, auto = true) {
  app = root; code = c; document.body.className = 'phone';
  S = null; joined = false; last = 0; t0 = 0; mine = null; key = ''; room = null; engine = null; draft = ''; badSeen = 0; hit = null; rush = []; rt0 = 0; flash = null;
  me = loadMe();
  probe.get = () => ({ jeu: 'quiz', partie: code, mode: S?.mode, phase: S?.phase, lance_la_partie: !!engine, dernier_message_s: last ? Math.round((Date.now() - last) / 1000) : null, moi: me.id, etat: S });
  if (auto === 'table') return;
  joined = true; stayAwake(); connect();
}
// Partie sans télé : ce téléphone tient la partie et joue aussi
export function startTable(root, resume, from = null) {
  startPlayer(root, null, 'table'); joined = true;
  engine = startHost(root, resume, { id: me.id, onState, onStatus: () => draw() }, from); code = engine.code;
  room = { send: (_, m) => { if (m.t !== 'bye') engine.send(m); } }; connect();
}
function connect() {
  born = last = Date.now();
  if (!room) { const r = openRoom(code, { me: me.id, onState, onStatus: (ok) => { if (ok) { hi(); tell(); } draw(); } }); room = r; onStop(() => r.close()); }
  every(hi, 4000);
  every(tick, 100);
  every(resend, 1200);
  if (engine) { hi(); engine.push(); }
  listen(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') hi(); });
  listen(window, 'pagehide', () => room.send('msg', { t: 'bye', id: me.id }));
  listen(window, 'pageshow', hi);
  draw();
}
const tell = () => { const s = mineText(); if (s) room.send('msg', { t: 'vu', id: me.id, s }); };
const hi = () => room.send('msg', { t: 'hi', id: me.id, name: me.name, seed: me.seed });
const my = () => S?.players.find((p) => p.id === me.id);
function resend() {
  if (S?.phase === 'rush' && rush.length) room.send('msg', { t: 'rush', id: me.id, n: S.n, a: rush });
  if (S?.phase === 'pick' && mine?.to && mine.n === S.n && !my()?.a) room.send('msg', { t: 'duel', id: me.id, ...mine });
  if (S?.phase === 'bluff' && mine?.text && mine.n === S.n && !my()?.a) room.send('msg', { t: 'lie', id: me.id, ...mine });
  if ((S?.phase === 'question' || S?.phase === 'vote') && mine && mine.i !== undefined && mine.n === S.n && !my()?.a) room.send('msg', { t: 'ans', id: me.id, ...mine }); }
function onState(s) {
  // Retour au salon, ou autre jeu : on suit, sans rescanner
  if (s.give) return;
  if (s.game && s.game !== 'quiz') return nav.swap(s.game, { role: 'player', code });
  const fresh = !S || S.phase !== s.phase || S.n !== s.n;
  last = Date.now(); S = s; if (fresh) { scrollTo(0, 0); isNew(); }
  if (TIMED.includes(s.phase) && fresh) { t0 = performance.now() - (s.len - s.left); mine = null; draft = ''; badSeen = 0; rush = []; flash = null; rt0 = performance.now(); }
  if (fresh) { hit = null; kept = false; }
  if (fresh && s.phase === 'question' && foggy()) navigator.vibrate?.([120, 80, 120]);
  if (s.phase === 'reveal') holdAt = Date.now() + (s.hold?.[me.id] || 0);
  // On retient ce qui est passé à l'écran, pour ne pas retomber dessus dans un autre salon
  if (fresh && s.q && s.phase === 'reveal') saw(...(s.q.rush ? s.q.rush.map((x) => x.text) : [s.q.text + (s.q.img ? ' ' + s.q.img : '')]));
  // Bluff refusé car trop proche de la vérité : on rouvre la saisie
  if (s.phase === 'bluff' && (my()?.bad || 0) > badSeen) { badSeen = my().bad; mine = null; }
  if (s.phase === 'reveal') nextAt = Date.now() + s.left;
  if (s.phase === 'reveal' && fresh && my()?.gain) navigator.vibrate?.(80);
  draw();
}
const TIMED = ['pick', 'rush', 'read', 'bluff', 'question', 'vote'];
const left = () => S.free ? 1e9 : S.len - (performance.now() - t0);
// Question lue à voix haute : elle est déjà connue quand les réponses arrivent
const fogLeft = () => (S.phase === 'question' && my()?.fog && S.q.reader !== me.id ? fogMs(S.q.kind === 'reader' ? 0 : S.q.text.length, S.free ? 0 : S.len) - (performance.now() - t0) : 0);
const foggy = () => fogLeft() > 0;
function tick() {
  if (Date.now() - last > 9000 !== !!app.querySelector('.lost')) draw();
  // Celui qui mène retrouve son bouton Suivante à la fin du délai, sinon la partie sans chrono resterait en plan
  if (S?.chef === me.id && S.phase === 'reveal' && !kept && !hit && my()?.tok && Date.now() > holdAt) { kept = true; draw(); }
  const hl = app.querySelector('[data-hold]'); if (hl) { const s = Math.ceil((holdAt - Date.now()) / 1000); hl.textContent = s > 0 ? `La partie t'attend encore ${s} s` : 'Fais vite, la partie peut avancer'; }
  const nx = app.querySelector('[data-next]');
  if (nx && S) {
    const ms = Math.max(0, nextAt - Date.now()), r = S.players.filter((p) => p.r).length;
    nx.textContent = S.free ? (S.chef === me.id ? 'Passe à la suite quand tu veux' : `${S.players.find((p) => p.id === S.chef)?.name || 'Le chef'} passe à la suite`) : S.paused ? 'En pause' : `${S.n + 1 < S.total ? 'Question suivante' : 'Podium'} dans ${Math.ceil(ms / 1000)} s`;
    app.querySelector('[data-rd]').textContent = r ? `${r} prêt${r > 1 ? 's' : ''}` : '';
    if (!S.paused && !S.free) app.querySelector('.nb i').style.width = (ms / S.wait) * 100 + '%';
  }
  const an = app.querySelector('[data-ans]'); if (an && S) an.textContent = `${S.players.filter((p) => p.a).length} sur ${S.players.length - (S.q?.reader ? 1 : 0)} ${S.phase === 'question' ? 'ont répondu' : 'ont fini'}`;
  if (!TIMED.includes(S?.phase)) return;
  if (S.phase === 'rush' && rush.length < RUSH_N && flash === null) {
    const l = RUSH_MS - (performance.now() - rt0), b = app.querySelector('.rb i'); if (b) b.style.width = Math.max(0, (l / RUSH_MS) * 100) + '%';
    if (l <= 0 && !S.free) rushAnswer(-1);
  }
  const pa = app.querySelector('.pa'); if (pa) pa.classList.toggle('fog', !!foggy());
  const fb = app.querySelector('.fogby'); if (fb) { fb.hidden = !foggy(); const s = Math.ceil(fogLeft() / 1000), n = fb.querySelector('span'); if (n.textContent !== String(s)) n.textContent = s; }
  const s = Math.max(0, Math.ceil(left() / 1000)), n = app.querySelector('[data-left]');
  if (n && n.textContent !== String(s)) { n.textContent = s; app.querySelectorAll('.bar i').forEach((b, i, l) => b.classList.toggle('on', i < Math.ceil(((s * 1000) / S.len) * l.length))); }
  if (left() <= 0 && S.phase === 'bluff' && !mine && draft.trim()) lie();
  if (left() <= 0) app.querySelectorAll('.pa button').forEach((b) => { b.disabled = true; });
}
function draw(force) {
  if (!joined) return;
  const lost = !!S && Date.now() - last > 9000, slow = !S && Date.now() - born > 7000, p = my();
  // On ne redessine que si l'écran change, pour ne jamais perdre un appui
  const k = JSON.stringify([lost, slow, !!p, S?.tms, S?.phase === 'podium' && [S.chef, S.players.length], S?.phase, S?.n, mine, rush.length, flash, S?.chef === me.id, p?.score, p?.rank, p?.r, p?.tok, p?.bad, hit, kept, Object.keys(S?.hold || {}), S?.want, S?.ontv, S?.ev, S?.free, S?.phase === 'reveal' && S.players.map((x) => [x.score, x.fog, x.robbed]), p?.color, S?.paused]);
  if (!force && k === key) return; key = k;
  app.innerHTML = `<div class="ph ${S?.phase || ''}">${!S || !p ? waiting(S, code, slow) : (tricky(p) ? trick : S.mode === 'table' && table[S.phase] || views[S.phase])(p) + pass()}</div>${lost ? `<div class="net lost">${esc(lostText(S))}</div>` : ''}`;
  const ft = app.querySelector('.ft'), ps = app.querySelector('.pass'); if (ft && ps) ft.append(ps);
  app.querySelectorAll('[data-ru]').forEach((b) => { b.onclick = () => rushAnswer(+b.dataset.ru); });
  bindBar(app, () => ({ S, me, code, engine, hi, send: (t, x) => room.send('msg', { t, id: me.id, ...x }) }));
  app.querySelectorAll('[data-home]').forEach((b) => { b.onclick = () => { nav.page = b.dataset.home; room.send('msg', { t: 'salon', id: me.id }); }; });
  const pz = app.querySelector('[data-pause]'); if (pz) pz.onclick = () => room.send('msg', { t: 'pause', id: me.id });
  app.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => answer(+b.dataset.i); });
  const inp = app.querySelector('#lie'); if (inp) { inp.value = draft; inp.oninput = () => { draft = inp.value; }; app.querySelector('form').onsubmit = (e) => { e.preventDefault(); lie(); }; }
  const ok = app.querySelector('[data-read]'); if (ok) ok.onclick = () => { ok.disabled = true; setTimeout(() => { ok.disabled = false; }, 1500); room.send('msg', { t: 'read', id: me.id, n: S.n }); };
  app.querySelectorAll('[data-hit]').forEach((b) => { b.onclick = () => { hit = b.dataset.hit || null; draw(); }; });
  const kp = app.querySelector('[data-keep]'); if (kp) kp.onclick = () => { kept = true; hit = null; room.send('msg', { t: 'keep', id: me.id, n: S.n }); draw(); scrollTo(0, 0); };
  const us = app.querySelector('[data-use]'); if (us) us.onclick = () => { kept = false; draw(); scrollTo(0, 0); };
  app.querySelectorAll('[data-to]').forEach((b) => { b.onclick = () => { room.send('msg', { t: 'hit', id: me.id, n: S.n, k: hit, to: b.dataset.to }); hit = null; kept = true; draw(true); scrollTo(0, 0); }; });
  app.querySelectorAll('[data-duel]').forEach((b) => { b.onclick = () => { if (mine) return; mine = { n: S.n, to: b.dataset.duel }; room.send('msg', { t: 'duel', id: me.id, ...mine }); draw(); }; });
  const rd = app.querySelector('[data-rdy]'); if (rd) rd.onclick = () => { rd.disabled = true; rd.textContent = 'On attend la suite'; room.send('msg', { t: 'rdy', id: me.id, n: S.n }); };
  const go = app.querySelector('[data-go]'); if (go) go.onclick = () => { go.disabled = true; setTimeout(() => { go.disabled = false; }, 1500); room.send('msg', { t: 'go', id: me.id, phase: S.phase, n: S.n }); };
  if (TIMED.includes(S?.phase)) tick();
}
function lie() {
  if (mine || S.phase !== 'bluff' || !draft.trim()) return;
  mine = { n: S.n, text: draft.trim() }; room.send('msg', { t: 'lie', id: me.id, ...mine }); document.activeElement?.blur(); draw();
}
// Rafale du duel : chacun avance à son rythme, avec un éclair vert ou rouge entre deux questions
function rushAnswer(i) {
  if (S.phase !== 'rush' || flash !== null || rush.length >= RUSH_N) return;
  rush.push({ i, ms: Math.round(Math.min(performance.now() - rt0, RUSH_MS)) }); flash = i;
  room.send('msg', { t: 'rush', id: me.id, n: S.n, a: rush }); draw();
  setTimeout(() => { flash = null; rt0 = performance.now(); draw(); }, 450);
}
function answer(i) {
  if (mine || foggy() || !['question', 'vote'].includes(S.phase) || left() <= 0) return;
  mine = { n: S.n, i, ms: Math.round(performance.now() - t0) };
  room.send('msg', { t: 'ans', id: me.id, ...mine }); draw();
}
const top = (p) => bar(S.phase === 'podium' ? 'Quiz terminé' : S.n < 0 ? 'Quiz' : `Question ${S.n + 1} sur ${S.total}`, `${pts(p.score)}`);
const dot = (p) => mark(p, S.teams);
const net = (p) => p.gain + p.won - p.lost;
const foe = (p) => S.players.find((x) => x.id === S.q?.duel?.[p.id]);
const rival = (x) => x.id !== me.id && !(S.teams && x.team === my()?.team);
// Résultat de mon duel, et de ceux qui m'ont visé
const duelMsg = (p) => {
  const f = foe(p); if (!f) return '';
  return `<div class="dl"><p>${p.won ? `Duel gagné : tu prends <b class="ye">${pts(p.won)}</b> à ${esc(f.name)}` : f.gain > p.gain ? `Duel perdu contre ${esc(f.name)}` : `Duel nul contre ${esc(f.name)}`}</p>${p.lost ? `<p class="alert">On t'a pris ${pts(p.lost)} points en duel</p>` : ''}</div>`;
};
const clock = () => S.free ? '' : `<div class="time"><div class="bar">${'<i></i>'.repeat(20)}</div><span data-left></span></div>`;
const count = () => '<p class="cen" data-ans></p>';
const verdict = (p) => {
  if (S.q.kind === 'who') return p.gain ? 'Dans la majorité !' : p.a === null ? 'Pas voté !' : 'Minoritaire !';
  const found = S.q.res.some((r) => r.ok && r.v.includes(p.name)), n = Math.round((p.gain - (found ? 750 : 0)) / 250);
  return n > 0 ? `${n} victime${n > 1 ? 's' : ''}${found ? ' et la vérité !' : ' !'}` : found ? 'Bien vu !' : 'Tout faux !';
};
// Coup bas gagné après 3 bonnes réponses d'affilée
const blow = (p) => {
  const ev = S.ev.length && !(S.q.duel && S.mode === 'tv') ? `<p class="alert">${S.ev.slice(-3).map(esc).join('<br>')}</p>` : '';
  return p.tok && targets('steal').length + targets('fog').length ? `${ev}<button data-use>Utiliser mon coup bas</button>` : ev;
};
const targets = (k) => S.players.filter((x) => rival(x) && (k === 'steal' ? !x.robbed && x.score > 0 : S.n + 1 < S.total && !x.fog));
const tricky = (p) => S.phase === 'reveal' && p.tok > 0 && !kept && targets('steal').length + targets('fog').length > 0;
// Un coup bas à jouer : tout l'écran pour lui, avec le résultat en une ligne au-dessus
const trick = (p) => {
  const q = S.q, right = q.reader === me.id || (q.res ? p.gain > 0 : q.rush ? net(p) > 0 : p.a === S.ok), t = hit ? targets(hit) : [];
  return `${top(p)}${hit ? '' : `<div class="tres ${right ? 'good' : 'bad'}">${react(p, right)}<h1>${right ? 'Bien joué !' : 'Raté !'}</h1><span class="n">${signed(net(p))}</span></div>`}${hit || q.res || q.rush || right ? '' : `<p>C'était ${LETTERS[S.ok]}, ${esc(q.opts[S.ok])}</p>`}
    <div class="blow full">${hit ? `<h1>${hit === 'steal' ? 'Tu voles qui ?' : 'Tu embrumes qui ?'}</h1><div class="tg ${t.length > 8 ? 'many' : ''}">${t.map((x) => `<button data-to="${esc(x.id)}">${creature(x.seed, x.color)}<span>${esc(x.name)}${hit === 'steal' ? `<small>${pts(x.score)}</small>` : ''}</span></button>`).join('')}</div>`
    : `<h1>Tu as un coup bas !</h1><div class="cbs">${targets('steal').length ? '<button data-hit="steal"><b>Voler 300 points</b><small>Tu les prends à qui tu veux</small></button>' : ''}${targets('fog').length ? '<button data-hit="fog"><b>Embrumer un écran</b><small>Ses réponses sont bloquées au début de la prochaine question</small></button>' : ''}</div>`}</div>
    <div class="sp"></div><p class="cen" data-hold></p>${hit ? '<button data-hit="">Retour</button>' : '<button data-keep>Le garder pour plus tard</button>'}`;
};
// Sans chrono, celui qui a lancé peut avancer si quelqu'un traîne
const pass = () => (S.free && S.chef === me.id && TIMED.includes(S.phase) ? '<button class="pass" data-go>Continuer sans attendre</button>' : '');
const next = (p) => foot(S, p, S.chef === me.id, S.n + 1 < S.total ? 'Question suivante' : 'Voir le podium');
const end = () => endFoot(S, S.chef === me.id);
const views = {
  pick: (p) => `${top(p)}${clock()}<p class="cy">Le duel</p><h1>${mine ? 'Duel lancé !' : 'Tu défies qui ?'}</h1><p>4 questions à toute vitesse. Si tu fais mieux que lui, tu prends ses points.</p>
    <div class="tg big">${S.players.filter(rival).map((x) => `<button data-duel="${esc(x.id)}" ${mine ? 'disabled' : ''} class="${mine?.to === x.id ? 'mine' : ''}">${creature(x.seed, x.color)}<span>${dot(x)}${esc(x.name)}<small>${pts(x.score)}</small></span></button>`).join('')}</div><div class="sp"></div>${count()}`,
  ready: (p) => `${top(p)}<div class="mid"><h1>Prépare tes pouces</h1></div>`,
  rush: (p) => {
    const f = foe(p), k = flash !== null ? rush.length - 1 : rush.length, q = S.q.rush[k];
    if (!q) return `${top(p)}<div class="mid"><h1>Terminé !</h1><p>${f ? `On attend ${esc(f.name)} et les autres.` : 'On attend les autres.'}</p>${count()}</div>`;
    return `${bar(`Duel, ${k + 1} sur ${RUSH_N}`, pts(p.score))}${f ? `<p class="cy">Contre ${esc(f.name)}</p>` : ''}${S.free ? '' : '<div class="nb rb"><i></i></div>'}<h1>${esc(q.text)}</h1>
      <div class="pa">${q.opts.map((o, i) => `<button data-ru="${i}" class="opt o${i} ${flash === null ? '' : i === q.ok ? 'yes' : i === flash ? 'no' : 'dim'}"><b>${LETTERS[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>`;
  },
  read: (p) => { const r = S.players.find((x) => x.id === S.q.reader); return r?.id === me.id
    ? `${top(p)}${clock()}<p class="cy">À toi de lire à voix haute, tu es le seul à voir la question</p><h1 class="lect">${esc(S.q.text)}</h1><div class="sp"></div><p>Tu ne réponds pas, mais tu gagnes la moyenne de ceux qui trouvent. Alors lis bien !</p><button class="go" data-read>${S.free ? 'C\'est lu !' : 'C\'est lu, top chrono !'}</button>`
    : `${top(p)}${clock()}<div class="mid"><div class="giant">${creature(r?.seed || 1, r?.color)}</div><h1>Écoute ${esc(r?.name || '')}</h1><p>La question ne s'affichera pas, il faut tendre l'oreille.</p></div>`; },
  bluff: (p) => `${top(p)}${clock()}<p class="cy">Le bluff</p><h1>${esc(S.q.text)}</h1>${mine ? `<div class="mid"><p>Ton bluff est parti :</p><h1 class="ye">${esc(mine.text)}</h1><p>Garde un air innocent.</p></div>`
    : `<form class="lie"><label for="lie">Invente une fausse réponse crédible. +250 points par joueur piégé.</label><input id="lie" maxlength="45" autocomplete="off" required>${p.bad ? '<p class="alert">Trop proche de la vérité ! Trouve autre chose.</p>' : ''}<button class="go">Envoyer mon bluff</button></form>`}<div class="sp"></div>${count()}`,
  vote: (p) => { const who = S.q.kind === 'who'; return `${top(p)}${clock()}<p class="cy">${who ? 'Qui de nous ? Vote comme la majorité : +500' : 'Où est la vérité ? +750'}</p>${S.ontv ? up() : `<h1>${esc(S.q.text)}</h1>`}
    <div class="pa vo">${S.q.opts.map((o, i) => { const own = !who && o.by.includes(me.id); return `<button data-i="${i}" class="opt ${mine ? (mine.i === i ? 'sel' : 'dim') : ''}" ${mine || own ? 'disabled' : ''}>${who ? creature(o.seed, o.color) : ''}<span>${esc(o.label)}${own ? ' (ton bluff)' : ''}</span></button>`; }).join('')}</div>${count()}`; },
  question: (p) => S.q.reader === me.id ? `${top(p)}${clock()}<p class="cy">Tu peux relire, mais pas souffler</p><h1 class="lect">${esc(S.q.text)}</h1><div class="ro">${S.q.opts.map((o, i) => `<p class="o${i}"><b>${LETTERS[i]}</b> ${esc(o)}</p>`).join('')}</div><div class="sp"></div>${count()}` : `${top(p)}${clock()}
    <p class="cy">${esc(S.q.theme)}, ${LEVELS[S.q.level].toLowerCase()}</p>${S.q.kind === 'reader' ? `<h1>Question lue par ${esc(S.players.find((x) => x.id === S.q.reader)?.name || '')}</h1>` : S.ontv ? up() : `<h1>${esc(S.q.text)}</h1>${flag(S.q.img)}`}${p.fog ? `<div class="fogby" hidden><b>${esc(p.fog)} t'a embrumé\u00a0!</b><p>Tu réponds dans <span></span> s</p></div>` : ''}
    <div class="pa">${S.q.opts.map((o, i) => `<button data-i="${i}" class="opt o${i} ${mine ? (mine.i === i ? 'sel' : 'dim') : ''}" ${mine ? 'disabled' : ''}><b>${LETTERS[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>${S.mode === 'table' ? count() : ''}`,
  reveal: (p) => {
    if (S.q.res) return `${top(p)}<div class="mid res ${p.gain ? 'good' : 'bad'}">${react(p, p.gain)}<h1>${verdict(p)}</h1><div class="huge">${p.gain ? '+' + pts(p.gain) : 0}</div><p>Regarde la télé, ça va parler.</p></div>${blow(p)}${next(p)}`;
    if (S.q.reader === me.id) return `${top(p)}<div class="mid res good">${react(p, true)}<h1>Merci pour la lecture</h1><div class="huge">+${pts(p.gain)}</div><p>${p.gain ? "C'est la moyenne de ceux qui ont trouvé." : "Personne n'a trouvé, donc zéro pour tout le monde."}</p></div>${blow(p)}${next(p)}`;
    const rk = S.q.rush && p.ra.filter((x, k) => x === S.q.rush[k].ok).length, ok = S.q.rush ? net(p) > 0 : p.a === S.ok, above = S.players.filter((x) => x.score > p.score).pop();
    return `${top(p)}<div class="mid res ${ok ? 'good' : 'bad'}">${react(p, ok)}<h1>${S.q.rush ? `${rk} sur ${RUSH_N}` : ok ? 'Bien joué !' : p.a === null ? 'Trop tard !' : 'Raté !'}</h1><div class="huge">${S.q.rush ? signed(net(p)) : ok ? '+' + pts(p.gain) : '0'}</div>
      <p>${S.q.rush ? '' : ok ? S.free ? '' : `Répondu en ${(p.ms / 1000).toFixed(1).replace('.', ',')} s` : `C'était ${LETTERS[S.ok]}, ${esc(S.q.opts[S.ok])}`}</p>${p.streak > 1 && !S.q.rush ? `<p class="ye">${p.streak} bonnes réponses d'affilée</p>` : ''}${duelMsg(p)}
      <p class="pos">${p.rank === 1 ? 'Tu es en tête' : `${p.rank}e, à ${pts(above.score - p.score)} points derrière ${esc(above.name)}`}</p></div>${blow(p)}${next(p)}`;
  },
  podium: (p) => `${top(p)}${petals()}<div class="mid"><div class="giant">${creature(p.seed, p.color, p.rank === 1)}</div><h1>${S.teams ? teamEnd(S.tms, p.team) : p.rank === 1 ? 'Victoire !' : `Tu finis ${p.rank}e`}</h1><p>${pts(p.score)} points</p></div>${board()}${totalList(S.tot, me.id)}<div class="sp"></div>${end()}`,
};

// Avec une télé, la question n'est que là-bas : on lève la tête, comme tout le monde
const up = () => '<p class="up">La question est sur la télé</p>';
// Écrans propres au mode sans télé : tout ce que la télé montrerait est sur chaque téléphone
// Sa tête saute de joie ou fait non
const react = (p, ok) => `<div class="rea ${ok ? 'yay' : 'nay'}">${creature(p.seed, p.color)}</div>`;
const board = () => `${teamBoard(S.teams, S.tms)}<div class="tb">${S.players.map((x) => `<div class="${x.id === me.id ? 'meu' : ''}"><span>${x.rank}</span>${creature(x.seed, x.color)}<b>${dot(x)}${esc(x.name)}</b><span>${pts(x.score)}</span>${S.phase === 'reveal' ? `<span class="g ${net(x) > 0 ? 'ye' : ''}">${signed(net(x))}</span>` : ''}</div>`).join('')}</div>`;
const table = {
  reveal: (p) => {
    if (S.q.res) return `${top(p)}<div class="tres ${p.gain ? 'good' : 'bad'}">${react(p, p.gain)}<h1>${verdict(p)}</h1><span class="n">${p.gain ? '+' + pts(p.gain) : 0}</span></div><p class="cy">${esc(S.q.text)}</p>
      <div class="rs">${S.q.res.filter((r) => r.v.length || r.by.length || r.ok).map((r) => `<div class="${r.top ? 'top' : ''}">${r.color ? creature(r.seed, r.color) : ''}<p><b>${esc(r.label)}</b><small>${S.q.kind === 'bluff' ? (r.ok ? 'La vérité. ' : r.by.length ? 'Bluff de ' + r.by.map(esc).join(' et ') + '. ' : 'Bluff du jeu. ') : ''}${r.v.length ? 'Voté par ' + r.v.map(esc).join(', ') : 'Aucun vote'}</small></p><strong>${r.v.length}</strong></div>`).join('')}</div>
      ${S.note ? `<p class="exp">${esc(S.note)}</p>` : ''}${blow(p)}${board()}<div class="sp"></div>${next(p)}`;
    if (S.q.rush) { const k = p.ra.filter((x, i) => x === S.q.rush[i].ok).length; return `${top(p)}<div class="tres ${net(p) > 0 ? 'good' : 'bad'}">${react(p, net(p) > 0)}<h1>${k} sur ${RUSH_N}</h1><span class="n">${signed(net(p))}</span></div>${duelMsg(p)}
      <div class="rs">${S.q.rush.map((x, i) => `<div><p>${esc(x.text)}<b class="${p.ra[i] === x.ok ? 'okk' : 'kok'}">${esc(x.opts[x.ok])}</b></p><strong class="${p.ra[i] === x.ok ? 'okk' : 'kok'}">${p.ra[i] === x.ok ? 'Oui' : 'Non'}</strong></div>`).join('')}</div>
      ${blow(p)}${board()}<div class="sp"></div>${next(p)}`; }
    const lu = S.q.reader === me.id, ok = lu || p.a === S.ok; return `${top(p)}<div class="tres ${ok ? 'good' : 'bad'}">${react(p, ok)}<h1>${lu ? 'Bien lu !' : ok ? 'Bien joué !' : p.a === null ? 'Trop tard !' : 'Raté !'}</h1><span class="n">${ok ? '+' + pts(p.gain) : 0}</span></div>
    <p class="cy">${esc(S.q.text)}</p>${flag(S.q.img)}<div class="rt o${S.ok}"><b>${LETTERS[S.ok]}</b><span>${esc(S.q.opts[S.ok])}</span></div>${S.note ? `<p class="exp">${esc(S.note)}</p>` : ''}
    ${blow(p)}${board()}<div class="sp"></div>${next(p)}`; },
  podium: (p) => { const w = S.players.filter((x) => x.rank === 1); return `${top(p)}${petals()}<div class="win"><div class="giant">${creature(w[0].seed, w[0].color, true)}</div><h1>${S.teams ? teamEnd(S.tms, p.team) : w.length > 1 ? 'Égalité\u00a0!' : p.rank === 1 ? 'Tu gagnes !' : esc(w[0].name) + ' gagne\u00a0!'}</h1></div>
    ${board()}${S.aw.map(([t, n, v]) => `<p>${esc(t)} : <b class="ye">${esc(n)}</b>, ${esc(v)}</p>`).join('')}${totalList(S.tot, me.id)}<div class="sp"></div>${end()}`; },
};
