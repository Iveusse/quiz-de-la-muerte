import { openRoom } from '../net.js';
import { startHost } from './host.js';
import { every, listen, onStop, nav, otherGame, gameTabs, GAMES } from '../life.js';
import { totalList, totalNote } from '../tally.js';
import { probe } from '../report.js';
import { soundOn } from '../sound.js';
import { qrSvg, share } from '../invite.js';
import { themesOf, PEOPLE } from './themes.js';
import { goodLetter, needRule, MAX_LEN, NB } from './rules.js';
import { esc, pts, store, creature, stayAwake, lookPicker, bindLooks, loadMe, saveMe, levelLabel, freeLabel } from '../common.js';
import { STATUS, HINT, spin, plural } from './ui.js';

let app, room, code, me, S = null, joined = false, last = 0, t0 = 0, key = '', engine = null, sound = true, nextAt = 0;
let sheet = null, chk = null, picking = 0, aim = -1; // aim : thème pour lequel on choisit qui voler
const $ = (s) => app.querySelector(s), $$ = (s) => app.querySelectorAll(s);

// auto : on arrive de l'autre jeu, le nom est déjà connu
export function startPlayer(root, c, auto = false) {
  app = root; code = c; document.body.className = 'phone'; sound = soundOn();
  S = null; joined = false; last = 0; t0 = 0; key = ''; room = null; engine = null; sheet = null; chk = null; picking = 0; aim = -1;
  me = loadMe();
  probe.get = () => ({ jeu: 'bac', partie: code, mode: S?.mode, phase: S?.phase, lance_la_partie: !!engine, dernier_message_s: last ? Math.round((Date.now() - last) / 1000) : null, moi: me.id, etat: S });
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
    <div class="pick"><span id="cr"></span><button type="button" id="re">Changer de tête</button></div>
    <div class="sp"></div><button class="go">Je suis prêt</button></form>`;
  const paint = () => { $('#cr').innerHTML = creature(me.seed, '#ffffff'); };
  paint();
  $('#re').onclick = () => { me.seed = 1 + Math.floor(Math.random() * 1e6); paint(); };
  $('form').onsubmit = (e) => {
    e.preventDefault(); const n = $('#nm').value.trim(); if (!n) return;
    me.name = n; saveMe(me); joined = true; stayAwake(); if (before) before(); connect();
  };
}
function connect() {
  last = Date.now();
  if (!room) { const r = openRoom(code, { onState, onStatus: (ok) => { if (ok) hi(); draw(); } }); room = r; onStop(() => r.close()); }
  every(hi, 4000);
  every(tick, 100);
  every(resend, 1500);
  if (engine) { hi(); engine.push(); }
  listen(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') hi(); else if (S?.phase === 'write') sendSheet(); });
  listen(window, 'pagehide', () => room.send('msg', { t: 'bye', id: me.id }));
  listen(window, 'pageshow', hi);
  draw();
}
const say = (t, x) => room.send('msg', { t, id: me.id, n: S?.n, ...x });
const hi = () => room.send('msg', { t: 'hi', id: me.id, name: me.name, seed: me.seed });
const my = () => S?.players.find((p) => p.id === me.id);
const left = () => S.free ? 1e9 : S.len - (performance.now() - t0);
const TIMED = ['write', 'check'];

function onState(s) {
  // L'hôte est passé à l'autre jeu : on le suit, sans rescanner
  if (s.game && s.game !== 'bac') return nav.swap(s.game, { role: 'player', code });
  const fresh = !S || S.phase !== s.phase || S.n !== s.n || (s.phase === 'check' && S.k !== s.k);
  last = Date.now(); S = s; if (fresh) scrollTo(0, 0);
  const start = performance.now() - (s.len - s.left);
  if (TIMED.includes(s.phase) && (fresh || Math.abs(start - t0) > 1500)) t0 = start;
  if (fresh && s.phase === 'write') {
    // Page rechargée en pleine manche : on retrouve ce qui était écrit
    const old = store.get('pb-sheet', null);
    sheet = old && old.code === code && old.n === s.n && old.key === s.themes.join() + s.letter ? old
      : { code, n: s.n, key: s.themes.join() + s.letter, rev: 0, done: false, dirty: false, steal: null, a: Array.from({ length: NB }, () => ({ w: '', ms: 0 })) };
  }
  if (fresh && s.phase === 'check') chk = { n: s.n, k: s.k, rev: 0, no: [], ok: false };
  if (s.phase === 'reveal') nextAt = Date.now() + s.left;
  if (s.phase === 'reveal' && fresh && my()?.gain) navigator.vibrate?.(80);
  if (fresh) { picking = 0; aim = -1; }
  draw();
}
const saySheet = () => say('sheet', { a: sheet.a, done: sheet.done, steal: sheet.steal, rev: sheet.rev });
function sendSheet(force) {
  if (!sheet || (!sheet.dirty && !force)) return;
  sheet.dirty = false; sheet.rev++; store.set('pb-sheet', sheet);
  saySheet();
}
function sendChk() { chk.rev++; say('chk', { k: chk.k, no: chk.no, ok: chk.ok, rev: chk.rev }); }
// L'hôte renvoie le numéro du dernier envoi reçu : s'il manque quelque chose, on renvoie
function resend() {
  const p = my(); if (!p) return;
  if (S.free && S.phase === 'write') sendSheet(); // le chef peut avancer à tout moment : rien ne doit se perdre
  if (S.phase === 'write' && sheet?.rev > p.rev) saySheet();
  if (S.phase === 'check' && chk?.rev > p.rev) say('chk', { k: chk.k, no: chk.no, ok: chk.ok, rev: chk.rev });
}

function tick() {
  banner();
  if (!S) return;
  if (S.phase === 'ready') spin($('[data-spin]'));
  const nx = $('[data-next]');
  if (nx) {
    const ms = Math.max(0, nextAt - Date.now()), r = S.players.filter((p) => p.r).length;
    nx.textContent = S.free ? 'Suite quand tout le monde est prêt' : S.paused ? 'En pause' : `${S.n + 1 < S.rounds ? 'Manche suivante' : 'Podium'} dans ${Math.ceil(ms / 1000)} s`;
    $('[data-rd]').textContent = r ? plural(r, 'prêt') : '';
    if (!S.paused && !S.free) $('.nb i').style.width = (ms / S.wait) * 100 + '%';
  }
  const an = $('[data-ans]'); if (an) an.textContent = `${S.players.filter((p) => p.done).length} sur ${S.players.length} ${S.phase === 'write' ? 'ont terminé' : 'ont validé'}`;
  if (S.phase === 'check') $$('[data-no]').forEach((e) => { const r = S.rows.find((x) => x.id === e.dataset.no); e.className = r ? (r.no ? 'h-against' : 'h-' + r.u) : ''; e.textContent = !r ? '' : r.no >= r.need ? 'Refusée' : r.no ? `${r.no} refus sur ${r.need}` : HINT[r.u] || ''; });
  if (!TIMED.includes(S.phase)) return;
  const s = Math.max(0, Math.ceil(left() / 1000)), n = $('[data-left]');
  if (n && n.textContent !== String(s)) { n.textContent = s; $$('.bar i').forEach((b, i, l) => b.classList.toggle('on', i < Math.ceil(((s * 1000) / S.len) * l.length))); }
  if (S.phase === 'write' && left() <= 0) { sendSheet(); $$('.sh input, .sh button').forEach((b) => { b.disabled = true; }); }
}
// Le bandeau vit hors de l'écran de jeu, pour ne pas fermer le clavier en pleine saisie
function banner() {
  const lost = joined && Date.now() - last > 9000; let b = document.querySelector('.lost');
  if (!lost) return b?.remove();
  if (!b) { b = document.createElement('div'); b.className = 'net lost'; document.body.append(b); }
  const t = S?.mode === 'table' ? `Le téléphone de ${S.players.find((x) => x.id === S.chef)?.name || 'celui qui a lancé'} ne répond plus. Le jeu doit y rester ouvert.` : 'La partie ne répond plus, on réessaie...';
  if (b.textContent !== t) b.textContent = t;
}
function draw(force) {
  if (!joined) return;
  if (!force && Date.now() - picking < 20000) return; // liste de thèmes ouverte
  const p = my(), ph = S?.phase;
  // On ne redessine que si l'écran change, pour ne jamais perdre un appui ni le clavier
  const k = JSON.stringify([ph, S?.n, !!p, S?.chef === me.id, sound,
    ph === 'write' && [sheet.done, sheet.steal, aim], ph === 'check' && [chk, S.rows.map((r) => [r.id, r.w, r.st]), S.len],
    ph === 'reveal' && [p?.r, S.paused, S.next], ph === 'lobby' && [S.next, S.rounds, S.secs, S.young, S.free, p?.color, S.players.map((x) => [x.id, x.name, x.seed, x.color])]]);
  if (!force && k === key) return; key = k;
  app.innerHTML = `<div class="ph ${ph || ''}">${!S || !p ? wait() : (S.mode === 'table' && table[ph] || views[ph])(p) + pass()}</div>`;
  const ft = $('.ft'), ps = $('.pass'); if (ft && ps) ft.append(ps);
  $$('[data-ctl]').forEach((b) => { b.onclick = () => { if (engine) sound = engine.ctl(b.dataset.ctl); else say('ctl', { a: b.dataset.ctl }); draw(); }; });
  $$('[data-th]').forEach((s) => {
    s.onfocus = () => { picking = Date.now(); };
    s.onchange = () => { picking = 0; say('ctl', { a: 'theme', i: +s.dataset.th, v: s.value }); s.blur(); draw(true); };
    s.onblur = () => { picking = 0; draw(); };
  });
  bindLooks(app);
  app.querySelectorAll('[data-game]').forEach((b) => { b.onclick = () => room.send('msg', { t: 'game', id: me.id, g: b.dataset.game }); });
  const sh = $('[data-share]'); if (sh) sh.onclick = async () => { const t = await share(code); if (t) sh.textContent = t; };
  const rd = $('[data-rdy]'); if (rd) rd.onclick = () => { rd.disabled = true; rd.textContent = 'On attend les autres'; say('rdy'); };
  const go = $('[data-go]'); if (go) go.onclick = () => { go.disabled = true; setTimeout(() => { go.disabled = false; }, 1500); say('go', { phase: S.phase, k: S.k }); };
  if (ph === 'write' && p) bindSheet();
  if (ph === 'check') {
    $$('[data-ref]').forEach((b) => { b.onclick = () => { const id = b.dataset.ref; chk.no = chk.no.includes(id) ? chk.no.filter((x) => x !== id) : [...chk.no, id]; sendChk(); draw(); }; });
    const ok = $('[data-ok]'); if (ok) ok.onclick = () => { chk.ok = !chk.ok; sendChk(); draw(); };
  }
  tick();
}
function bindSheet() {
  const f = $('form.sh'), ed = $('[data-edit]');
  if (ed) ed.onclick = () => { if (left() <= 0) return; sheet.done = false; sendSheet(true); draw(); };
  if (!f) return;
  const inputs = [...f.querySelectorAll('input')];
  const mark = (el, i) => { const w = el.value.trim(); el.classList.toggle('bad', w.length > 1 && !goodLetter(w, S.letter, PEOPLE.has(S.themes[i]))); };
  // Vol : choisir le thème, puis la cible. On peut annuler tant que la manche n'est pas finie.
  const act = (sel, fn) => f.querySelectorAll(sel).forEach((b) => { b.onclick = () => { if (left() > 0) { fn(b); draw(); } }; });
  act('[data-aim]', (b) => { aim = +b.dataset.aim; });
  act('[data-victim]', (b) => { sheet.steal = { i: aim, to: b.dataset.victim }; aim = -1; sendSheet(true); });
  act('[data-unaim]', () => { aim = -1; if (sheet.steal) { sheet.steal = null; sendSheet(true); } });
  inputs.forEach((el, k) => {
    const i = +el.dataset.w;
    el.value = sheet.a[i].w; mark(el, i);
    el.oninput = () => {
      if (left() <= 0) return;
      // L'heure retenue est celle de la dernière modification du mot
      if (el.value.trim() !== sheet.a[i].w.trim()) { sheet.a[i].ms = Math.round(performance.now() - t0); sheet.dirty = true; }
      sheet.a[i].w = el.value; mark(el, i);
    };
    el.onchange = () => sendSheet();
    el.onkeydown = (e) => { if (e.key === 'Enter' && k < inputs.length - 1) { e.preventDefault(); inputs[k + 1].focus(); } };
  });
  f.onsubmit = (e) => { e.preventDefault(); if (left() <= 0) return; sheet.done = true; sendSheet(true); document.activeElement?.blur(); draw(); };
}
const wait = () => `<div class="mid"><h1>${S && S.players.length >= 16 ? 'La partie est complète' : 'On cherche la partie...'}</h1><p>Partie ${esc(code)}</p></div>`;
const top = (p) => `<header><span class="who">${creature(p.seed, p.color)}${esc(p.name)}</span><span>${pts(p.score)} pts</span></header>`;
const clock = () => S.free ? '<p class="cy">Prends ton temps</p>' : `<div class="time"><div class="bar">${'<i></i>'.repeat(20)}</div><span data-left></span></div>`;
const count = () => '<p class="cen" data-ans></p>';
const boss = () => S.chef === me.id;
const tabs = () => (S.chef === me.id ? gameTabs('bac', 'data-game') : '');
const other = () => (S.chef === me.id ? `<button data-game="${otherGame('bac')}">Jouer au ${GAMES[otherGame('bac')].toLowerCase()}</button>` : '');
const lead = (t) => (boss() ? `<button class="go" data-go>${t}</button>` : '');
// Le premier arrivé peut choisir un thème précis dans la liste, ou tout retirer au sort
const themes = (t) => (!S.next.length ? '' : `<div class="nt"><p class="cy">${t}</p>${boss()
  ? `${S.next.map((x, i) => `<select data-th="${i}" aria-label="Thème ${i + 1}">${[...themesOf(S.young)].sort((a, b) => a.localeCompare(b, 'fr')).map((y) => `<option ${y === x ? 'selected' : ''} ${y !== x && S.next.includes(y) ? 'disabled' : ''}>${esc(y)}</option>`).join('')}</select>`).join('')}<button data-ctl="mix">Tirer 5 autres thèmes</button>`
  : `<ul>${S.next.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`}</div>`);
const sets = () => `<div class="set">${boss() ? `<button data-ctl="level">${levelLabel(S.young)}</button><button data-ctl="rounds">${S.rounds} manches</button>${S.young ? `<button data-ctl="free">${freeLabel(S.free)}</button>` : ''}${S.free ? '' : `<button data-ctl="secs">${S.secs} s</button>`}${engine ? `<button data-ctl="sound">Son ${sound ? 'activé' : 'coupé'}</button>` : ''}` : ''}</div>${lookPicker()}`;
const pass = () => (S.free && boss() && [...TIMED, 'reveal'].includes(S.phase) ? '<button class="pass" data-go>Continuer sans attendre</button>' : '');
const foot = (p) => `<div class="ft"><p class="nxl"><span data-next></span><span class="cy" data-rd></span></p>${S.free ? '' : '<div class="nb"><i></i></div>'}
  <div class="set">${engine && !S.free ? `<button data-ctl="pause">${S.paused ? 'Reprendre' : 'Pause'}</button>` : ''}<button class="go" data-rdy ${p.r ? 'disabled' : ''}>${p.r ? 'On attend les autres' : 'Je suis prêt'}</button></div></div>`;
const mine = (p) => { const g = S.grid[me.id]; return `<div class="tres ${p.gain ? 'good' : 'bad'}"><h1>${p.gain >= 4000 ? 'Carnage !' : p.gain >= 2000 ? 'Bien joué !' : p.gain ? 'Mouais...' : 'La honte !'}</h1><span class="n">${p.gain ? '+' + pts(p.gain) : 0}</span></div>
  ${g ? `<div class="my">${g.map((c, i) => `<div class="s-${c.st}"><p><small>${esc(S.themes[i])}</small><b>${esc(c.w) || '...'}</b></p><span>${c.pts ? '+' + pts(c.pts) : c.by ? 'Volé par ' + esc(c.by) : STATUS[c.st]}</span></div>`).join('')}</div>` : ''}`; };
const place = (p) => { const above = S.players.filter((x) => x.score > p.score).pop(); return `<p class="pos cen">${above ? `${p.rank}e, à ${pts(above.score - p.score)} points derrière ${esc(above.name)}` : 'Tu es en tête'}</p>`; };
const nameOf = (id) => S.players.find((x) => x.id === id)?.name || '?';
const theft = (i) => (aim === i
  ? `<div class="stl"><p>Tu voles le mot de qui ? S'il est valide, tu prends ses points et il a 0.</p><div class="who2">${S.players.filter((x) => x.id !== me.id).map((x) => `<button type="button" data-victim="${esc(x.id)}">${creature(x.seed, x.color)}<span>${esc(x.name)}</span></button>`).join('')}</div><button type="button" data-unaim>Annuler</button></div>`
  : `<div class="stl on"><p>Tu voles le mot de <b>${esc(nameOf(sheet.steal.to))}</b></p><button type="button" data-unaim>Annuler</button></div>`);
