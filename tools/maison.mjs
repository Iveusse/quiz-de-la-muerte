#!/usr/bin/env node
// Le jeu en entier sur un ordinateur, pour le wifi de la maison : ni internet, ni GitHub, ni Supabase.
// Lancer : caffeinate -i node tools/maison.mjs [port]
// Il sert les pages et parle le même langage que le serveur temps réel, le jeu n'est pas modifié (seule son adresse change au passage).
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = +process.argv[2] || 8150;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const ONLINE = readFileSync(ROOT + '/js/config.js', 'utf8').match(/SUPABASE_URL = '([^']+)'/)[1];
// Le wifi de la maison d'abord (en0 sur Mac), jamais un VPN. IP=192.168.x.x pour l'imposer
const lan = () => { if (process.env.IP) return process.env.IP; const l = Object.entries(networkInterfaces()).flatMap(([n, a]) => a.filter((x) => x.family === 'IPv4' && !x.internal && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(x.address)).map((x) => [/^en\d/.test(n) ? n : 'z' + n, x.address])).sort((a, b) => (a[0] < b[0] ? -1 : 1)); return l[0]?.[1]; };

const server = http.createServer(async (req, res) => {
  const host = req.headers.host || '', url = new URL(req.url, 'http://x'), ip = lan();
  // Ouvert sur l'ordinateur lui-même : on passe sur l'adresse du wifi, sinon le QR code ne marcherait pour personne
  if (/^(localhost|127\.)/.test(host) && ip && url.pathname.endsWith('/')) return res.writeHead(302, { location: `http://${ip}:${PORT}${req.url}` }).end();
  let f; try { f = path.join(ROOT, decodeURIComponent(url.pathname)); } catch { return res.writeHead(400).end(); }
  if ((f !== ROOT && !f.startsWith(ROOT + path.sep)) || /[\\/]\./.test(f.slice(ROOT.length))) return res.writeHead(404).end();
  if (url.pathname.endsWith('/')) f = path.join(f, 'index.html');
  try {
    let d = await readFile(f); const ext = path.extname(f);
    if (ext === '.js') d = d.toString().replaceAll(ONLINE, 'http://' + host);
    res.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(d);
  } catch { res.writeHead(404).end(); }
});

// Temps réel : des canaux, et chaque message repart vers les autres appareils du canal
const all = new Set();
function frame(data, op = 1) {
  const b = Buffer.from(data), n = b.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.alloc(10);
  if (n >= 65536) { h[0] = 128 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, b]);
}
// Un envoi part en binaire : type 3, cinq longueurs, le format (1 : JSON), puis canal, nom et contenu
function unpack(d) {
  if (d[0] !== 3 || d.length < 7) return '';
  let o = 7; const [j, r, t, e, meta] = [1, 2, 3, 4, 5].map((i) => { const x = d.toString('utf8', o, o + d[i]); o += d[i]; return x; });
  if (d[6] !== 1) return '';
  return `[${JSON.stringify(j)},${JSON.stringify(r)},${JSON.stringify(t)},"broadcast",{"type":"broadcast","event":${JSON.stringify(e)},"payload":${d.toString('utf8', o)}}]`;
}
function onText(c, text) {
  let m; try { m = JSON.parse(text); } catch { return; }
  const arr = Array.isArray(m), [join, ref, topic, event, payload] = arr ? m : [m.join_ref, m.ref, m.topic, m.event, m.payload];
  const say = (x, j, r, ev, p) => x.s.write(frame(JSON.stringify(x.arr ? [j, r, topic, ev, p] : { join_ref: j, ref: r, topic, event: ev, payload: p })));
  c.arr = arr;
  const ok = (response = {}) => say(c, join, ref, 'phx_reply', { status: 'ok', response });
  if (event === 'phx_join') { c.t.set(topic, join); ok({ postgres_changes: [] }); } else if (event === 'phx_leave') { ok(); c.t.delete(topic); } else if (event === 'heartbeat' || event === 'access_token') ok();
  else if (event === 'broadcast') for (const x of all) if (x !== c && x.t.has(topic)) say(x, null, null, 'broadcast', payload);
}
server.on('upgrade', (req, s, head) => {
  const key = req.headers['sec-websocket-key']; if (!key) return s.destroy();
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  s.setNoDelay(true); s.setTimeout(90000, () => s.destroy());
  const c = { s, t: new Map(), arr: true }; all.add(c); let buf = head?.length ? head : Buffer.alloc(0), parts = [], bin = false;
  const end = () => { all.delete(c); }; s.on('close', end); s.on('error', () => s.destroy());
  const eat = () => {
    for (;;) {
      if (buf.length < 2) return;
      const op = buf[0] & 15, fin = buf[0] & 128; let n = buf[1] & 127, o = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; }
      if (n > 4e6 || !(buf[1] & 128)) return s.destroy();
      if (buf.length < o + 4 + n) return;
      const k = buf.subarray(o, o + 4), d = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) d[i] ^= k[i & 3];
      buf = buf.subarray(o + 4 + n);
      if (op === 8) { s.end(frame(d.subarray(0, 2), 8)); return end(); }
      if (op === 9) s.write(frame(d, 10)); else if (op < 3) { if (op) bin = op === 2; parts.push(d); if (fin) { const raw = Buffer.concat(parts), t = bin ? '' : raw.toString(); parts = []; onText(c, bin ? unpack(raw) : t); } }
    }
  };
  s.on('data', (d) => { buf = Buffer.concat([buf, d]); eat(); }); eat();
});
server.on('error', (e) => { console.log(e.code === 'EADDRINUSE' ? `Déjà lancé dans une autre fenêtre (port ${PORT} pris). Ferme-la, ou relance avec un autre port.` : e.message); process.exit(1); });
server.listen(PORT, '0.0.0.0', () => {
  const ip = lan(); if (!ip) console.log('Pas de wifi : connecte cet ordinateur au même réseau que les téléphones, puis relance.');
  const url = `http://${ip || 'localhost'}:${PORT}/`;
  try { // QR code dans la fenêtre
    const q = new Function(readFileSync(ROOT + '/vendor/qrcode.js', 'utf8').replace(/export\s*\{\s*(\w+) as default\s*\};?/, ';return $1;'))()(0, 'M'); q.addData(url); q.make();
    const n = q.getModuleCount(), on = (y, x) => y >= 0 && x >= 0 && y < n && x < n && q.isDark(y, x);
    for (let y = -2; y < n + 2; y += 2) { let l = ''; for (let x = -2; x < n + 2; x++) l += on(y, x) ? (on(y + 1, x) ? ' ' : '▄') : on(y + 1, x) ? '▀' : '█'; console.log('\x1b[97;40m' + l + '\x1b[0m'); }
  } catch {}
  console.log(`\nLe jeu tourne ici, sans internet : ${url}\nTous les téléphones et la télé sur le même wifi. Laisse cette fenêtre ouverte (Ctrl + C pour arrêter).`);
});
