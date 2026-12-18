import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sichtbarkeit, darf, navFuerAnsicht, sichtFuerRolle, zeigeTechnik } from '../src/lib/rollen.js';

const NAV = [['Arbeit'], ['uebersicht', 'Übersicht'], ['aufgaben', 'Aufgaben'], ['Büro'], ['rechnungen', 'Rechnungen'], ['datenschutz', 'Datenschutz'], ['Werkzeuge'], ['ki', 'KI'], ['einstellungen', 'Einstellungen'], ['neu-x', 'Neue Seite'], ['cockpit', 'Cockpit', '', null, true, 'objekte']];

test('unbekannte Seiten: sichtbar für Nele und Vollständig, nicht für die Mitarbeiterin', () => {
  assert.equal(sichtbarkeit('anfragen-neu', 'nele'), 'ja');
  assert.equal(sichtbarkeit('anfragen-neu', 'voll'), 'ja');
  assert.equal(sichtbarkeit('anfragen-neu', 'mitarbeiterin'), 'nein');
  assert.equal(sichtbarkeit('anfragen-neu', 'quatsch'), 'ja');
});

test('Mitarbeiterin: keine Rechnungen, Erfolg, Pipeline, Datenschutz, Einstellungen', () => {
  for (const id of ['rechnungen', 'erfolg', 'pipeline', 'datenschutz', 'einstellungen']) assert.equal(darf(id, 'mitarbeiterin'), false, id);
  assert.equal(darf('objekte', 'mitarbeiterin'), true);
  assert.equal(darf('rechnungen', 'nele'), true);
});

test('navFuerAnsicht: Nele klappt Seltenes unter Mehr, leere Abschnitte entfallen', () => {
  const n = navFuerAnsicht(NAV, 'nele');
  assert.deepEqual(n.mehr.map((x) => x[0]), ['datenschutz', 'ki']);
  assert.ok(n.haupt.some((x) => x[0] === 'neu-x'));
  assert.ok(!n.haupt.some((x) => x[0] === 'cockpit'));
  assert.ok(n.erlaubt.includes('cockpit'));
  const m = navFuerAnsicht(NAV, 'mitarbeiterin');
  assert.deepEqual(m.haupt.map((x) => x[0]), ['Arbeit', 'uebersicht', 'aufgaben']);
  assert.ok(!m.erlaubt.includes('neu-x'));
  const v = navFuerAnsicht(NAV, 'voll');
  assert.equal(v.mehr.length, 0);
  assert.equal(v.haupt.length, NAV.length - 1);
});

test('sichtFuerRolle: nur zugewiesene Objekte und was dazugehört', () => {
  const s = { settings: { mitarbeiterin: { objekte: ['A'] } }, objects: [{ id: 'A' }, { id: 'B' }], tasks: [{ id: 1, objektId: 'A' }, { id: 2, objektId: 'B' }, { id: 3, objektId: null }], contacts: [{ id: 'c1' }], rechnungen: [{ objektId: 'A' }] };
  const x = sichtFuerRolle(s, 'mitarbeiterin');
  assert.deepEqual(x.objects.map((o) => o.id), ['A']);
  assert.deepEqual(x.tasks.map((t) => t.id), [1, 3]);
  assert.equal(x.contacts.length, 1);
  assert.equal(x.rechnungen.length, 0);
  assert.equal(sichtFuerRolle(s, 'nele'), s);
  assert.equal(zeigeTechnik('nele'), false);
  assert.equal(zeigeTechnik('voll'), true);
});