const views = {
  lobby: (p) => `${tabs()}<div class="mid"><div class="giant">${creature(p.seed, p.color)}</div><h1>${esc(p.name)}, t'es dedans !</h1><p>${boss() ? "Tu es le premier arrivé, c'est toi qui choisis les thèmes et qui lances." : 'Regarde la télé, ça va commencer.'}</p></div>${totalNote(S.tot, me.id)}${themes('Première manche')}${sets()}${lead('Lancer la partie')}`,
  ready: (p) => `${top(p)}<div class="mid"><p class="cy">Manche ${S.n + 1} sur ${S.rounds}</p><div class="let" data-spin>?</div><ul>${S.themes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`,
  write: (p) => sheet.done
    ? `${top(p)}<div class="hd"><b class="let">${S.letter}</b>${clock()}</div><h1>C'est rendu !</h1><div class="my">${sheet.a.map((c, i) => `<div><p><small>${esc(S.themes[i])}</small><b>${sheet.steal?.i === i ? 'Vole ' + esc(nameOf(sheet.steal.to)) : esc(c.w.trim()) || '...'}</b></p></div>`).join('')}</div>${count()}<div class="sp"></div><button data-edit>Corriger mes réponses</button>`
    : `<div class="hd"><b class="let">${S.letter}</b>${clock()}</div><form class="sh" autocomplete="off">${S.themes.map((t, i) => `<div class="lbl"><label for="w${i}">${esc(t)}${PEOPLE.has(t) ? ' <small>(prénom ou nom)</small>' : ''}</label>${!p.stole && !sheet.steal && aim < 0 && S.players.length > 1 ? `<button type="button" data-aim="${i}" aria-label="Voler le mot de quelqu'un pour ${esc(t)}">Voler</button>` : ''}</div>${aim === i || sheet.steal?.i === i ? theft(i) : `<input id="w${i}" data-w="${i}" maxlength="${MAX_LEN}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="sentences" enterkeyhint="${i < NB - 1 ? 'next' : 'done'}">`}`).join('')}<p class="hint">Pas d'idée ? Laisse vide, on zappe le thème.${p.stole || sheet.steal || S.players.length < 2 ? '' : ' Ou vole un mot, une seule fois par partie.'}</p><button class="go">Terminé !</button></form>${count()}`,
  check: (p) => {
    const vote = S.rows.some((r) => r.st === 'ok' && r.id !== me.id);
    return `<div class="hd"><b class="let">${S.letter}</b>${clock()}</div><h1>${esc(S.themes[S.k])}</h1><p>${vote ? `Touche une réponse pour la refuser. Il faut ${needRule(S.voters - 1)}.` : 'Rien à voter pour toi ici.'}</p>
    <div class="my">${S.rows.map((r) => { const x = S.players.find((y) => y.id === r.id), own = r.id === me.id, no = chk.no.includes(r.id), can = r.st === 'ok' && !own;
      return `<${can ? `button data-ref="${esc(r.id)}" aria-pressed="${no}"` : 'div'} class="s-${no ? 'no' : r.st}">${creature(x?.seed || 1, x?.color)}<p><small>${own ? 'Toi' : esc(x?.name || '?')}${r.by ? `, <span class="by">visé par ${esc(r.by)}</span>` : ''}</small><b>${esc(r.w) || '...'}</b></p><span>${no ? 'Tu refuses' : r.st === 'ok' ? `<i data-no="${esc(r.id)}"></i>` : STATUS[r.st]}</span></${can ? 'button' : 'div'}>`; }).join('')}</div>
    <div class="sp"></div><div class="ft">${count()}<button class="${chk.ok ? '' : 'go'}" data-ok>${chk.ok ? 'Validé, on attend les autres' : chk.no.length ? 'Valider mes refus' : vote ? 'Tout est bon' : 'Suivant'}</button></div>`;
  },
  reveal: (p) => `${top(p)}${mine(p)}${place(p)}${boss() ? themes('Prochaine manche') : ''}<div class="sp"></div>${foot(p)}`,
  podium: (p) => `${top(p)}<div class="mid"><div class="giant">${creature(p.seed, p.color)}</div><h1>${p.rank === 1 ? 'Victoire !' : `Tu finis ${p.rank}e`}</h1><p>${pts(p.score)} points</p></div>${totalList(S.tot, me.id)}${other()}${lead('On rejoue')}`,
};

