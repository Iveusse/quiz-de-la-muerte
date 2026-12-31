#!/usr/bin/env node
// Veille du jeu, à laisser tourner sur un Mac : un test par minute, une alerte après 2 échecs de suite.
//   node veille.mjs                 alerte sur le Mac (notification et voix)
//   node veille.mjs mon-sujet       en plus, notification sur le téléphone avec l'appli ntfy, abonnée à ce même sujet
//   node veille.mjs mon-sujet test  envoie une fausse alerte pour vérifier
import { execFile } from 'node:child_process';
const SRC = 'https://iveusse.github.io/quiz-de-la-muerte/tools/veille-core.mjs';
if (typeof WebSocket === 'undefined') { console.error('Il faut Node 22 ou plus récent (node -v pour voir le tien).'); process.exit(1); }
const code = process.env.CORE ? null : await fetch(SRC).then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.status)))).catch((e) => { console.error('Impossible de charger le test :', e.message); process.exit(1); });
const { check } = await import(process.env.CORE || 'data:text/javascript,' + encodeURIComponent(code));
const topic = /^[\w-]{6,64}$/.test(process.argv[2] || '') ? process.argv[2] : '', EVERY = Number(process.env.EVERY) || 60000;
const clock = () => new Date().toLocaleTimeString('fr-FR');
function alert(title, text, loud) {
  console.log(`\n${loud ? '🚨' : '✅'} ${clock()} ${title}\n${text}\n`);
  if (process.platform === 'darwin') {
    execFile('osascript', ['-e', 'on run a', '-e', 'display notification (item 2 of a) with title (item 1 of a) sound name "Sosumi"', '-e', 'end run', title, text], () => {});
    if (loud) execFile('say', ['-v', 'Thomas', 'Alerte. ' + title], () => {});
  }
  if (topic) fetch('https://ntfy.sh/', { method: 'POST', body: JSON.stringify({ topic, title, message: text, priority: loud ? 5 : 3, tags: [loud ? 'skull' : 'white_check_mark'], click: 'https://iveusse.github.io/quiz-de-la-muerte/etat.html' }) }).catch(() => console.log('  (envoi au téléphone raté)'));
}
if (process.argv[3] === 'test') { alert('Test de la veille', 'Si tu lis ça, les alertes marchent.', true); setTimeout(() => process.exit(), 4000); } else {
  let fails = 0, down = false, slow = 0;
  console.log(`Veille lancée, un test toutes les ${EVERY / 1000} s. Ctrl+C pour arrêter.${topic ? ` Téléphone : sujet ntfy « ${topic} ».` : ''}`);
  for (;;) {
    const r = await check().catch((e) => ({ ok: false, bad: [e.message], warn: [] }));
    if (r.ok) {
      if (down) alert('Le jeu remarche', 'Tout répond à nouveau.', false);
      fails = 0; down = false; slow = r.warn.length ? slow + 1 : 0;
      console.log(`${clock()}  OK  ${r.ms} ms  ${r.stats ? `parties lancées depuis le début : ${r.stats.lancees}` : ''}  ${r.warn.join(', ')}`);
      if (slow === 3) alert('Le jeu rame', r.warn.join('. '), false);
    } else {
      fails++; console.log(`${clock()}  ÉCHEC ${fails}  ${r.bad.join(' | ')}`);
      if (fails === 2 || (down && fails % 10 === 0)) { down = true; alert(r.all ? 'Rien ne répond' : 'Le jeu est en panne', (r.all ? "Vérifie d'abord ta connexion. " : '') + r.bad.join('. '), true); }
    }
    await new Promise((f) => setTimeout(f, fails && !down ? 15000 : EVERY)); // premier échec : on revérifie vite
  }
}
