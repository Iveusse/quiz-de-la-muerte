import { openRoom } from './net.js';
import { startHost } from './host.js';
import { qrSvg, share } from './invite.js';
import { esc, pts, LETTERS, LEVELS, store, creature, stayAwake } from './common.js';

let app, room, code, me, S = null, joined = false, last = 0, t0 = 0, mine = null, key = '', engine = null, sound = true, nextAt = 0, draft = '', badSeen = 0, hit = null;
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export function startPlayer(root, c) {
  app = root; code = c; document.body.className = 'phone';
  me = store.get('qm-me', null) || { id: uid(), name: '', seed: 1 + Math.floor(Math.random() * 1e6) };
  form();
}
// Partie sans télé : ce téléphone lance la partie et joue aussi
export function startTable(root, resume) {
  startPlayer(root, null);
  const go = () => { engine = startHost(root, resume, { id: me.id, onState, onStatus: () => draw() }); code = engine.code; room = { send: (_, m) => { if (m.t !== 'bye') engine.send(m); } }; };
  if (resume && me.name) { joined = true; go(); connect(); } else form(go);
}
function form(before) {
  app.innerHTML = `<form class="ph join"><p class="cy">${code ? 'Partie ' + esc(code) : 'Nouvelle partie'}</p><h1>Ton nom de joueur</h1>
    <label for="nm">Prénom ou surnom, 12 lettres maxi</label><input id="nm" maxlength="12" autocomplete="off" required value="${esc(me.name)}">
    <div class="pick"><span id="cr"></span><button type="button" id="re">Changer de créature</button></div>
    <div class="sp"></div><button class="go">Je suis prêt</button></form>`;
  const paint = () => { app.querySelector('#cr').innerHTML = creature(me.seed, '#ffd23f'); };
  paint();
  app.querySelector('#re').onclick = () => { me.seed = 1 + Math.floor(Math.random() * 1e6); paint(); };
  app.querySelector('form').onsubmit = (e) => {
    e.preventDefault(); const n = app.querySelector('#nm').value.trim(); if (!n) return;
    me.name = n; store.set('qm-me', me); joined = true; stayAwake(); if (before) before(); connect();
  };
}
function connect() {
  last = Date.now();
  if (!room) room = openRoom(code, { onState, onStatus: (ok) => { if (ok) hi(); draw(); } });
  setInterval(hi, 4000);
  setInterval(tick, 100);
  setInterval(resend, 1200);
  if (engine) { hi(); engine.push(); }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') hi(); });
  addEventListener('pagehide', () => room.send('msg', { t: 'bye', id: me.id }));
  addEventListener('pageshow', hi);
  draw();
}
const hi = () => room.send('msg', { t: 'hi', id: me.id, name: me.name, seed: me.seed });
const my = () => S?.players.find((p) => p.id === me.id);
function resend() {
  if (S?.phase === 'bluff' && mine?.text && mine.n === S.n && !my()?.a) room.send('msg', { t: 'lie', id: me.id, ...mine });
  if ((S?.phase === 'question' || S?.phase === 'vote') && mine && mine.i !== undefined && mine.n === S.n && !my()?.a) room.send('msg', { t: 'ans', id: me.id, ...mine }); }