// Écrans propres au mode sans télé : tout ce que la télé montrerait est sur chaque téléphone
const board = () => `<div class="tb">${S.players.map((x) => `<div class="${x.id === me.id ? 'meu' : ''}"><span>${x.rank}</span>${creature(x.seed, x.color)}<b>${esc(x.name)}</b><span>${pts(x.score)}</span>${S.phase === 'reveal' ? `<span class="g ${x.gain ? 'ye' : ''}">${x.gain ? '+' + pts(x.gain) : 0}</span>` : ''}</div>`).join('')}</div>`;
const table = {
  lobby: () => `${tabs()}<div class="inv"><div class="qrp">${qrSvg(code)}</div><p>Scanne pour jouer, ou tape le code <b class="ye">${esc(code)}</b></p><button data-share>Partager le lien</button></div>${totalNote(S.tot, me.id)}
    <p class="cy">${plural(S.players.length, 'joueur')}</p>
    <div class="ppl">${S.players.map((x) => `<span>${creature(x.seed, x.color)}<b>${esc(x.name)}</b></span>`).join('')}</div>${themes('Thèmes de la première manche')}${sets()}<div class="sp"></div>
    ${lead('Lancer la partie') || `<p class="cen">${esc(S.players.find((x) => x.id === S.chef)?.name || '')} va lancer la partie</p>`}`,
  reveal: (p) => `${mine(p)}${board()}${themes('Prochaine manche')}<div class="sp"></div>${foot(p)}`,
  podium: (p) => { const w = S.players.filter((x) => x.rank === 1); return `<div class="win"><div class="giant">${creature(w[0].seed, w[0].color)}</div><h1>${w.length > 1 ? 'Égalité !' : p.rank === 1 ? 'Tu gagnes !' : esc(w[0].name) + ' gagne !'}</h1></div>
    ${board()}${S.aw.map(([t, n, v]) => `<p>${esc(t)} : <b class="ye">${esc(n)}</b>, ${esc(v)}</p>`).join('')}${totalList(S.tot, me.id)}<div class="sp"></div>${other()}${lead('On rejoue')}`; },
};
