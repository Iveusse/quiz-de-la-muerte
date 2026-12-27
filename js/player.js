import { RUSH_N, RUSH_MS } from './rules.js';
import { openRoom } from './net.js';
import { startHost } from './host.js';
import { every, listen, onStop, nav, otherGame, gameTabs, GAMES } from './life.js';
import { totalList, totalNote } from './tally.js';
import { probe } from './report.js';
import { soundOn } from './sound.js';
import { qrSvg, share } from './invite.js';
import { esc, pts, LETTERS, LEVELS, creature, stayAwake, TEAMS, signed, lookPicker, bindLooks, loadMe, saveMe, levelLabel, freeLabel } from './common.js';

let app, room, code, me, S = null, joined = false, last = 0, t0 = 0, mine = null, key = '', engine = null, sound = true, nextAt = 0, draft = '', badSeen = 0, hit = null, rush = [], rt0 = 0, flash = null;

// auto : on arrive de l'autre jeu, le nom est déjà connu
export function startPlayer(root, c, auto = false) {
  app = root; code = c; document.body.className = 'phone'; sound = soundOn();
  S = null; joined = false; last = 0; t0 = 0; mine = null; key = ''; room = null; engine = null; draft = ''; badSeen = 0; hit = null; rush = []; rt0 = 0; flash = null;
  me = loadMe();
  probe.get = () => ({ jeu: 'quiz', partie: code, mode: S?.mode, phase: S?.phase, lance_la_partie: !!engine, dernier_message_s: last ? Math.round((Date.now() - last) / 1000) : null, moi: me.id, etat: S });
  if (auto === 'table') return;
  if (auto && me.name) { joined = true; stayAwake(); connect(); } else form();
}
// Partie sans télé : ce téléphone lance la partie et joue aussi
export function startTable(root, resume, from = null) {
  startPlayer(root, null, !!from && 'table');
  const go = () => { engine = startHost(root, resume, { id: me.id, onState, onStatus: () => draw() }, from); code = engine.code; room = { send: (_, m) => { if (m.t !== 'bye') engine.send(m); } }; };
  if ((resume || from) && me.name) { joined = true; go(); connect(); } else form(go);
}
function form(before) {
  app.innerHTML = `<form class="ph join"><p class="cy">${code ? 'Partie ' + esc(code) : 'Nouvelle partie'}</p><h1>Ton nom de joueur</h1>
    <label for="nm">Prénom ou surnom, 12 lettres maxi</label><input id="nm" maxlength="12" autocomplete="off" required value="${esc(me.name)}">
    <div class="face"><span id="cr"></span><button type="button" id="re">Changer de tête</button></div>
    <div class="sp"></div><button class="go">Je suis prêt</button></form>`;
  const paint = () => { app.querySelector('#cr').innerHTML = creature(me.seed, '#ffffff'); };
  paint();
  app.querySelector('#re').onclick = () => { me.seed = 1 + Math.floor(Math.random() * 1e6); paint(); };
  app.querySelector('form').onsubmit = (e) => {
    e.preventDefault(); const n = app.querySelector('#nm').value.trim(); if (!n) return;
    me.name = n; saveMe(me); joined = true; stayAwake(); if (before) before(); connect();
  };
}
function connect() {
  last = Date.now();
  if (!room) { const r = openRoom(code, { onState, onStatus: (ok) => { if (ok) hi(); draw(); } }); room = r; onStop(() => r.close()); }
  every(hi, 4000);
  every(tick, 100);
  every(resend, 1200);
  if (engine) { hi(); engine.push(); }
  listen(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') hi(); });
  listen(window, 'pagehide', () => room.send('msg', { t: 'bye', id: me.id }));
  listen(window, 'pageshow', hi);
  draw();
}
const hi = () => room.send('msg', { t: 'hi', id: me.id, name: me.name, seed: me.seed });
const my = () => S?.players.find((p) => p.id === me.id);
function resend() {
  if (S?.phase === 'rush' && rush.length) room.send('msg', { t: 'rush', id: me.id, n: S.n, a: rush });
  if (S?.phase === 'pick' && mine?.to && mine.n === S.n && !my()?.a) room.send('msg', { t: 'duel', id: me.id, ...mine });
  if (S?.phase === 'bluff' && mine?.text && mine.n === S.n && !my()?.a) room.send('msg', { t: 'lie', id: me.id, ...mine });
  if ((S?.phase === 'question' || S?.phase === 'vote') && mine && mine.i !== undefined && mine.n === S.n && !my()?.a) room.send('msg', { t: 'ans', id: me.id, ...mine }); }
function onState(s) {
  // L'hôte est passé à l'autre jeu : on le suit, sans rescanner
  if (s.game && s.game !== 'quiz') return nav.swap(s.game, { role: 'player', code });
  const fresh = !S || S.phase !== s.phase || S.n !== s.n;
  last = Date.now(); S = s; if (fresh) scrollTo(0, 0);
  if (TIMED.includes(s.phase) && fresh) { t0 = performance.now() - (s.len - s.left); mine = null; draft = ''; badSeen = 0; rush = []; flash = null; rt0 = performance.now(); }
  if (fresh) hit = null;
  // Bluff refusé car trop proche de la vérité : on rouvre la saisie
  if (s.phase === 'bluff' && (my()?.bad || 0) > badSeen) { badSeen = my().bad; mine = null; }
  if (s.phase === 'reveal') nextAt = Date.now() + s.left;
  if (s.phase === 'reveal' && fresh && my()?.gain) navigator.vibrate?.(80);
  draw();
}
const TIMED = ['pick', 'rush', 'read', 'bluff', 'question', 'vote'], FOG_MS = 4000;
const left = () => S.free ? 1e9 : S.len - (performance.now() - t0);
const foggy = () => S.phase === 'question' && my()?.fog && performance.now() - t0 < FOG_MS;
function tick() {
  if (Date.now() - last > 9000 !== !!app.querySelector('.lost')) draw(true);
  const nx = app.querySelector('[data-next]');
  if (nx && S) {
    const ms = Math.max(0, nextAt - Date.now()), r = S.players.filter((p) => p.r).length;
    nx.textContent = S.free ? 'Suite quand tout le monde est prêt' : S.paused ? 'En pause' : `${S.n + 1 < S.total ? 'Question suivante' : 'Podium'} dans ${Math.ceil(ms / 1000)} s`;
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
  const fb = app.querySelector('.fogby'); if (fb) fb.hidden = !foggy();
  const s = Math.max(0, Math.ceil(left() / 1000)), n = app.querySelector('[data-left]');
  if (n && n.textContent !== String(s)) { n.textContent = s; app.querySelectorAll('.bar i').forEach((b, i, l) => b.classList.toggle('on', i < Math.ceil(((s * 1000) / S.len) * l.length))); }
  if (left() <= 0 && S.phase === 'bluff' && !mine && draft.trim()) lie();
  if (left() <= 0) app.querySelectorAll('.pa button').forEach((b) => { b.disabled = true; });
}
function draw(force) {
  if (!joined) return;
  const lost = Date.now() - last > 9000, p = my();
  // On ne redessine que si l'écran change, pour ne jamais perdre un appui
  const k = JSON.stringify([lost, S?.phase, S?.n, mine, rush.length, flash, S?.chef === me.id, p?.score, p?.rank, p?.r, p?.tok, p?.bad, hit, S?.ev, S?.fun, S?.aloud, S?.young, S?.free, S?.phase === 'reveal' && S.players.map((x) => [x.score, x.fog, x.robbed]), p?.color, S?.phase === 'lobby' && S.players.map((x) => [x.id, x.name, x.seed, x.color, x.team]), S?.teams, S?.count, S?.secs, S?.paused, sound]);
  if (!force && k === key) return; key = k;
  app.innerHTML = `<div class="ph ${S?.phase || ''}">${!S || !p ? wait() : (S.mode === 'table' && table[S.phase] || views[S.phase])(p) + pass()}</div>${lost ? `<div class="net lost">${S?.mode === 'table' ? 'Le téléphone de ' + esc(S.players.find((x) => x.id === S.chef)?.name || 'celui qui a lancé') + ' ne répond plus. Le jeu doit y rester ouvert.' : 'La partie ne répond plus, on réessaie...'}</div>` : ''}`;
  const ft = app.querySelector('.ft'), ps = app.querySelector('.pass'); if (ft && ps) ft.append(ps);
  app.querySelectorAll('[data-ru]').forEach((b) => { b.onclick = () => rushAnswer(+b.dataset.ru); });
  bindLooks(app);
  app.querySelectorAll('[data-game]').forEach((b) => { b.onclick = () => room.send('msg', { t: 'game', id: me.id, g: b.dataset.game }); });
  app.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => answer(+b.dataset.i); });
  app.querySelectorAll('[data-ctl]').forEach((b) => { b.onclick = () => { sound = engine.ctl(b.dataset.ctl); draw(); }; });
  const sh = app.querySelector('[data-share]'); if (sh) sh.onclick = async () => { const t = await share(code); if (t) sh.textContent = t; };
  const inp = app.querySelector('#lie'); if (inp) { inp.value = draft; inp.oninput = () => { draft = inp.value; }; app.querySelector('form').onsubmit = (e) => { e.preventDefault(); lie(); }; }
  const ok = app.querySelector('[data-read]'); if (ok) ok.onclick = () => { ok.disabled = true; setTimeout(() => { ok.disabled = false; }, 1500); room.send('msg', { t: 'read', id: me.id, n: S.n }); };
  app.querySelectorAll('[data-hit]').forEach((b) => { b.onclick = () => { hit = b.dataset.hit || null; draw(); }; });
  app.querySelectorAll('[data-to]').forEach((b) => { b.onclick = () => { room.send('msg', { t: 'hit', id: me.id, n: S.n, k: hit, to: b.dataset.to }); hit = null; draw(true); }; });
  app.querySelectorAll('[data-duel]').forEach((b) => { b.onclick = () => { if (mine) return; mine = { n: S.n, to: b.dataset.duel }; room.send('msg', { t: 'duel', id: me.id, ...mine }); draw(); }; });
  app.querySelectorAll('[data-team]').forEach((b) => { b.onclick = () => room.send('msg', { t: 'team', id: me.id, i: +b.dataset.team }); });
  const rd = app.querySelector('[data-rdy]'); if (rd) rd.onclick = () => { rd.disabled = true; rd.textContent = 'On attend les autres'; room.send('msg', { t: 'rdy', id: me.id, n: S.n }); };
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
const wait = () => `<div class="mid"><h1>${S && S.players.length >= 16 ? 'La partie est complète' : 'On cherche la partie...'}</h1><p>Partie ${esc(code)}</p></div>`;
const top = (p) => `<header><span class="who">${creature(p.seed, p.color)}${dot(p)}${esc(p.name)}</span><span>${pts(p.score)} pts</span></header>`;
const dot = (p) => (S.teams && TEAMS[p.team] ? `<i class="dot" style="background:${TEAMS[p.team].color}"></i>` : '');
const net = (p) => p.gain + p.won - p.lost;
const foe = (p) => S.players.find((x) => x.id === S.q?.duel?.[p.id]);
const rival = (x) => x.id !== me.id && !(S.teams && x.team === my()?.team);
const teamPick = (p) => (S.teams ? `<p class="cy">Ton équipe</p><div class="tg">${TEAMS.slice(0, S.teams).map((t, i) => `<button data-team="${i}" class="${p.team === i ? 'mine' : ''}" style="--c:${t.color}"><i class="dot" style="background:${t.color}"></i><span>${t.name} (${S.players.filter((x) => x.team === i).length})</span></button>`).join('')}</div>` : '');
const teamBoard = () => (S.teams ? `<div class="tms">${S.tms.map((t) => `<div style="--c:${TEAMS[t.i].color}"><span>${t.rank}</span><b>${TEAMS[t.i].name}</b>${t.mult > 1 ? `<small>x${t.mult.toFixed(1).replace('.', ',').replace(',0', '')}</small>` : ''}<strong>${pts(t.score)}</strong></div>`).join('')}</div>` : '');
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
  if (!p.tok) return ev;
  if (!hit) return `${ev}<div class="blow"><p class="ye">Tu as un coup bas en réserve</p><div class="set"><button data-hit="steal">Voler 300 points</button>${S.n + 1 < S.total ? '<button data-hit="fog">Embrumer un écran</button>' : ''}</div></div>`;
  const t = S.players.filter((x) => rival(x) && (hit === 'steal' ? !x.robbed && x.score > 0 : !x.fog));
  return `${ev}<div class="blow"><p class="ye">${hit === 'steal' ? 'Tu voles qui ?' : 'Tu embrumes qui ?'}</p><div class="tg">${t.map((x) => `<button data-to="${esc(x.id)}">${creature(x.seed, x.color)}<span>${esc(x.name)}</span></button>`).join('') || '<p>Plus personne à viser.</p>'}</div><button data-hit="">Annuler</button></div>`;
};
// Sans chrono, celui qui a lancé peut avancer si quelqu'un traîne
const pass = () => (S.free && S.chef === me.id && [...TIMED, 'reveal'].includes(S.phase) ? '<button class="pass" data-go>Continuer sans attendre</button>' : '');
const foot = (p) => `<div class="ft"><p class="nxl"><span data-next></span><span class="cy" data-rd></span></p>${S.free ? '' : '<div class="nb"><i></i></div>'}
  <div class="set">${engine && !S.free ? `<button data-ctl="pause">${S.paused ? 'Reprendre' : 'Pause'}</button>` : ''}<button class="go" data-rdy ${p.r ? 'disabled' : ''}>${p.r ? 'On attend les autres' : 'Je suis prêt'}</button></div></div>`;
