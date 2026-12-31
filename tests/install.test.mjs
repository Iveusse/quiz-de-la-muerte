import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// menu.js a besoin du navigateur : on ne teste que la reconnaissance de l'appareil
const src = readFileSync(new URL('../js/install.js', import.meta.url), 'utf8'), f = src.slice(src.indexOf('export function device'), src.indexOf('const share')).replace('export ', '');
const device = new Function('navigator', f + '; return device;')({});
test('installation : bon mode d\'emploi pour chaque téléphone', () => {
  const ip = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ', an = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) ';
  assert.equal(device(ip + 'Version/26.0 Mobile/15E148 Safari/604.1', 5), 'ios'); assert.equal(device(ip + 'CriOS/140 Mobile/15E148 Safari/604.1', 5), 'ios-autre'); assert.equal(device(ip + 'Mobile/15E148 Instagram 400.0', 5), 'ios-appli');
  assert.equal(device(an + 'Chrome/140 Mobile Safari/537.36', 5), 'android'); assert.equal(device(an + 'SamsungBrowser/28.0 Chrome/130 Mobile Safari/537.36', 5), 'samsung'); assert.equal(device('Mozilla/5.0 (Linux; Android 15; Pixel 9 Build/X; wv) AppleWebKit Chrome/140 Mobile Instagram 400', 5), 'android-appli');
  assert.equal(device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605', 0), null); assert.equal(device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605', 5), 'ios'); assert.equal(device('Mozilla/5.0 (SMART-TV; Linux; Tizen 5.5) Chrome/69', 0), null);
});
