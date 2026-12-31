// Le test de bout en bout, commun à etat.html et au script du Mac : la page répond, et un message fait l'aller-retour par le serveur du jeu.
export const SITE = 'https://iveusse.github.io/quiz-de-la-muerte/';
const REF = 'yhafrtjvcziqqxadcxfk', KEY = 'sb_publishable_cGtfZEyM8T3nkMyaTJ1vyA_88ugL7f5'; // clé publique, la même que dans js/config.js
const late = (ms, what) => new Promise((_, no) => setTimeout(() => no(new Error(`${what} : pas de réponse en ${ms / 1000} s`)), ms));
async function page(path) {
  const r = await Promise.race([fetch(`${SITE}${path}?veille=${Date.now()}`, { cache: 'no-store' }), late(12000, path || 'accueil')]);
  if (!r.ok) throw new Error(`${path || 'accueil'} : erreur ${r.status}`);
  const t = await r.text(); if (t.length < 200) throw new Error(`${path || 'accueil'} : page vide`);
}
// Une seule connexion, qui s'écoute elle-même : 2 messages par test
function echo() {
  let ws; const t0 = Date.now(), topic = 'realtime:quiz-muerte-veille-' + Math.random().toString(36).slice(2, 8);
  const go = new Promise((yes, no) => {
    ws = new WebSocket(`wss://${REF}.supabase.co/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`);
    const put = (event, payload, ref) => ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: '1' }));
    ws.onopen = () => put('phx_join', { config: { broadcast: { self: true, ack: false }, presence: { key: '' }, postgres_changes: [] } }, '1');
    ws.onerror = () => no(new Error('serveur du jeu injoignable'));
    ws.onclose = (e) => no(new Error(`serveur du jeu : connexion fermée (${e.code})`));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data); if (m.topic !== topic) return;
      if (m.event === 'phx_reply' && m.ref === '1') { if (m.payload.status !== 'ok') return no(new Error('serveur du jeu : salon refusé, ' + JSON.stringify(m.payload.response).slice(0, 160))); put('broadcast', { type: 'broadcast', event: 'ping', payload: { t: 1 } }, '2'); }
      else if (m.event === 'broadcast') yes(Date.now() - t0);
      else if (m.event === 'system' && m.payload?.status === 'error') no(new Error('serveur du jeu : ' + String(m.payload.message).slice(0, 160)));
    };
  });
  return Promise.race([go, late(12000, 'serveur du jeu')]).finally(() => { try { ws.onclose = null; ws.close(); } catch {} });
}
async function counts() {
  const r = await Promise.race([fetch(`https://${REF}.supabase.co/rest/v1/rpc/muerte_stats`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' }), late(12000, 'compteurs')]);
  if (!r.ok) throw new Error('compteurs : erreur ' + r.status); return r.json();
}
// bad : on ne peut plus jouer. warn : le jeu marche, mais à surveiller.
export async function check() {
  const [a, b, c, e, s] = await Promise.allSettled([page(''), page('js/main.js'), page('compat/app.js'), echo(), counts()]), bad = [], warn = [];
  for (const x of [a, b, c]) if (x.status === 'rejected') bad.push('Site : ' + (x.reason?.message || x.reason));
  if (e.status === 'rejected') bad.push(e.reason?.message || String(e.reason)); else if (e.value > 4000) warn.push(`Serveur lent : ${(e.value / 1000).toFixed(1)} s`);
  if (s.status === 'rejected') warn.push(s.reason?.message || String(s.reason));
  return { ok: !bad.length, bad, warn, ms: e.value || 0, stats: s.value || null, all: bad.length >= 4 };
}
