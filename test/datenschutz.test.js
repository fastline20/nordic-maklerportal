import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fristen, fristTage, fristText, auftragsverarbeiter, avvUebersicht, loeschFaellig, eigeneDaten, AUFTRAGSVERARBEITER } from '../src/lib/datenschutz.js';

const basis = () => ({
  dsgvo: { avv: { propstack: 'ja' }, fristen: { interessent: 365 } },
  objects: [], parties: [], suchprofile: [], threads: [{ nachrichten: [{ dir: 'call', text: 'x', zeilen: [['a', 'b']] }, { dir: 'out', text: 'y' }] }],
  contacts: [{ id: 'c1', typ: 'Interessent', letzterKontakt: '2025-10-01', anrede: 'Frau' }, { id: 'c2', typ: 'Interessent', letzterKontakt: '2026-10-01' }],
  rechnungen: [{ nr: '1', datum: '2017-05-01' }, { nr: '2', datum: '2024-05-01' }]
});

test('Auftragsverarbeiter mit AVV-Status, RingCentral geplant', () => {
  const l = auftragsverarbeiter(basis());
  assert.ok(['PropStack', 'Neon', 'Anthropic', 'RingCentral', 'Google', 'Vercel'].every((n) => l.some((a) => a.name.includes(n))));
  assert.equal(l.find((a) => a.id === 'propstack').avv, 'ja');
  assert.equal(l.find((a) => a.id === 'ringcentral').geplant, true);
  assert.deepEqual(avvUebersicht(l), { ja: 1, nein: 0, offen: AUFTRAGSVERARBEITER.length - 1 });
});

test('Fristen: Vorschlag und eigene Werte', () => {
  const f = fristen(basis());
  assert.equal(f.find((x) => x.id === 'interessent').tage, 365);
  assert.equal(f.find((x) => x.id === 'interessent').angepasst, true);
  assert.equal(fristTage({}, 'interessent'), 730);
  assert.equal(fristText(730), '2 Jahre');
  assert.equal(fristText(90), '3 Monate');
  assert.equal(fristText(0), 'mit dem Kontakt');
});

test('Fristenwächter nutzt die eingestellte Frist', () => {
  const s = basis();
  const f = loeschFaellig(s, '2026-12-18');
  assert.deepEqual(f.interessenten.map((x) => x.c.id), ['c1']);
  assert.deepEqual(f.rechnungen.map((r) => r.nr), ['1']);
  s.dsgvo.fristen.interessent = 730;
  assert.equal(loeschFaellig(s, '2026-12-18').interessenten.length, 0);
});

test('eigene Daten ehrlich gezählt', () => {
  const d = eigeneDaten(basis());
  assert.equal(d.find((x) => x.art.startsWith('Anruf')).anzahl, 1);
  assert.equal(d.find((x) => x.art.startsWith('Ansprache')).anzahl, 1);
});
