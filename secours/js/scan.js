import { inviteUrl } from './invite.js';

// Lit un code de partie dans le texte d'un QR code. On ne garde que le code : on n'ouvre jamais l'adresse scannée.
export function codeFrom(text, home = inviteUrl('')) {
  const m = String(text).trim().match(/^(.*[?&]p=)(\d{4})$/);
  return m && m[1].replace(/^http:/, 'https:') === home.replace(/^http:/, 'https:') ? m[2] : null;
}
// Lecteur du navigateur s'il existe (Chrome sur Android), sinon jsQR (iPhone, Firefox...)
async function reader() {
  try {
    if (window.BarcodeDetector && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
      const d = new BarcodeDetector({ formats: ['qr_code'] });
      let own = null;
      // Annoncé mais en panne sur certains Android : on passe alors à jsQR
      return async (v) => { if (own) return own(v); try { return (await d.detect(v))[0]?.rawValue; } catch { own = await builtin(); return own(v); } };
    }
  } catch {}
  return builtin();
}
async function builtin() {
  const jsQR = (await import('../vendor/jsqr.js')).default, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  return async (v) => {
    const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    x.drawImage(v, 0, 0, c.width, c.height);
    return jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data;
  };
}
// Ouvre la caméra en plein écran et appelle onCode(code) dès qu'une partie est trouvée
export async function scan(onCode) {
  const el = document.createElement('div');
  el.className = 'cam'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Scanner le QR code');
  el.innerHTML = '<video playsinline muted autoplay></video><div class="aim"></div><p role="status">Ouverture de la caméra...</p><button type="button">Annuler</button>';
  document.body.append(el);
  const v = el.querySelector('video'), msg = el.querySelector('p');
  let stream = null, on = true;
  const close = () => { on = false; stream?.getTracks().forEach((t) => t.stop()); el.remove(); };
  el.querySelector('button').onclick = close;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
    if (!on) return stream.getTracks().forEach((t) => t.stop());
    v.srcObject = stream; await v.play();
    const read = await reader(); msg.textContent = 'Vise le QR code de la partie';
    while (on) {
      const text = v.videoWidth ? await read(v).catch(() => null) : null;
      if (!on) return;
      if (text) {
        const code = codeFrom(text);
        if (code) { navigator.vibrate?.(60); close(); return onCode(code); }
        msg.textContent = "Ce QR code n'est pas celui d'une partie";
      }
      await new Promise((r) => setTimeout(r, 150));
    }
  } catch (e) {
    if (!on) return;
    stream?.getTracks().forEach((t) => t.stop()); el.classList.add('ko');
    msg.textContent = e.name === 'NotAllowedError' ? "La caméra est bloquée. Autorise-la pour ce site dans les réglages du navigateur, ou tape le code à 4 chiffres." : "Pas de caméra utilisable ici. Tape le code à 4 chiffres.";
    el.querySelector('button').textContent = 'Taper le code';
    el.querySelector('button').onclick = () => { close(); document.querySelector('#cd')?.focus(); };
  }
}