function onState(s) {
  const fresh = !S || S.phase !== s.phase || S.n !== s.n;
  last = Date.now(); S = s; if (fresh) scrollTo(0, 0);
  if (TIMED.includes(s.phase) && fresh) { t0 = performance.now() - (s.len - s.left); mine = null; draft = ''; badSeen = 0; }
  if (fresh) hit = null;
  // Bluff refusé car trop proche de la vérité : on rouvre la saisie
  if (s.phase === 'bluff' && (my()?.bad || 0) > badSeen) { badSeen = my().bad; mine = null; }
  if (s.phase === 'reveal') nextAt = Date.now() + s.left;
  if (s.phase === 'reveal' && fresh && my()?.gain) navigator.vibrate?.(80);
  draw();
}
const TIMED = ['read', 'bluff', 'question', 'vote'], FOG_MS = 4000;
const left = () => S.len - (performance.now() - t0);
const foggy = () => S.phase === 'question' && my()?.fog && performance.now() - t0 < FOG_MS;
function tick() {
  if (Date.now() - last > 9000 !== !!app.querySelector('.lost')) draw(true);
  const nx = app.querySelector('[data-next]');
  if (nx && S) {
    const ms = Math.max(0, nextAt - Date.now()), r = S.players.filter((p) => p.r).length;
    nx.textContent = S.paused ? 'En pause' : `${S.n + 1 < S.total ? 'Question suivante' : 'Podium'} dans ${Math.ceil(ms / 1000)} s`;
    app.querySelector('[data-rd]').textContent = r ? `${r} prêt${r > 1 ? 's' : ''}` : '';
    if (!S.paused) app.querySelector('.nb i').style.width = (ms / S.wait) * 100 + '%';
  }
  const an = app.querySelector('[data-ans]'); if (an && S) an.textContent = `${S.players.filter((p) => p.a).length} sur ${S.players.length - (S.q?.reader ? 1 : 0)} ${S.phase === 'question' ? 'ont répondu' : 'ont fini'}`;
  if (!TIMED.includes(S?.phase)) return;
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
  const k = JSON.stringify([lost, S?.phase, S?.n, mine, S?.chef === me.id, p?.score, p?.rank, p?.r, p?.tok, p?.bad, hit, S?.ev, S?.fun, S?.phase === 'reveal' && S.players.map((x) => [x.score, x.fog, x.robbed]), p?.color, S?.phase === 'lobby' && S.players.map((x) => [x.id, x.name, x.seed, x.color]), S?.count, S?.secs, S?.paused, sound]);
  if (!force && k === key) return; key = k;
  app.innerHTML = `<div class="ph ${S?.phase || ''}">${!S || !p ? wait() : (S.mode === 'table' && table[S.phase] || views[S.phase])(p)}</div>${lost ? `<div class="net lost">${S?.mode === 'table' ? 'Le téléphone de ' + esc(S.players.find((x) => x.id === S.chef)?.name || 'celui qui a lancé') + ' ne répond plus. Le jeu doit y rester ouvert.' : 'La partie ne répond plus, on réessaie...'}</div>` : ''}`;
  app.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => answer(+b.dataset.i); });
  app.querySelectorAll('[data-ctl]').forEach((b) => { b.onclick = () => { sound = engine.ctl(b.dataset.ctl); draw(); }; });
  const sh = app.querySelector('[data-share]'); if (sh) sh.onclick = async () => { const t = await share(code); if (t) sh.textContent = t; };
  const inp = app.querySelector('#lie'); if (inp) { inp.value = draft; inp.oninput = () => { draft = inp.value; }; app.querySelector('form').onsubmit = (e) => { e.preventDefault(); lie(); }; }
  const ok = app.querySelector('[data-read]'); if (ok) ok.onclick = () => { ok.disabled = true; setTimeout(() => { ok.disabled = false; }, 1500); room.send('msg', { t: 'read', id: me.id, n: S.n }); };
  app.querySelectorAll('[data-hit]').forEach((b) => { b.onclick = () => { hit = b.dataset.hit || null; draw(); }; });
  app.querySelectorAll('[data-to]').forEach((b) => { b.onclick = () => { room.send('msg', { t: 'hit', id: me.id, n: S.n, k: hit, to: b.dataset.to }); hit = null; draw(true); }; });
  const rd = app.querySelector('[data-rdy]'); if (rd) rd.onclick = () => { rd.disabled = true; rd.textContent = 'On attend les autres'; room.send('msg', { t: 'rdy', id: me.id, n: S.n }); };
  const go = app.querySelector('[data-go]'); if (go) go.onclick = () => { go.disabled = true; setTimeout(() => { go.disabled = false; }, 1500); room.send('msg', { t: 'go', id: me.id, phase: S.phase, n: S.n }); };
  if (TIMED.includes(S?.phase)) tick();
}
function lie() {
  if (mine || S.phase !== 'bluff' || !draft.trim()) return;
  mine = { n: S.n, text: draft.trim() }; room.send('msg', { t: 'lie', id: me.id, ...mine }); document.activeElement?.blur(); draw();
}
function answer(i) {
  if (mine || foggy() || !['question', 'vote'].includes(S.phase) || left() <= 0) return;
  mine = { n: S.n, i, ms: Math.round(performance.now() - t0) };
  room.send('msg', { t: 'ans', id: me.id, ...mine }); draw();
}
const wait = () => `<div class="mid"><h1>${S && S.players.length >= 16 ? 'La partie est complète' : 'On cherche la partie...'}</h1><p>Partie ${esc(code)}</p></div>`;
const top = (p) => `<header><span class="who">${creature(p.seed, p.color)}${esc(p.name)}</span><span>${pts(p.score)} pts</span></header>`;
const clock = () => `<div class="time"><div class="bar">${'<i></i>'.repeat(20)}</div><span data-left></span></div>`;
const count = () => '<p class="cen" data-ans></p>';
const verdict = (p) => {
  if (S.q.kind === 'who') return p.gain ? 'Dans la majorité !' : p.a === null ? 'Pas voté !' : 'Minoritaire !';
  const found = S.q.res.some((r) => r.ok && r.v.includes(p.name)), n = Math.round((p.gain - (found ? 750 : 0)) / 250);
  return n > 0 ? `${n} victime${n > 1 ? 's' : ''}${found ? ' et la vérité !' : ' !'}` : found ? 'Bien vu !' : 'Tout faux !';
};
// Coup bas gagné après 3 bonnes réponses d'affilée
const blow = (p) => {
  const ev = S.ev.length ? `<p class="alert">${S.ev.slice(-3).map(esc).join('<br>')}</p>` : '';
  if (!p.tok) return ev;
  if (!hit) return `${ev}<div class="blow"><p class="ye">Tu as un coup bas en réserve</p><div class="set"><button data-hit="steal">Voler 300 points</button>${S.n + 1 < S.total ? '<button data-hit="fog">Embrumer un écran</button>' : ''}</div></div>`;
  const t = S.players.filter((x) => x.id !== me.id && (hit === 'steal' ? !x.robbed && x.score > 0 : !x.fog));
  return `${ev}<div class="blow"><p class="ye">${hit === 'steal' ? 'Tu voles qui ?' : 'Tu embrumes qui ?'}</p><div class="tg">${t.map((x) => `<button data-to="${esc(x.id)}">${creature(x.seed, x.color)}<span>${esc(x.name)}</span></button>`).join('') || '<p>Plus personne à viser.</p>'}</div><button data-hit="">Annuler</button></div>`;
};
const foot = (p) => `<div class="ft"><p class="nxl"><span data-next></span><span class="cy" data-rd></span></p><div class="nb"><i></i></div>
  <div class="set">${engine ? `<button data-ctl="pause">${S.paused ? 'Reprendre' : 'Pause'}</button>` : ''}<button class="go" data-rdy ${p.r ? 'disabled' : ''}>${p.r ? 'On attend les autres' : 'Je suis prêt'}</button></div></div>`;