const teamEnd = (p) => { const w = S.tms.filter((t) => t.rank === 1); return w.length > 1 ? 'Égalité !' : w[0].i === p.team ? 'Ton équipe gagne !' : `Les ${TEAMS[w[0].i].name} gagnent !`; };
const tabs = () => (S.chef === me.id ? gameTabs('quiz', 'data-game') : '');
const other = () => (S.chef === me.id ? `<button data-game="${otherGame('quiz')}">Jouer au ${GAMES[otherGame('quiz')].toLowerCase()}</button>` : '');
const lead = (t) => (S.chef === me.id ? `<button class="go" data-go>${t}</button>` : '');
const views = {
  lobby: (p) => `${tabs()}<div class="mid"><div class="giant">${creature(p.seed, p.color)}</div><h1>${esc(p.name)}, t'es dedans !</h1><p>${S.chef === me.id ? "Tu es le premier arrivé, c'est toi qui lances quand tout le monde est là." : 'Regarde la télé, ça va commencer.'}</p></div>${totalNote(S.tot, me.id)}${teamPick(p)}${lookPicker()}${lead('Lancer la partie')}`,
  pick: (p) => `${top(p)}${clock()}<p class="cy">Le duel</p><h1>${mine ? 'Duel lancé !' : 'Tu défies qui ?'}</h1><p>4 questions à toute vitesse. Si tu fais mieux que lui, tu prends ses points.</p>
    <div class="tg big">${S.players.filter(rival).map((x) => `<button data-duel="${esc(x.id)}" ${mine ? 'disabled' : ''} class="${mine?.to === x.id ? 'mine' : ''}">${creature(x.seed, x.color)}<span>${dot(x)}${esc(x.name)}<small>${pts(x.score)}</small></span></button>`).join('')}</div><div class="sp"></div>${count()}`,
  ready: (p) => `${top(p)}<div class="mid"><h1>Prépare tes pouces</h1></div>`,
  rush: (p) => {
    const f = foe(p), k = flash !== null ? rush.length - 1 : rush.length, q = S.q.rush[k];
    if (!q) return `${top(p)}<div class="mid"><h1>Terminé !</h1><p>${f ? `On attend ${esc(f.name)} et les autres.` : 'On attend les autres.'}</p>${count()}</div>`;
    return `<header><span>Question ${k + 1} sur ${RUSH_N}</span><span class="ye">${f ? 'contre ' + esc(f.name) : ''}</span></header>${S.free ? '' : '<div class="nb rb"><i></i></div>'}<h1>${esc(q.text)}</h1>
      <div class="pa">${q.opts.map((o, i) => `<button data-ru="${i}" class="opt o${i} ${flash === null ? '' : i === q.ok ? 'yes' : i === flash ? 'no' : 'dim'}"><b>${LETTERS[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>`;
  },
  read: (p) => { const r = S.players.find((x) => x.id === S.q.reader); return r?.id === me.id
    ? `${top(p)}${clock()}<p class="cy">À toi de lire à voix haute, tu es le seul à voir la question</p><h1 class="lect">${esc(S.q.text)}</h1><div class="sp"></div><p>Tu ne réponds pas, mais tu gagnes la moyenne de ceux qui trouvent. Alors lis bien !</p><button class="go" data-read>${S.free ? 'C\'est lu !' : 'C\'est lu, top chrono !'}</button>`
    : `${top(p)}${clock()}<div class="mid"><div class="giant">${creature(r?.seed || 1, r?.color)}</div><h1>Écoute ${esc(r?.name || '')}</h1><p>La question ne s'affichera pas, il faut tendre l'oreille.</p></div>`; },
  bluff: (p) => `${top(p)}${clock()}<p class="cy">Le bluff</p><h1>${esc(S.q.text)}</h1>${mine ? `<div class="mid"><p>Ton bluff est parti :</p><h1 class="ye">${esc(mine.text)}</h1><p>Garde un air innocent.</p></div>`
    : `<form class="lie"><label for="lie">Invente une fausse réponse crédible. +250 points par joueur piégé.</label><input id="lie" maxlength="45" autocomplete="off" required>${p.bad ? '<p class="alert">Trop proche de la vérité ! Trouve autre chose.</p>' : ''}<button class="go">Envoyer mon bluff</button></form>`}<div class="sp"></div>${count()}`,
  vote: (p) => { const who = S.q.kind === 'who'; return `${top(p)}${clock()}<p class="cy">${who ? 'Qui de nous ? Vote comme la majorité : +500' : 'Où est la vérité ? +750'}</p><h1>${esc(S.q.text)}</h1>
    <div class="pa vo">${S.q.opts.map((o, i) => { const own = !who && o.by.includes(me.id); return `<button data-i="${i}" class="opt ${mine ? (mine.i === i ? 'sel' : 'dim') : ''}" ${mine || own ? 'disabled' : ''}>${who ? creature(o.seed, o.color) : ''}<span>${esc(o.label)}${own ? ' (ton bluff)' : ''}</span></button>`; }).join('')}</div>${count()}`; },
  question: (p) => S.q.reader === me.id ? `${top(p)}${clock()}<p class="cy">Tu peux relire, mais pas souffler</p><h1 class="lect">${esc(S.q.text)}</h1><div class="ro">${S.q.opts.map((o, i) => `<p class="o${i}"><b>${LETTERS[i]}</b> ${esc(o)}</p>`).join('')}</div><div class="sp"></div>${count()}` : `${top(p)}${clock()}
    <p class="cy">${esc(S.q.theme)}, ${LEVELS[S.q.level].toLowerCase()}</p><h1>${S.q.kind === 'reader' ? `Question lue par ${esc(S.players.find((x) => x.id === S.q.reader)?.name || '')}` : esc(S.q.text)}</h1>${p.fog ? `<p class="fogby alert" hidden>${esc(p.fog)} t'a embrumé !</p>` : ''}
    <div class="pa">${S.q.opts.map((o, i) => `<button data-i="${i}" class="opt o${i} ${mine ? (mine.i === i ? 'sel' : 'dim') : ''}" ${mine ? 'disabled' : ''}><b>${LETTERS[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>${S.mode === 'table' ? count() : ''}`,
  reveal: (p) => {
    if (S.q.res) return `${top(p)}<div class="mid res ${p.gain ? 'good' : 'bad'}"><h1>${verdict(p)}</h1><div class="huge">${p.gain ? '+' + pts(p.gain) : 0}</div><p>Regarde la télé, ça va parler.</p></div>${blow(p)}${foot(p)}`;
    if (S.q.reader === me.id) return `${top(p)}<div class="mid res good"><h1>Merci pour la lecture</h1><div class="huge">+${pts(p.gain)}</div><p>${p.gain ? "C'est la moyenne de ceux qui ont trouvé." : "Personne n'a trouvé, donc zéro pour tout le monde."}</p></div>${blow(p)}${foot(p)}`;
    const rk = S.q.rush && p.ra.filter((x, k) => x === S.q.rush[k].ok).length, ok = S.q.rush ? net(p) > 0 : p.a === S.ok, above = S.players.filter((x) => x.score > p.score).pop();
    return `${top(p)}<div class="mid res ${ok ? 'good' : 'bad'}"><h1>${S.q.rush ? `${rk} sur ${RUSH_N}` : ok ? 'Bien joué !' : p.a === null ? 'Trop tard !' : 'Raté !'}</h1><div class="huge">${S.q.rush ? signed(net(p)) : ok ? '+' + pts(p.gain) : '0'}</div>
      <p>${S.q.rush ? '' : ok ? S.free ? '' : `Répondu en ${(p.ms / 1000).toFixed(1).replace('.', ',')} s` : `C'était ${LETTERS[S.ok]}, ${esc(S.q.opts[S.ok])}`}</p>${p.streak > 1 && !S.q.rush ? `<p class="ye">${p.streak} bonnes réponses d'affilée</p>` : ''}${duelMsg(p)}
      <p class="pos">${p.rank === 1 ? 'Tu es en tête' : `${p.rank}e, à ${pts(above.score - p.score)} points derrière ${esc(above.name)}`}</p></div>${blow(p)}${foot(p)}`;
  },
  podium: (p) => `${top(p)}<div class="mid"><div class="giant">${creature(p.seed, p.color)}</div><h1>${S.teams ? teamEnd(p) : p.rank === 1 ? 'Victoire !' : `Tu finis ${p.rank}e`}</h1><p>${pts(p.score)} points</p></div>${totalList(S.tot, me.id)}${other()}${lead('On rejoue')}`,
};

// Écrans propres au mode sans télé : tout ce que la télé montrerait est sur chaque téléphone
const board = () => `${teamBoard()}<div class="tb">${S.players.map((x) => `<div class="${x.id === me.id ? 'meu' : ''}"><span>${x.rank}</span>${creature(x.seed, x.color)}<b>${dot(x)}${esc(x.name)}</b><span>${pts(x.score)}</span>${S.phase === 'reveal' ? `<span class="g ${net(x) > 0 ? 'ye' : ''}">${signed(net(x))}</span>` : ''}</div>`).join('')}</div>`;
const table = {
  lobby: (p) => `${tabs()}<div class="inv"><div class="qrp">${qrSvg(code)}</div><p>Scanne pour jouer, ou tape le code <b class="ye">${esc(code)}</b></p><button data-share>Partager le lien</button></div>${totalNote(S.tot, me.id)}
    <p class="cy">${S.players.length} joueur${S.players.length > 1 ? 's' : ''}</p>
    <div class="ppl">${S.players.map((x) => `<span>${creature(x.seed, x.color)}<b>${dot(x)}${esc(x.name)}</b></span>`).join('')}</div>${teamPick(p)}<div class="sp"></div>
    ${engine ? `<div class="set"><button data-ctl="level">${levelLabel(S.young)}</button><button data-ctl="count">${S.count} questions</button>${S.young ? `<button data-ctl="free">${freeLabel(S.free)}</button>` : ''}${S.free ? '' : `<button data-ctl="secs">${S.secs} s</button>`}<button data-ctl="teams">${S.teams ? S.teams + ' équipes' : 'Sans équipe'}</button><button data-ctl="fun">Surprises : ${S.fun ? 'oui' : 'non'}</button><button data-ctl="sound">Son ${sound ? 'activé' : 'coupé'}</button>${S.fun ? `<button data-ctl="aloud">Question lue à voix haute : ${S.aloud ? 'oui' : 'non'}</button>` : ''}</div>` : ''}${lookPicker()}
    ${lead('Lancer la partie') || `<p class="cen">${esc(S.players.find((x) => x.id === S.chef)?.name || '')} va lancer la partie</p>`}`,
  reveal: (p) => {
    if (S.q.res) return `<div class="tres ${p.gain ? 'good' : 'bad'}"><h1>${verdict(p)}</h1><span class="n">${p.gain ? '+' + pts(p.gain) : 0}</span></div><p class="cy">${esc(S.q.text)}</p>
      <div class="rs">${S.q.res.filter((r) => r.v.length || r.by.length || r.ok).map((r) => `<div class="${r.top ? 'top' : ''}">${r.color ? creature(r.seed, r.color) : ''}<p><b>${esc(r.label)}</b><small>${S.q.kind === 'bluff' ? (r.ok ? 'La vérité. ' : r.by.length ? 'Bluff de ' + r.by.map(esc).join(' et ') + '. ' : 'Bluff du jeu. ') : ''}${r.v.length ? 'Voté par ' + r.v.map(esc).join(', ') : 'Aucun vote'}</small></p><strong>${r.v.length}</strong></div>`).join('')}</div>
      ${S.note ? `<p class="exp">${esc(S.note)}</p>` : ''}${blow(p)}${board()}<div class="sp"></div>${foot(p)}`;
    if (S.q.rush) { const k = p.ra.filter((x, i) => x === S.q.rush[i].ok).length; return `<div class="tres ${net(p) > 0 ? 'good' : 'bad'}"><h1>${k} sur ${RUSH_N}</h1><span class="n">${signed(net(p))}</span></div>${duelMsg(p)}
      <div class="rs">${S.q.rush.map((x, i) => `<div><p>${esc(x.text)}<b class="${p.ra[i] === x.ok ? 'okk' : 'kok'}">${esc(x.opts[x.ok])}</b></p><strong class="${p.ra[i] === x.ok ? 'okk' : 'kok'}">${p.ra[i] === x.ok ? 'Oui' : 'Non'}</strong></div>`).join('')}</div>
      ${blow(p)}${board()}<div class="sp"></div>${foot(p)}`; }
    const lu = S.q.reader === me.id, ok = lu || p.a === S.ok; return `<div class="tres ${ok ? 'good' : 'bad'}"><h1>${lu ? 'Bien lu !' : ok ? 'Bien joué !' : p.a === null ? 'Trop tard !' : 'Raté !'}</h1><span class="n">${ok ? '+' + pts(p.gain) : 0}</span></div>
    <p class="cy">${esc(S.q.text)}</p><div class="rt o${S.ok}"><b>${LETTERS[S.ok]}</b><span>${esc(S.q.opts[S.ok])}</span></div>${S.note ? `<p class="exp">${esc(S.note)}</p>` : ''}
    ${blow(p)}${board()}<div class="sp"></div>${foot(p)}`; },
  podium: (p) => { const w = S.players.filter((x) => x.rank === 1); return `<div class="win"><div class="giant">${creature(w[0].seed, w[0].color)}</div><h1>${S.teams ? teamEnd(p) : w.length > 1 ? 'Égalité !' : p.rank === 1 ? 'Tu gagnes !' : esc(w[0].name) + ' gagne !'}</h1></div>
    ${board()}${S.aw.map(([t, n, v]) => `<p>${esc(t)} : <b class="ye">${esc(n)}</b>, ${esc(v)}</p>`).join('')}${totalList(S.tot, me.id)}<div class="sp"></div>${other()}${lead('On rejoue')}`; },
};
