import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WISSEN_START, startlisteStand, besprechungsMonat, neuerWunsch, wuenscheNachMonat, agendaText, ergaenzeBuero } from '../src/lib/buero.js';

test('Startliste: 20 Einträge in fünf Kategorien, erledigt nur mit vorhandenem Eintrag', () => {
  assert.equal(WISSEN_START.length, 20);
  assert.deepEqual([...new Set(WISSEN_START.map((x) => x.kat))], ['Handwerk', 'Behörden', 'Partner', 'Notare', 'Vorlagen']);
  const st = startlisteStand({ wissen: [{ id: 'w1' }], wissenStart: { ws1: 'w1', ws2: 'weg' } });
  assert.equal(st.fertig, 1);
  assert.equal(st.liste[1].wissenId, null);
});

test('Wünsche: Besprechung im Folgemonat, sortiert nach Priorität', () => {
  assert.equal(besprechungsMonat('2026-12-18'), '2027-01');
  assert.equal(besprechungsMonat('2027-01-05'), '2027-02');
  let w = neuerWunsch([], { titel: 'A', prio: 'niedrig' }, '2026-12-18', 'w1');
  w = neuerWunsch(w, { titel: 'B', prio: 'hoch' }, '2026-12-19', 'w2');
  w = neuerWunsch(w, { titel: 'C' }, '2027-01-02', 'w3');
  w = neuerWunsch(w, { titel: '  ' }, '2027-01-02', 'w4');
  const g = wuenscheNachMonat(w);
  assert.deepEqual(g.map((x) => x.monat), ['2027-01', '2027-02']);
  assert.deepEqual(g[0].liste.map((x) => x.titel), ['B', 'A']);
  assert.match(agendaText(g[0]), /1\. \[Hoch\] B/);
});

test('ergaenzeBuero: ergänzt fehlende Felder, Büro Nortorf, idempotent', () => {
  const s = { settings: { buero: { name: 'Büro Kiel' } }, ki: {} };
  ergaenzeBuero(s);
  assert.equal(s.settings.buero.name, 'Büro Nortorf');
  assert.equal(s.settings.ansicht, 'nele');
  assert.deepEqual(s.ki.wuensche, []);
  s.settings.ansicht = 'voll';
  ergaenzeBuero(s);
  assert.equal(s.settings.ansicht, 'voll');
});