const lead = (t) => (S.chef === me.id ? `<button class="go" data-go>${t}</button>` : '');
const views = {
  lobby: (p) => `<div class="mid"><div class="giant">${creature(p.seed, p.color)}</div><h1>${esc(p.name)}, t'es dedans !</h1><p>${S.chef === me.id ? "Tu es le premier arrivé, c'est toi qui lances quand tout le monde est là." : 'Regarde la télé, ça va commencer.'}</p></div>${lead('Lancer la partie')}`,
  ready: (p) => `${top(p)}<div class="mid"><h1>Prépare tes pouces</h1></div>`,
  read: (p) => { const r = S.players.find((x) => x.id === S.q.reader); return r?.id === me.id
    ? `${top(p)}${clock()}<p class="cy">À toi de lire à voix haute, tu es le seul à voir la question</p><h1 class="lect">${esc(S.q.text)}</h1><div class="sp"></div><p>Tu ne réponds pas, mais tu gagnes la moyenne de ceux qui trouvent. Alors lis bien !</p><button class="go" data-read>C'est lu, top chrono !</button>`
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
    const ok = p.a === S.ok, above = S.players.filter((x) => x.score > p.score).pop();
    return `${top(p)}<div class="mid res ${ok ? 'good' : 'bad'}"><h1>${ok ? 'Bien joué !' : p.a === null ? 'Trop tard !' : 'Raté !'}</h1><div class="huge">${ok ? '+' + pts(p.gain) : '0'}</div>
      <p>${ok ? `Répondu en ${(p.ms / 1000).toFixed(1).replace('.', ',')} s` : `C'était ${LETTERS[S.ok]}, ${esc(S.q.opts[S.ok])}`}</p>${p.streak > 1 ? `<p class="ye">${p.streak} bonnes réponses d'affilée</p>` : ''}
      <p class="pos">${p.rank === 1 ? 'Tu es en tête' : `${p.rank}e, à ${pts(above.score - p.score)} points derrière ${esc(above.name)}`}</p></div>${blow(p)}${foot(p)}`;
  },
  podium: (p) => `${top(p)}<div class="mid"><div class="giant">${creature(p.seed, p.color)}</div><h1>${p.rank === 1 ? 'Victoire !' : `Tu finis ${p.rank}e`}</h1><p>${pts(p.score)} points</p></div>${lead('On rejoue')}`,
};

