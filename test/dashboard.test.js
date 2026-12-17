import { test } from 'node:test';
import assert from 'node:assert/strict';
import { provisionSatz, provisionsPrognose, freieFenster, wartetAufAntwort, offeneTreffer, objektHinweise, wetterBewertung, aussenTermine } from '../src/lib/dashboard.js';
import { seed, heute } from '../src/seed.js';

test('Provisionssatz wird aus dem Text gelesen', () => {
  assert.equal(provisionSatz('3,57 % inkl. USt'), 0.0357);
  assert.equal(provisionSatz(''), 0);
});

test('Prognose gewichtet nach Phase und lässt Objekte ohne Wert weg', () => {
  const s = seed();
  const p = provisionsPrognose(s);
  const notar = p.zeilen.find((z) => z.o.id === 'NI-1031');
  assert.equal(notar.brutto, Math.round(315000 * 0.0357));
  assert.equal(notar.gewichtet, Math.round(notar.brutto * 0.95));
  assert.ok(p.ohneWert.some((o) => o.id === 'NI-1047'), 'ohne Preis und Bewertung');
  assert.ok(p.gewichtet < p.brutto);
});

test('Freie Fenster halten Puffer um Termine und lassen das Wochenende aus', () => {
  const ev = [{ tag: '2026-12-21', start: '10:00', dauer: 60, status: 'bestätigt' }];
  const f = freieFenster(ev, '2026-12-19', { tage: 1 }); // Samstag -> erst Montag
  assert.deepEqual(f, [{ tag: '2026-12-21', von: '11:30', bis: '18:00' }]);
  // 09:00 bis 09:30 ist kürzer als eine Stunde und fällt weg
});

test('Wartet auf Antwort: nur wenn die letzte echte Nachricht vom Kunden kommt', () => {
  const s = seed();
  const ids = wartetAufAntwort(s).map((x) => x.th.id);
  assert.ok(ids.includes('th1'));
  assert.ok(ids.includes('th3'));
  assert.ok(!ids.includes('th2') || s.threads.find((t) => t.id === 'th2').nachrichten.filter((n) => n.dir !== 'sys').at(-1).dir === 'in');
});

test('Offene Treffer verschwinden, sobald angeboten', () => {
  const s = seed();
  const vorher = offeneTreffer(s);
  assert.ok(vorher.length > 0);
  const erster = vorher[0];
  s.angebote = [erster.p.contactId + ':' + erster.o.id];
  assert.equal(offeneTreffer(s).length, vorher.length - 1);
});

test('Hinweise finden fehlenden Energieausweis und lange Vermarktung', () => {
  const s = seed();
  const h = objektHinweise(s, heute());
  assert.ok(h.some((x) => x.o.id === 'NI-1031' && /Energieausweis/.test(x.text)));
  assert.equal(h[0].stufe, 'rot');
});

test('Wetter: Regen und Böen machen den Termin schlecht', () => {
  const e = { tag: '2026-12-18', start: '09:00', dauer: 120, titel: 'Shooting NI-1045', vorbereitung: 'Drohne' };
  const st = [8, 9, 10, 11].map((h) => ({ timestamp: `2026-12-18T${String(h).padStart(2, '0')}:00:00+01:00`, temperature: 4, precipitation: 0, precipitation_probability: 10, wind_gust_speed: h === 10 ? 45 : 20, icon: 'cloudy' }));
  const w = wetterBewertung(st, e);
  assert.equal(w.stufe, 'schlecht');
  assert.equal(w.boeen, 45);
  const ruhig = wetterBewertung(st.map((x) => ({ ...x, wind_gust_speed: 15 })), e);
  assert.equal(ruhig.stufe, 'gut');
});

test('Außentermine haben Koordinaten', () => {
  const s = seed();
  const a = aussenTermine(s, heute(), 14);
  assert.ok(a.every((x) => x.o.lat && x.o.lng));
});
