import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed, heute, addTage } from '../src/seed.js';
import { ergaenze } from '../src/seedExtras.js';
import { km, scoreInteressent, unterlagenAmpel, benoetigteUnterlagen, preisSzenarien, fristenStatus, fahrtenbuch, akquiseRadar, anlaesse, erkenneDokument, eigentuemerbericht, morgenbriefing, tageZwischen } from '../src/lib/extras.js';
import { vorschlaege, AUTOMATIONEN } from '../src/lib/automationen.js';

const stand = () => ergaenze(seed());

test('Luftlinie Kiel–Rendsburg stimmt ungefähr', () => {
  const d = km({ lat: 54.3233, lng: 10.1228 }, { lat: 54.3, lng: 9.66 });
  assert.ok(d > 28 && d < 32, String(d));
});

test('Score: Finanzierungsnachweis zählt, Ergebnis liegt zwischen 0 und 100 und ist begründet', () => {
  const s = stand();
  for (const c of s.contacts.filter((x) => ['Interessent', 'Suchkunde'].includes(x.typ))) {
    const r = scoreInteressent(s, c.id);
    assert.ok(r.punkte >= 0 && r.punkte <= 100);
    assert.equal(r.punkte, Math.max(0, Math.min(100, r.teile.reduce((a, t) => a + t[1], 0))));
  }
  const c = s.contacts.find((x) => ['Interessent', 'Suchkunde'].includes(x.typ) && !scoreInteressent(s, x.id).teile[0][2]);
  const vor = scoreInteressent(s, c.id).punkte;
  c.tags.push('Finanzierung bestätigt');
  assert.equal(scoreInteressent(s, c.id).punkte, Math.min(100, vor + 35));
});

test('Score steigt mit Erscheinen und hohem Interesse nach der Besichtigung', () => {
  const s = stand();
  const c = s.contacts.find((x) => x.typ === 'Interessent');
  const vor = scoreInteressent(s, c.id).punkte;
  s.besichtigungsProtokolle.push({ eventId: 'x', objektId: 'NI-1042', datum: heute(), personen: [{ contactId: c.id, da: true, interesse: 5 }] });
  assert.ok(scoreInteressent(s, c.id).punkte > vor);
});

test('Unterlagen: Wohnung braucht WEG-Unterlagen, Grundstück keinen Energieausweis', () => {
  const namen = (o) => benoetigteUnterlagen(o).map((x) => x[0]);
  assert.ok(namen({ art: 'Etagenwohnung' }).includes('Teilungserklärung'));
  assert.ok(!namen({ art: 'Grundstück' }).includes('Energieausweis'));
});

test('Unterlagen-Ampel: nach 14 Tagen angefordert wird rot', () => {
  const h = '2026-12-17';
  const o = { art: 'Einfamilienhaus', unterlagen: { Grundbuchauszug: { status: 'angefordert', angefordert: '2026-11-30' }, Flurkarte: { status: 'angefordert', angefordert: '2026-12-10' } } };
  const a = unterlagenAmpel(o, h);
  assert.equal(a.zeilen.find((z) => z.name === 'Grundbuchauszug').farbe, 'rot');
  assert.equal(a.zeilen.find((z) => z.name === 'Flurkarte').farbe, 'gelb');
  assert.equal(a.farbe, 'rot');
});

test('Preisszenarien: gerundet auf 1.000 € und aufsteigend', () => {
  const sz = preisSzenarien(306000, 0.0357);
  assert.deepEqual(sz.map((z) => z.preis), [297000, 315000, 337000]);
  assert.equal(sz[1].provision, Math.round(315000 * 0.0357));
});

test('Fristen: Stufen nach Tagen', () => {
  const h = '2026-12-17';
  const f = fristenStatus({ fristen: [{ id: 'a', titel: 'A', datum: '2026-12-15' }, { id: 'b', titel: 'B', datum: '2026-12-19' }, { id: 'c', titel: 'C', datum: '2027-01-30' }, { id: 'd', titel: 'D', datum: '2026-12-01', erledigt: true }] }, h);
  assert.deepEqual(f.map((x) => x.stufe), ['erledigt', 'überfällig', 'dringend', 'ok']);
});

