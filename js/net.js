import { RealtimeClient } from '../vendor/realtime.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

// Un salon = un canal. L'hôte envoie "state", les joueurs envoient "msg".
export function openRoom(code, { onState, onMsg, onStatus }) {
  const client = new RealtimeClient(SUPABASE_URL.replace(/^http/, 'ws') + '/realtime/v1', { params: { apikey: SUPABASE_KEY } });
  let ch = null, ready = false, closed = false, retry = 0;
  const join = () => {
    if (closed) return;
    const mine = client.channel('quiz-muerte-' + code, { config: { broadcast: { self: false, ack: false } } });
    ch = mine;
    if (onState) mine.on('broadcast', { event: 'state' }, (m) => { if (!closed) onState(m.payload); });
    if (onMsg) mine.on('broadcast', { event: 'msg' }, (m) => { if (!closed) onMsg(m.payload); });
    mine.subscribe((s) => {
      if (closed || ch !== mine) return;
      ready = s === 'SUBSCRIBED';
      onStatus && onStatus(ready);
      if (!ready) {
        clearTimeout(retry);
        retry = setTimeout(async () => { ch = null; try { await client.removeChannel(mine); } catch {} join(); }, 1500);
      }
    });
  };
  join();
  return {
    send(event, payload) { if (ready && ch) ch.send({ type: 'broadcast', event, payload }); },
    close() { closed = true; clearTimeout(retry); client.disconnect(); },
  };
}
