import { RealtimeClient } from '../vendor/realtime.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

// Un salon = un canal commun. L'hôte y envoie "state" à tout le monde.
// Les joueurs, eux, parlent à l'hôte sur une ligne directe (un canal à deux) : le serveur compte un message par appareil
// qui reçoit, et les autres téléphones n'ont pas besoin de ces messages. L'hôte annonce dans "state" (pv) les lignes qu'il
// écoute. Tant qu'elle n'y est pas, ou si elle tombe, le joueur repasse par le canal commun.
const PV_MS = 8000, MAX_PV = 24;
// Secrets (le mot de l'imposteur) : l'hôte les envoie sur la ligne directe, jamais dans "state", que tout le monde reçoit.
export function openRoom(code, { onState, onMsg, onSecret, onStatus, me }) {
  const client = new RealtimeClient(SUPABASE_URL.replace(/^http/, 'ws') + '/realtime/v1', { params: { apikey: SUPABASE_KEY } });
  const topic = 'quiz-muerte-' + code, timers = new Set(), lines = new Map();
  let closed = false, heard = 0;
  // Garde un canal ouvert. Les reprises s'espacent, avec un peu de hasard pour que tous ne reviennent pas en même temps.
  function keep(name, events, onReady) {
    const line = { ch: null, ready: false }; let tries = 0, retry = 0;
    const join = () => {
      if (closed) return;
      const mine = client.channel(name, { config: { broadcast: { self: false, ack: false } } });
      line.ch = mine;
      for (const [event, f] of events) mine.on('broadcast', { event }, (m) => { if (!closed) f(m.payload); });
      mine.subscribe((s) => {
        if (closed || line.ch !== mine) return;
        line.ready = s === 'SUBSCRIBED';
        if (line.ready) tries = 0;
        onReady?.(line.ready);
        if (!line.ready) {
          clearTimeout(retry); timers.delete(retry);
          retry = setTimeout(async () => { line.ch = null; try { await client.removeChannel(mine); } catch {} join(); }, Math.min(8000, 1200 * 1.6 ** tries++) * (1 + Math.random() * .5));
          timers.add(retry);
        }
      });
    };
    join();
    return line;
  }
  const got = (m) => {
    if (m?.pv && typeof m.id === 'string' && m.id.length <= 40 && !lines.has(m.id) && lines.size < MAX_PV) lines.set(m.id, keep(`${topic}-${m.id}`, [['msg', onMsg]]));
    onMsg(m);
  };
  const main = keep(topic, [
    ...(onState ? [['state', (s) => { heard = me && s?.pv?.includes(me) ? Date.now() : 0; if (s) delete s.pv; onState(s); }]] : []),
    ...(onSecret ? [['secret', (m) => { if (m?.to === me) onSecret(m); }]] : []),
    ...(onMsg ? [['msg', got]] : [])], (ok) => onStatus?.(ok));
  const direct = me ? keep(`${topic}-${me}`, onSecret ? [['secret', onSecret]] : []) : null;
  const put = (line, event, payload) => { if (line.ready && line.ch) line.ch.send({ type: 'broadcast', event, payload }); };
  return {
    send(event, payload) {
      if (event === 'state') put(main, event, { ...payload, pv: [...lines].filter(([, l]) => l.ready).map(([id]) => id) });
      else if (direct?.ready && Date.now() - heard < PV_MS) put(direct, event, payload);
      else put(main, event, me ? { ...payload, pv: 1 } : payload);
    },
    // wide : la ligne directe ne répond pas, on passe par le canal commun. Seul le téléphone visé l'affiche.
    tell(id, payload, wide) { const l = lines.get(id); if (l?.ready && !wide) put(l, 'secret', payload); else if (wide) put(main, 'secret', { ...payload, to: id }); },
    close() { closed = true; timers.forEach(clearTimeout); client.disconnect(); },
  };
}
