import qrcode from '../vendor/qrcode.js';
export const inviteUrl = (code) => location.origin + location.pathname + '?p=' + code;
export function qrSvg(code) {
  const qr = qrcode(0, 'M'); qr.addData(inviteUrl(code)); qr.make();
  const n = qr.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg role="img" aria-label="QR code pour rejoindre" viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><path d="${d}" fill="#241038"/></svg>`;
}
export async function share(code) {
  const url = inviteUrl(code);
  if (navigator.share) { try { await navigator.share({ title: 'Quiz de la muerte', text: 'Rejoins ma partie de Quiz de la muerte', url }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; } }
  try { await navigator.clipboard.writeText(url); return 'Lien copié'; } catch { return url; }
}
