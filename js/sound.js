let ctx = null, on = true;
export const unlock = () => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch {} };
export const setSound = (v) => { on = v; };
export const soundOn = () => on;
function notes(list, type = 'triangle', vol = 0.16) {
  if (!ctx || !on) return;
  let t = ctx.currentTime + 0.02;
  for (const [f, d] of list) {
    if (f) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d);
    }
    t += d * 0.9;
  }
}
export const sfx = {
  join: () => notes([[523, 0.07], [784, 0.12]]),
  start: () => notes([[392, 0.1], [523, 0.1], [659, 0.1], [784, 0.25]]),
  question: () => notes([[330, 0.08], [440, 0.14]]),
  answer: () => notes([[880, 0.05]], 'triangle', 0.08),
  tick: () => notes([[220, 0.06]], 'triangle', 0.12),
  reveal: () => notes([[523, 0.09], [659, 0.09], [1047, 0.3]]),
  hit: () => notes([[300, 0.06], [220, 0.06], [150, 0.2]], 'sawtooth', 0.07),
  win: () => notes([[523, 0.12], [523, 0.12], [523, 0.12], [659, 0.3], [587, 0.15], [659, 0.15], [784, 0.5]]),
};
