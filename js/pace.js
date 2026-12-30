// Cadence des envois de l'hôte : les changements rapprochés partent ensemble, et sans changement un rappel suffit
const GAP_MS = 300, BEAT_MS = 3000;
// near : le téléphone qui tient la partie, mis à jour presque tout de suite sans passer par le réseau
export function pace(push, near) {
  let timer = 0, local = 0, last = 0;
  const stop = () => { clearTimeout(timer); clearTimeout(local); timer = local = 0; };
  const now = () => { stop(); last = Date.now(); push(); };
  return { now, stop,
    soon() {
      if (!timer) timer = setTimeout(now, Math.max(60, GAP_MS - (Date.now() - last)));
      if (near && !local) local = setTimeout(() => { local = 0; near(); }, 40);
    },
    beat() { if (Date.now() - last >= BEAT_MS) now(); } };
}
