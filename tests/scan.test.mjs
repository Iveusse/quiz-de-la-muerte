import test from 'node:test';
import assert from 'node:assert/strict';
import { codeFrom } from '../js/scan.js';
const home = 'https://iveusse.github.io/quiz-de-la-muerte/?p=';
test('QR code : seulement une partie de ce site', () => {
  assert.equal(codeFrom(home + '1234', home), '1234');
  assert.equal(codeFrom('https://exemple.fr/?p=1234', home), null);
  assert.equal(codeFrom(home + '12345', home), null);
  assert.equal(codeFrom('bonjour', home), null);
});
