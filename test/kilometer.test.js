import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kilometerbuch, startFuerTag, jahresSumme, kilometerCsv, schaetzKm, BUERO_NORTORF } from '../src/lib/kilometer.js';

const s = {
  settings: { kmStartorte: [BUERO_NORTORF, { id: 'kiel', name: 'Kiel', lat: 54.3233, lng: 10.1228 }], kmTage: { '2026-12-02': { start: 'kiel', ok: true } } },
  objects: [{ id: 'A', ort: 'Rendsburg', lat: 54.304, lng: 9.655 }, { id: 'B', ort: 'Eckernförde', lat: 54.4693, lng: 9.838 }, { id: 'C', ort: 'Video' }],
  events: [
    { tag: '2026-12-01', start: '14:00', titel: 'Besichtigung', objektId: 'B', ort: 'Eckernförde' },
    { tag: '2026-12-01', start: '09:00', titel: 'Notar', objektId: 'A', ort: 'Rendsburg' },
    { tag: '2026-12-01', start: '11:00', titel: 'Abstimmung', objektId: 'A', ort: 'Video' },
    { tag: '2026-12-02', start: '10:00', titel: 'Akquise', objektId: 'A', ort: 'Rendsburg' },
    { tag: '2026-12-03', start: '10:00', titel: 'Abgesagt', objektId: 'A', ort: 'Rendsburg', status: 'abgesagt' },
    { tag: '2026-11-03', start: '10:00', titel: 'Akquise', objektId: 'B', ort: 'Eckernförde' }
  ]
};

test('Strecke in Terminreihenfolge mit Rückfahrt zum Startort', () => {
  const kb = kilometerbuch(s, '2026-12-01', '2026-12-31');
  assert.equal(kb.fahrten.length, 2);
  const f = kb.fahrten[0];
  assert.deepEqual(f.etappen.map((e) => e.nach), ['Rendsburg', 'Eckernförde', 'Büro Nortorf']);
  assert.equal(f.etappen[0].von, 'Büro Nortorf');
  assert.equal(f.km, Math.round(f.etappen.reduce((a, e) => a + e.km, 0) * 10) / 10);
  assert.equal(f.bestaetigt, false);
  assert.equal(kb.offen, 1);
});

test('Startort je Tag abweichend und bestätigt', () => {
  const t = startFuerTag(s, '2026-12-02');
  assert.equal(t.ort.name, 'Kiel');
  assert.equal(t.abweichend, true);
  assert.equal(t.bestaetigt, true);
  assert.equal(startFuerTag(s, '2026-12-05').ort.id, 'buero');
  assert.equal(startFuerTag({}, '2026-12-05').ort.name, 'Büro Nortorf');
});

test('Schätzung Luftlinie × 1,3', () => {
  const km = schaetzKm(BUERO_NORTORF, { lat: 54.304, lng: 9.655 });
  assert.ok(km > 20 && km < 30, String(km));
});

test('Jahressumme und CSV', () => {
  const j = jahresSumme(s, 2026);
  assert.equal(j.fahrten, 3);
  assert.equal(Object.keys(j.monate).length, 2);
  const csv = kilometerCsv(kilometerbuch(s, '2026-12-01', '2026-12-31').fahrten, 0.3);
  assert.match(csv.split('\r\n')[1], /Büro Nortorf → Rendsburg → Eckernförde → Büro Nortorf/);
  assert.match(csv, /Schätzung: Luftlinie × 1,3/);
});
