import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dringlichkeit, sortiereAufgaben, istDringend } from '../src/lib/aufgaben.js';

const h = '2026-12-17';
const a = (x) => ({ titel: 'X', faellig: h, erledigt: false, ...x });

test('dringlichkeit: überfällig, markiert, aus dem Fristenwächter, sonst nichts', () => {
  assert.equal(dringlichkeit(a({ faellig: '2026-12-16' }), h), 'überfällig');
  assert.equal(dringlichkeit(a({ dringend: true }), h), 'dringend');
  assert.equal(dringlichkeit(a({ titel: 'Frist dringend: Finanzierungsnachweis' }), h), 'dringend');
  assert.equal(dringlichkeit(a({ titel: 'Frist überfällig: Löschung' }), h), 'dringend');
  assert.equal(dringlichkeit(a({}), h), null);
  assert.equal(dringlichkeit(a({ dringend: true, erledigt: true }), h), null);
  assert.equal(dringlichkeit(a({ faellig: '2026-12-01', erledigt: true }), h), null);
});

test('sortiereAufgaben: dringende zuerst, dann nach Fälligkeit', () => {
  const l = [a({ titel: 'B', faellig: '2026-12-18' }), a({ titel: 'A' }), a({ titel: 'D', faellig: '2026-12-19', dringend: true }), a({ titel: 'C', faellig: '2026-12-15' })];
  assert.deepEqual(sortiereAufgaben(l, h).map((t) => t.titel), ['C', 'D', 'A', 'B']);
  assert.equal(l.filter((t) => istDringend(t, h)).length, 2);
});