// Écrans propres au mode sans télé : tout ce que la télé montrerait est sur chaque téléphone
const board = () => `<div class="tb">${S.players.map((x) => `<div class="${x.id === me.id ? 'meu' : ''}"><span>${x.rank}</span>${creature(x.seed, x.color)}<b>${esc(x.name)}</b><span>${pts(x.score)}</span>${S.phase === 'reveal' ? `<span class="g ${x.gain ? 'ye' : ''}">${x.gain ? '+' + pts(x.gain) : 0}</span>` : ''}</div>`).join('')}</div>`;
const table = {
  lobby: () => `<div class="inv"><div class="qrp">${qrSvg(code)}</div><p>Scanne pour jouer, ou tape le code <b class="ye">${esc(code)}</b></p><button data-share>Partager le lien</button></div>
    <p class="cy">${S.players.length} joueur${S.players.length > 1 ? 's' : ''}</p>
    <div class="ppl">${S.players.map((x) => `<span>${creature(x.seed, x.color)}<b>${esc(x.name)}</b></span>`).join('')}</div><div class="sp"></div>
    ${engine ? `<div class="set"><button data-ctl="count">${S.count} questions</button><button data-ctl="secs">${S.secs} s</button><button data-ctl="fun">Surprises : ${S.fun ? 'oui' : 'non'}</button><button data-ctl="sound">Son ${sound ? 'activé' : 'coupé'}</button></div>` : ''}
    ${lead('Lancer la partie') || `<p class="cen">${esc(S.players.find((x) => x.id === S.chef)?.name || '')} va lancer la partie</p>`}`,
  reveal: (p) => {
    if (S.q.res) return `<div class="tres ${p.gain ? 'good' : 'bad'}"><h1>${verdict(p)}</h1><span class="n">${p.gain ? '+' + pts(p.gain) : 0}</span></div><p class="cy">${esc(S.q.text)}</p>
      <div class="rs">${S.q.res.filter((r) => r.v.length || r.by.length || r.ok).map((r) => `<div class="${r.top ? 'top' : ''}">${r.color ? creature(r.seed, r.color) : ''}<p><b>${esc(r.label)}</b><small>${S.q.kind === 'bluff' ? (r.ok ? 'La vérité. ' : r.by.length ? 'Bluff de ' + r.by.map(esc).join(' et ') + '. ' : 'Bluff du jeu. ') : ''}${r.v.length ? 'Voté par ' + r.v.map(esc).join(', ') : 'Aucun vote'}</small></p><strong>${r.v.length}</strong></div>`).join('')}</div>
      ${S.note ? `<p class="exp">${esc(S.note)}</p>` : ''}${blow(p)}${board()}<div class="sp"></div>${foot(p)}`;
    const lu = S.q.reader === me.id, ok = lu || p.a === S.ok; return `<div class="tres ${ok ? 'good' : 'bad'}"><h1>${lu ? 'Bien lu !' : ok ? 'Bien joué !' : p.a === null ? 'Trop tard !' : 'Raté !'}</h1><span class="n">${ok ? '+' + pts(p.gain) : 0}</span></div>
    <p class="cy">${esc(S.q.text)}</p><div class="rt o${S.ok}"><b>${LETTERS[S.ok]}</b><span>${esc(S.q.opts[S.ok])}</span></div>${S.note ? `<p class="exp">${esc(S.note)}</p>` : ''}
    ${blow(p)}${board()}<div class="sp"></div>${foot(p)}`; },
  podium: (p) => { const w = S.players.filter((x) => x.rank === 1); return `<div class="win"><div class="giant">${creature(w[0].seed, w[0].color)}</div><h1>${w.length > 1 ? 'Égalité !' : p.rank === 1 ? 'Tu gagnes !' : esc(w[0].name) + ' gagne !'}</h1></div>
    ${board()}${S.aw.map(([t, n, v]) => `<p>${esc(t)} : <b class="ye">${esc(n)}</b>, ${esc(v)}</p>`).join('')}<div class="sp"></div>${lead('On rejoue')}`; },
};
