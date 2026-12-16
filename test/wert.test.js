import test from 'node:test';
import assert from 'node:assert/strict';
import { restnutzungsdauer, barwertfaktor, bewerten, sensitivitaet, residualwert, kostenkennwert, RESIDUAL_1045 } from '../src/lib/wert.js';
import { MARKT, OBJEKT_1047, VERGLEICHE } from '../src/lib/markt.js';

test('RND unter Schwelle = GND - Alter', () => { assert.equal(restnutzungsdauer(28, 80, 4).wert, 52); });
test('RND modifiziert bei altem, modernisiertem Haus', () => {
  const r = restnutzungsdauer(61, 80, 6).wert; // 0.615*3721/80 - 1.3385*61 + 1.0567*80
  assert.ok(Math.abs(r - (0.615 * 3721 / 80 - 1.3385 * 61 + 1.0567 * 80)) < 0.01, String(r));
  assert.ok(r > 19);
});
test('Barwertfaktor 2 %, 52 Jahre', () => { assert.ok(Math.abs(barwertfaktor(0.02, 52) - 32.14) < 0.05, String(barwertfaktor(0.02, 52))); });
test('Kostenkennwert Stufe 3 = NHK-Wert', () => {
  const s = { aussenwaende: 3, dach: 3, fenster: 3, innenwaende: 3, decken: 3, fussboden: 3, sanitaer: 3, heizung: 3, technik: 3 };
  assert.ok(Math.abs(kostenkennwert('2.01', s).wert - 785) < 0.01);
});
test('Bewertung NI-1047 plausibel', () => {
  const r = bewerten(OBJEKT_1047, VERGLEICHE, MARKT);
  console.log('Vergleich', Math.round(r.vglWert), 'Sach', Math.round(r.sach.wert), 'Ertrag', Math.round(r.ertrag.wert), 'VW', r.verkehrswert, r.von, r.bis, 'SWF', r.sach.swf.toFixed(3), 'vorSW', Math.round(r.sach.vor));
  console.log(r.hinweise.map((h) => h.text).join('\n'));
  assert.ok(r.verkehrswert > 240000 && r.verkehrswert < 420000);
});
test('Sensitivität und Residualwert', () => {
  const s = sensitivitaet(OBJEKT_1047, VERGLEICHE, MARKT); console.log(s.map((x) => x.label + ' ' + x.minus + '/' + x.plus).join(' | '));
  const r = residualwert(RESIDUAL_1045);
  console.log('Residual', Math.round(r.wert), Math.round(r.ppm));
  assert.ok(r.ppm > 180 && r.ppm < 320, String(r.ppm));
});
