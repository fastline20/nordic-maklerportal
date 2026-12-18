import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datevBuchungen, datevCsv, belegdatum, datevSumme, KONTEN_SKR03, DATEV_SPALTEN } from '../src/lib/datev.js';

const R = [
  { nr: 'NI-RE-2026-001', objektId: 'NI-1031', seite: 'Verkäufer', netto: 10000, datum: '2026-11-03', faellig: '2026-11-17', status: 'bezahlt', bezahlt: '2026-11-20' },
  { nr: 'NI-RE-2026-002', objektId: 'NI-1031', seite: 'Käufer', netto: 9450, datum: '2026-12-01', faellig: '2026-12-15', status: 'offen' },
  { nr: 'NI-RE-2025-009', objektId: 'NI-1022', seite: 'Käufer', netto: 5000, datum: '2025-06-01', faellig: '2025-06-15', status: 'bezahlt', bezahlt: '2025-06-10' }
];

test('belegdatum TTMM', () => { assert.equal(belegdatum('2026-03-07'), '0703'); });

test('Buchungen: Forderung an Erlös, Zahlung Bank an Forderung, Zeitraum', () => {
  const b = datevBuchungen(R, { von: '2026-01-01', bis: '2026-12-31' });
  assert.equal(b.length, 3);
  assert.deepEqual([b[0].konto, b[0].gegenkonto, b[0].sh, b[0].umsatz], [KONTEN_SKR03.forderung, KONTEN_SKR03.erloese, 'S', 11900]);
  assert.deepEqual([b[1].konto, b[1].gegenkonto], [KONTEN_SKR03.bank, KONTEN_SKR03.forderung]);
  assert.equal(datevSumme(b), 11900 * 2 + 11245.5);
  assert.equal(datevBuchungen(R, { von: '2026-01-01', bis: '2026-12-31', zahlungen: false }).length, 2);
});

test('eigene Konten aus den Einstellungen', () => {
  const b = datevBuchungen(R.slice(1), { konten: { erloese: '8401', forderung: '1400' } });
  assert.equal(b[0].gegenkonto, '8401');
  assert.equal(b[0].konto, '1400');
});

test('CSV: Spaltenkopf, Komma als Dezimalzeichen, Text höchstens 60 Zeichen', () => {
  const csv = datevCsv(datevBuchungen(R, { von: '2026-01-01', name: () => 'X'.repeat(80) }));
  const z = csv.split('\r\n');
  assert.equal(z[0], DATEV_SPALTEN.map((x) => `"${x}"`).join(';'));
  assert.ok(z[1].startsWith('"11900,00";"S";"EUR";"10000";"8400";"";"0311";"NI-RE-2026-001";'));
  const text = z[1].split(';').at(-1).replace(/"/g, '');
  assert.ok(text.length <= 60);
});
