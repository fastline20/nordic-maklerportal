import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATIONEN, stationenFuer, fortschritt, setzeFeedback, feedbackVon, setzeAngesehen, exportText, mailtoLink, anzahlRueckmeldungen, normalisiere } from '../src/lib/feedback.js';

test('zehn Stationen mit Text', () => {
  assert.equal(STATIONEN.length, 10);
  for (const st of STATIONEN) assert.ok(st.text.length > 20 && st.seite && st.titel);
});

test('stationenFuer: fehlende Seiten und ausgeblendete Seiten werden markiert, unbekannte NAV-Seiten stören nicht', () => {
  const nav = ['uebersicht', 'aufgaben', 'objekte', 'pipeline', 'anfragen', 'wiedervorlage'];
  const st = stationenFuer(nav, ['uebersicht', 'aufgaben', 'objekte', 'anfragen']);
  assert.equal(st.find((x) => x.id === 'uebersicht').erreichbar, true);
  assert.equal(st.find((x) => x.id === 'pipeline').vorhanden, true);
  assert.equal(st.find((x) => x.id === 'pipeline').erreichbar, false);
  assert.equal(st.find((x) => x.id === 'expose').vorhanden, false);
  const f = fortschritt(st, setzeAngesehen({}, 'uebersicht', true).angesehen);
  assert.deepEqual([f.fertig, f.gesamt], [1, 3]);
});

test('setzeFeedback: je Seite und Person, leer entfernt', () => {
  let fb = setzeFeedback(undefined, 'uebersicht', 'Nele', { bewertung: 'gefaellt', text: ' super ' }, 't1');
  fb = setzeFeedback(fb, 'uebersicht', 'Markus', { bewertung: 'unklar', text: '' }, 't2');
  fb = setzeFeedback(fb, 'neue-seite-xy', 'Nele', { bewertung: 'brauche-nicht' }, 't3');
  assert.equal(feedbackVon(fb, 'uebersicht', 'Nele').text, 'super');
  assert.equal(anzahlRueckmeldungen(fb), 3);
  fb = setzeFeedback(fb, 'neue-seite-xy', 'Nele', { bewertung: '', text: '  ' });
  assert.equal(fb.eintraege['neue-seite-xy'], undefined);
  assert.equal(anzahlRueckmeldungen(fb), 2);
  assert.deepEqual(normalisiere(null).eintraege, {});
});

test('exportText: Labels aus NAV, unbekannte Seiten mit ID, Rundgang-Haken', () => {
  let fb = setzeFeedback({}, 'erfolg', 'Nele', { bewertung: 'gefaellt', text: 'Zahlen gut' });
  fb = setzeFeedback(fb, 'uebersicht', 'Markus', { bewertung: 'unklar', text: 'Was heißt Pipeline?' });
  fb = setzeAngesehen(fb, 'aufgaben', true);
  const t = exportText(fb, { labels: { uebersicht: 'Übersicht', aufgaben: 'Aufgaben' }, stationen: stationenFuer(['uebersicht', 'aufgaben']), datum: '2026-12-24' });
  assert.match(t, /Stand 24\.12\.2026/);
  assert.match(t, /1 von 2 Stationen/);
  assert.match(t, /\[x\] Aufgaben/);
  assert.ok(t.indexOf('## Übersicht') < t.indexOf('## erfolg'));
  assert.match(t, /- Markus: Unklar · Was heißt Pipeline\?/);
  assert.match(t, /1× gefällt, 0× brauche ich nicht, 1× unklar/);
});

test('mailtoLink: Platzhalter-Adresse, lange Texte gekürzt', () => {
  const kurz = mailtoLink('Hallo');
  assert.match(kurz, /^mailto:rueckmeldung@\[platzhalter\]\.example\?subject=/);
  assert.ok(kurz.includes(encodeURIComponent('Hallo')));
  const lang = mailtoLink('ä'.repeat(5000), { max: 1000 });
  assert.ok(lang.length < 1300);
  assert.ok(decodeURIComponent(lang).includes('Gekürzt'));
});
