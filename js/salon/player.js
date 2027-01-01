import { mineText } from '../vu.js';
import { openRoom } from '../net.js';
import { startHost } from './host.js';
import { every, listen, onStop, nav, GAMES, THE, NEEDS } from '../life.js';
import { totalList } from '../tally.js';
import { probe } from '../report.js';
import { qrSvg, share } from '../invite.js';
import { themesOf } from '../bac/themes.js';
import { esc, pts, creature, stayAwake, TEAMS, loadMe, saveMe } from '../common.js';
import { bar, backBar, helpBtn, face, waiting, lostText } from '../ui.js';
import { bindBar, showRules, addTv } from '../menu.js';
import { RULES } from '../regles.js';
import { sizes, canJoin } from './teams.js';
import { OPTS, isFree, about } from './settings.js';

// Le salon vu d'un téléphone. Pages : '' (salon), 'set' (règles et réglages du jeu choisi), 'teams'
let app, room, code, me, S = null, joined = false, last = 0, born = 0, key = '', engine = null, page = '', sel = null, picking = 0;
const $$ = (s) => app.querySelectorAll(s);

export function startPlayer(root, c, auto = false) {
  app = root; code = c; document.body.className = 'phone';
  S = null; joined = false; last = 0; key = ''; room = null; engine = null; sel = null; picking = 0; page = nav.page || ''; nav.page = '';
  me = loadMe();
  probe.get = () => ({ jeu: 'salon', partie: code, mode: S?.mode, phase: page || 'salon', lance_la_partie: !!engine, dernier_message_s: last ? Math.round((Date.now() - last) / 1000) : null, moi: me.id, etat: S });
  if (auto === 'table') return;
  if (me.name) enter(); else form(enter);
}
// Salon ouvert sur ce téléphone : il tient la partie et joue aussi
export function startTable(root, resume, from = null) {
  startPlayer(root, null, 'table');
  const go = () => { engine = startHost(root, resume, { id: me.id, onState, onStatus: () => draw() }, from); code = engine.code; room = { send: (_, m) => { if (m.t !== 'bye') engine.send(m); } }; enter(); };
  if (me.name) go(); else form(go);
}
// Demandé une seule fois, puis gardé sur l'appareil. On peut en changer dans le menu.
function form(then) {
  app.innerHTML = `<form class="ph join"><header class="hb"><span></span><b>${code ? 'Salon ' + esc(code) : 'Nouveau salon'}</b><span></span></header><h1>Comment on t'appelle ?</h1>
    <label for="nm">Ton prénom ou surnom, 12 lettres maxi</label><input id="nm" maxlength="12" autocomplete="off" required>
    <div class="face"><span id="cr"></span><button type="button" id="re">Changer de tête</button></div><p class="mut">Ton nom est gardé. La prochaine fois, tu arrives direct dans le salon.</p>
    <div class="sp"></div><button class="go">Entrer dans le salon</button><button type="button" data-out>Retour à l'accueil</button></form>`;
  const paint = () => { app.querySelector('#cr').innerHTML = creature(me.seed, '#ffffff'); }; paint();
  bindBar(app, () => ({}));
  app.querySelector('#re').onclick = () => { me.seed = 1 + Math.floor(Math.random() * 1e6); paint(); };
  app.querySelector('form').onsubmit = (e) => { e.preventDefault(); const n = app.querySelector('#nm').value.trim(); if (!n) return; me.name = n; saveMe(me); then(); };
}
function enter() {
  joined = true; born = last = Date.now(); stayAwake();
  if (!room) { const r = openRoom(code, { me: me.id, onState, onStatus: (ok) => { if (ok) { hi(); tell(); } draw(); } }); room = r; onStop(() => r.close()); }
  every(hi, 4000); every(() => draw(), 500);
  if (engine) { hi(); engine.push(); }
  listen(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') hi(); });
  listen(window, 'pagehide', () => room.send('msg', { t: 'bye', id: me.id }));
  listen(window, 'pageshow', hi);
  draw();
}
const say = (t, x) => room.send('msg', { t, id: me.id, ...x });
// Ce que ce téléphone a déjà vu, pour éviter les redites
const tell = () => { const s = mineText(); if (s) say('vu', { s }); };
const hi = () => say('hi', { name: me.name, seed: me.seed });
const my = () => S?.players.find((p) => p.id === me.id);
const boss = () => S.chef === me.id;
const go = (p) => { page = p; sel = null; draw(true); scrollTo(0, 0); };
function onState(s) {
  if (s.give) return; // message réservé à la télé qui prend le relais
  // Une partie est lancée : on la suit, sans rescanner
  if (s.game && s.game !== 'salon') return nav.swap(s.game, { role: 'player', code });
  last = Date.now(); S = s; draw();
}
function draw(force) {
  if (!joined || (!force && Date.now() - picking < 20000)) return;
  const p = my(), lost = !!S && Date.now() - last > 9000, slow = !S && Date.now() - born > 7000;
  if (S && !boss() && page === 'set') page = '';
  if (S && !boss() && !S.teams) page = '';
  // On ne redessine que si l'écran change, pour ne jamais perdre un appui
  const k = JSON.stringify([S && { ...S, players: S.players.map((x) => ({ ...x })) }, page, sel, lost, slow, me.name]);
  if (!force && k === key) return; key = k;
  app.innerHTML = `<div class="ph sal ${page}">${!S || !p ? waiting(S, code, slow) : page === 'set' ? setPage() : page === 'teams' ? teamPage(p) : hub(p)}</div>${lost ? `<div class="net lost">${esc(lostText(S))}</div>` : ''}`;
  bindBar(app, () => ({ S, me, code, engine, send: say, hi, teams: () => go('teams') }));
  const on = (s, f) => $$(s).forEach((b) => { b.onclick = () => f(b); });
  on('[data-back]', () => go('')); on('[data-page]', (b) => go(b.dataset.page)); on('[data-tv]', () => addTv(code));
  on('[data-share]', async (b) => { const t = await share(code); if (t) b.textContent = t; });
  on('[data-pick]', (b) => { if (S.pick === b.dataset.pick) go('set'); else say('pick', { g: b.dataset.pick }); });
  on('[data-k]', (b) => say('set', { k: b.dataset.k, v: JSON.parse(b.dataset.v) }));
  on('[data-n]', (b) => { sel = null; say('teams', { v: +b.dataset.n }); }); on('[data-how]', (b) => { sel = null; say('how', { v: b.dataset.how }); });
  on('[data-deal]', () => { sel = null; say('deal'); }); on('[data-mix]', () => say('mix')); on('[data-full]', () => showRules(S.pick));
  on('[data-go]', (b) => { b.disabled = true; setTimeout(() => { b.disabled = false; }, 1500); say('go'); });
  on('[data-join]', (b) => { const i = +b.dataset.join; if (sel) { say('move', { who: sel, i }); sel = null; } else say('team', { i }); });
  on('[data-yes]', (b) => say('reply', { to: b.dataset.yes, ok: true })); on('[data-non]', (b) => say('reply', { to: b.dataset.non, ok: false }));
  on('[data-p]', (b) => { const id = b.dataset.p;
    if (!boss()) { if (id !== me.id) say('ask', { to: id }); return; }
    const a = S.players.find((x) => x.id === sel), z = S.players.find((x) => x.id === id);
    if (a && z && a.id !== z.id && a.team !== z.team && a.team >= 0 && z.team >= 0) { say('trade', { a: sel, b: id }); sel = null; } else sel = sel === id ? null : id;
    draw(true); });
  $$('[data-th]').forEach((s) => { s.onfocus = () => { picking = Date.now(); }; s.onchange = () => { picking = 0; say('theme', { i: +s.dataset.th, v: s.value }); s.blur(); }; s.onblur = () => { picking = 0; draw(true); }; });
}
const ICONS = {
  quiz: '<svg aria-hidden="true" viewBox="0 0 64 74"><path d="M37 4 9 42h18l-6 28 34-42H35Z"/></svg>',
  bac: '<svg aria-hidden="true" viewBox="0 0 64 74"><path d="M10 66 32 8l22 58M18 47h28"/></svg>',
  imposteur: '<svg aria-hidden="true" viewBox="0 0 64 74"><path d="M5 24c9-6 18-4 27 2 9-6 18-8 27-2 1 18-5 28-14 28-6 0-9-6-13-6s-7 6-13 6C10 52 4 42 5 24Z"/><path d="M16 34h9M39 34h9"/></svg>',
};
const seg = (label, attr, opts, cur) => `<div class="sg"><p>${label}</p><div class="gm" role="group" aria-label="${label}">${opts.map(([v, t]) => `<button type="button" ${attr(v)} aria-pressed="${v === cur}">${t}</button>`).join('')}</div></div>`;
const opt = (label, k, name, cur = S.set[k]) => seg(label, (v) => `data-k="${k}" data-v='${JSON.stringify(v)}'`, OPTS[k].map((v) => [v, name(v)]), cur);
const yes = (v) => (v ? 'Oui' : 'Non');
const teamText = () => { if (!S.teams) return 'Sans équipe'; if (S.players.some((p) => p.team < 0)) return `${S.teams} équipes`; return 'Équipes : ' + sizes(S.players, S.teams).join(S.teams > 2 ? ' / ' : ' contre '); };
const asked = () => { const from = Object.keys(S.asks).filter((id) => S.asks[id] === me.id).map((id) => S.players.find((p) => p.id === id)).filter(Boolean)[0];
  return from ? `<div class="ask"><p><b>${esc(from.name)}</b> veut échanger sa place avec toi et te laisser les ${TEAMS[from.team]?.name || ''}.</p><div class="set"><button type="button" data-non="${esc(from.id)}">Non</button><button type="button" class="go" data-yes="${esc(from.id)}">D'accord</button></div></div>` : ''; };
const evening = () => { if (!S.tot) return ''; const w = S.last ? `<p class="mut">Dernière partie, ${THE[S.last.game]} : ${esc(S.last.who)}</p>` : '';
  return `<section class="ev1">${totalList(S.tot, me.id, 1)}${w}</section>`; };

const few = () => S.players.filter((x) => !x.off).length < (NEEDS[S.pick] || 1);
function hub(p) {
  const chief = S.players.find((x) => x.id === S.chef), head = bar('Salon ' + esc(code), helpBtn), T = S.teams && TEAMS[p.team];
  const crowd = `<div class="ppl">${S.players.map((x) => face(x, (x.off ? 'off ' : '') + (S.teams && x.team >= 0 ? 't' + x.team : ''))).join('')}</div>`;
  if (!boss()) return `${head}${asked()}<div class="me1">${creature(p.seed, p.color)}<h1>Tu es dedans, ${esc(p.name)}</h1></div>
    ${S.teams ? `<div class="tm1" style="--c:${T ? T.color : 'var(--panel)'}" ${T ? 'data-in' : ''}><span>Ton équipe</span><b>${T ? T.name : 'Pas encore choisie'}</b></div>` : ''}${crowd}${evening()}<div class="sp"></div>
    <div class="cmd"><p class="cen"><b>${esc(chief?.name || '')} choisit le jeu...</b></p>${S.teams ? `<button type="button" data-page="teams" class="${S.how === 'joueurs' && !T ? 'go' : ''}">${S.how === 'joueurs' ? (T ? "Changer d'équipe" : 'Choisir mon équipe') : 'Voir les équipes'}</button>` : ''}</div>`;
  return `${head}${asked()}<div class="inv1"><div class="qrp">${qrSvg(code)}</div><div><button type="button" data-share>Partager le lien</button>${S.mode === 'table' ? '<button type="button" data-tv>Ajouter une télé</button>' : '<p class="mut">La télé affiche le salon. Toi, tu commandes d\'ici.</p>'}</div></div>${crowd}
    <h2>On joue à quoi ?</h2><div class="gs">${Object.keys(GAMES).map((g) => `<button type="button" data-pick="${g}" aria-pressed="${g === S.pick}">${ICONS[g]}<b>${GAMES[g]}</b><span>${about(g, S.set)}</span></button>`).join('')}</div>${evening()}<div class="sp"></div>
    <div class="cmd"><div class="set"><button type="button" data-page="teams">${teamText()}</button><button type="button" data-page="set">Réglages</button></div><button type="button" class="go" data-go ${few() ? 'disabled' : ''}>${few() ? `Il faut ${NEEDS[S.pick]} joueurs` : 'Lancer ' + THE[S.pick]}</button></div>`;
}
function setPage() {
  const s = S.set, quiz = S.pick === 'quiz', imp = S.pick === 'imposteur', sk = quiz ? 'secs' : 'bsecs', free = isFree(s);
  const clock = imp ? (s.young ? opt('Chrono', 'free', (v) => (v ? 'Sans' : 'Avec')) : '') : seg('Chrono', (v) => (v === 0 ? 'data-k="free" data-v="true"' : `data-k="${sk}" data-v="${v}"`), [...(s.young ? [[0, 'Sans']] : []), ...OPTS[sk].map((v) => [v, v + ' s'])], free ? 0 : s[sk]);
  return `${backBar(GAMES[S.pick])}<div class="card"><p>${RULES[S.pick].short}</p><button type="button" data-full>Toutes les règles</button></div>
    ${opt('Niveau', 'young', (v) => (v ? '8-20 ans' : 'Adultes'))}${clock}
    ${imp ? `${opt('Indices', 'oral', (v) => (v ? 'À voix haute' : 'Au clavier'))}<p class="mut">${s.oral ? 'Autour d\'une table, ou pendant un appel.' : 'Pour jouer à distance : les indices tapés s\'affichent chez tout le monde.'}</p>${opt('Manches', 'irounds', String)}` : quiz ? `${S.mode === 'tv' ? opt("La question s'affiche", 'qtv', (v) => (v ? 'Télé seulement' : 'Partout')) : ''}${opt('Questions', 'count', String)}${opt('Manches surprises', 'fun', yes)}${s.fun ? opt('Question lue à voix haute', 'aloud', yes) : ''}`
    : `${opt('Manches', 'rounds', String)}<div class="nt"><p>Thèmes de la première manche</p>${s.next.map((x, i) => `<select data-th="${i}" aria-label="Thème ${i + 1}">${[...themesOf(s.young)].sort((a, b) => a.localeCompare(b, 'fr')).map((y) => `<option ${y === x ? 'selected' : ''} ${y !== x && s.next.includes(y) ? 'disabled' : ''}>${esc(y)}</option>`).join('')}</select>`).join('')}<button type="button" data-mix>Tirer 5 autres thèmes</button></div>`}
    <div class="sp"></div><div class="cmd"><button type="button" class="go" data-back>C'est réglé</button></div>`;
}
function teamPage(p) {
  const n = S.teams, l = S.players, b = boss(), free = S.how === 'joueurs', wait = l.filter((x) => x.team < 0), who = sel && l.find((x) => x.id === sel);
  const one = (x) => { const can = b || (free && x.id !== me.id && p.team >= 0 && x.team !== p.team); return `<${can ? `button type="button" data-p="${esc(x.id)}" aria-pressed="${sel === x.id}"` : 'div'} class="mb">${creature(x.seed, x.color)}<span>${esc(x.name)}${S.asks[me.id] === x.id ? '<small>Demandé</small>' : ''}</span></${can ? 'button' : 'div'}>`; };
  const cols = n ? `<div class="tc">${TEAMS.slice(0, n).map((t, i) => { const id = who ? who.id : me.id, now = who ? who.team : p.team, open = (who || free) && now !== i && canJoin(l.map((x) => ({ ...x })), n, id, i);
    return `<section style="--c:${t.color}"><h2>${t.name}</h2>${l.filter((x) => x.team === i).map(one).join('')}${open ? `<button type="button" class="jn" data-join="${i}">${who ? 'Mettre ici' : 'Je viens ici'}</button>` : ''}</section>`; }).join('')}</div>${wait.length ? `<p class="mut">Sans équipe pour l'instant :</p><div class="ppl">${wait.map(one).join('')}</div>` : ''}` : '';
  const tip = !n ? '' : b ? (who ? `Touche un joueur d'une autre équipe pour l'échanger avec ${esc(who.name)}.` : "Touche un joueur pour l'échanger. Jamais plus d'un joueur d'écart.") : free ? 'Équipe pleine ? Touche un joueur pour lui proposer un échange.' : 'Les équipes sont tirées au sort par ' + esc(l.find((x) => x.id === S.chef)?.name || 'le chef') + '.';
  return `${backBar('Équipes')}${asked()}<p class="mut">Valables pour tous les jeux.</p>
    ${b ? `${seg("Nombre d'équipes", (v) => `data-n="${v}"`, [[0, 'Sans'], [2, '2'], [3, '3'], [4, '4']], n)}${n ? seg('Qui choisit ?', (v) => `data-how="${v}"`, [['hasard', 'Le hasard'], ['joueurs', 'Les joueurs']], S.how) : ''}` : ''}${cols}${tip ? `<p class="mut">${tip}</p>` : ''}${b && free && wait.length ? '<p class="mut">Au lancement, ceux qui n\'ont pas choisi sont placés au hasard.</p>' : ''}
    <div class="sp"></div><div class="cmd">${b && n ? '<button type="button" data-deal>Mélanger au hasard</button>' : ''}<button type="button" class="go" data-back>C'est bon</button></div>`;
}