test('Fahrtenbuch: Rundtour ab Büro, Videotermine zählen nicht', () => {
  const s = stand();
  const h = '2026-12-17';
  s.events = [
    { id: 'a', tag: h, start: '10:00', dauer: 60, objektId: 'NI-1031', ort: 'vor Ort', status: 'bestätigt', titel: 'A' },
    { id: 'b', tag: h, start: '14:00', dauer: 30, objektId: 'NI-1042', ort: 'Video', status: 'bestätigt', titel: 'B' }
  ];
  const fb = fahrtenbuch(s, h, h);
  assert.equal(fb.fahrten.length, 1);
  const o = s.objects.find((x) => x.id === 'NI-1031');
  const erwartet = Math.round(km(s.settings.buero, o) * 1.3 * 10) / 10 * 2;
  assert.ok(Math.abs(fb.km - erwartet) < 0.2, `${fb.km} vs ${erwartet}`);
});

test('Akquise-Radar findet Kontakte mit Gründen und lässt aktive Eigentümer aus', () => {
  const s = stand();
  const r = akquiseRadar(s, heute());
  assert.ok(r.length >= 2);
  for (const x of r) { assert.ok(x.gruende.length > 0); assert.ok(x.punkte >= 30); }
});

test('Anlässe: Kauf-Jubiläum von NI-1022 in den nächsten Tagen', () => {
  const s = stand();
  const a = anlaesse(s, heute(), 14);
  assert.ok(a.some((x) => x.art === 'Kauf-Jubiläum' && x.o.id === 'NI-1022'));
});

test('Dokumente werden aus dem Dateinamen erkannt', () => {
  assert.deepEqual(erkenneDokument('Grundbuch_NI-1031.pdf', ['NI-1031', 'NI-1042']), { typ: 'Grundbuchauszug', sensibel: false, erkannt: true, objektId: 'NI-1031' });
  assert.equal(erkenneDokument('Personalausweis Ohm.jpg').sensibel, true);
  assert.equal(erkenneDokument('irgendwas.docx').erkannt, false);
});

test('Eigentümerbericht und Morgenbriefing haben Inhalt', () => {
  const s = stand();
  const t = eigentuemerbericht(s, s.objects.find((o) => o.id === 'NI-1042'), heute());
  assert.match(t, /Aufrufe/);
  assert.ok(!/\n\n\n/.test(t));
  assert.equal(morgenbriefing(s, heute()).length, 5);
});

test('Automationen: zehn Regeln, keine Doppelten, Aufgaben ohne Empfänger', () => {
  const s = stand();
  const h = heute();
  assert.equal(AUTOMATIONEN.length, 10);
  for (const a of AUTOMATIONEN) {
    const v = vorschlaege(s, a.key, h, { erzwingen: true });
    for (const e of v) {
      assert.ok(e.ref && e.betreff && e.text, a.key);
      if (e.typ === 'aufgabe') assert.equal(e.an, undefined); else assert.ok(s.contacts.some((c) => c.id === e.an), `${a.key}: Empfänger ${e.an}`);
    }
    s.entwuerfe.push(...v.map((e) => ({ ...e, status: 'offen' })));
    assert.equal(vorschlaege(s, a.key, h, { erzwingen: true }).length, 0, a.key + ' doppelt');
  }
});

test('Fristenwächter meldet die überfällige Löschungsbewilligung', () => {
  const s = stand();
  const v = vorschlaege(s, 'fristen', heute());
  assert.ok(v.some((e) => /Löschungsbewilligung/.test(e.betreff)));
});

test('Erinnerung geht an die Teilnehmer des Termins von morgen', () => {
  const s = stand();
  const v = vorschlaege(s, 'erinnerung', heute());
  const e11 = s.events.find((e) => e.id === 'e11');
  assert.ok(e11.tag === addTage(heute(), 1));
  assert.equal(v.filter((x) => x.aktion.eventId === 'e11').length, (e11.teilnehmer || []).length);
});

test('Migration ergänzt alte Stände genau einmal', () => {
  const s = ergaenze(seed());
  const n = s.contacts.length;
  ergaenze(s);
  assert.equal(s.contacts.length, n);
  assert.equal(tageZwischen('2026-12-01', '2026-12-17'), 16);
});
