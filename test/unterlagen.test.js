import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../src/seed.js';
import { ergaenze } from '../src/seedExtras.js';
import { auftraggeber, unterlagenDaten, dokument, dokumentAlsText, istLeer, zumSpeichern, unterlagenMailText, mitAnsprache, besichtigungUebernahme, unterlagenFuerInteressenten, MUSTER_HINWEIS, firma } from '../src/lib/unterlagen.js';

const s0 = () => ergaenze(seed());
const H = '2026-12-18';
const obj = (s, id) => s.objects.find((o) => o.id === id);

test('istLeer: leer und Platzhalter in Klammern zählen als fehlend', () => {
  assert.equal(istLeer(''), true);
  assert.equal(istLeer('  '), true);
  assert.equal(istLeer(null), true);
  assert.equal(istLeer('[Straße Hausnr.], 24340 Eckernförde'), true);
  assert.equal(istLeer('[Provision]'), true);
  assert.equal(istLeer('Hauptstraße 3, 24340 Eckernförde'), false);
});

test('auftraggeber: Einzelperson, Ehepaar, Erbengemeinschaft, Vertretung', () => {
  const s = s0();
  const a47 = auftraggeber(s, obj(s, 'NI-1047'));
  assert.equal(a47.art, 'Einzelperson');
  assert.deepEqual(a47.personen.map((p) => p.contactId), ['c3']);
  const a42 = auftraggeber(s, obj(s, 'NI-1042'));
  assert.equal(a42.art, 'Ehepaar');
  assert.equal(a42.personen.length, 2);
  assert.ok(a42.mehrere);
  assert.ok(a42.hinweise.some((h) => /Beide Eheleute/.test(h)));
  const a45 = auftraggeber(s, obj(s, 'NI-1045'));
  assert.equal(a45.art, 'Erbengemeinschaft');
  assert.equal(a45.personen.length, 3);
  assert.ok(a45.hinweise.some((h) => /Alle 3 Miterben/.test(h)));
  assert.equal(a45.personen.find((p) => p.sprecher).contactId, 'c10');
  const a49 = auftraggeber(s, obj(s, 'NI-1049'));
  assert.equal(a49.art, 'Vertretung');
  assert.equal(a49.vertretung.fuer, 'Ines Kühl');
  const leer = auftraggeber(s, { beteiligte: [] });
  assert.equal(leer.art, 'keiner');
});

test('unterlagenDaten Maklerauftrag: Objekt und Provision übernommen, Anschriften fehlen', () => {
  const s = s0();
  const d = unterlagenDaten(s, obj(s, 'NI-1042'), 'maklerauftrag', {}, { heute: H });
  assert.equal(d.werte.provision, '3,57 % inkl. USt');
  assert.equal(d.werte.preis, '549.000 €');
  assert.equal(d.werte['person.c8.name'], 'Henrik Lund');
  assert.equal(d.werte.datum, '18.12.2026');
  const fehlt = d.fehlend.map((f) => f.key);
  assert.ok(fehlt.includes('objekt.adresse'), 'Adresse mit Platzhalter fehlt');
  assert.ok(fehlt.includes('person.c8.anschrift'));
  assert.ok(fehlt.includes('person.c9.anschrift'));
  assert.equal(d.bereit, false);
  // Firmendaten sind Platzhalter: gelb, aber nicht blockierend
  assert.deepEqual(d.warnungen.map((f) => f.key), ['firma.anschrift', 'firma.telefon']);
  assert.ok(!fehlt.includes('firma.anschrift'));
});

test('unterlagenDaten: keine erfundene Provision, Eingaben füllen Lücken', () => {
  const s = s0();
  const o = { ...obj(s, 'NI-1047'), provision: '', adresse: 'Am Wall 4, 24768 Rendsburg' };
  let d = unterlagenDaten(s, o, 'maklerauftrag', {}, { heute: H });
  assert.ok(d.fehlend.some((f) => f.key === 'provision'));
  assert.ok(d.fehlend.some((f) => f.key === 'preis'), 'Preis 0 fehlt');
  assert.match(dokumentAlsText(dokument(d)), /\[Provision\]/);
  d = unterlagenDaten(s, o, 'maklerauftrag', { provision: '3,57 % inkl. USt', preis: '320.000 €', 'person.c3.anschrift': 'Am Wall 4, 24768 Rendsburg' }, { heute: H });
  assert.equal(d.bereit, true, JSON.stringify(d.fehlend.map((f) => f.key)));
  assert.equal(d.felder.find((f) => f.key === 'provision').quelle, 'Eingabe');
  assert.equal(d.felder.find((f) => f.key === 'objekt.adresse').quelle, 'Objekt');
});

test('Vollmacht: Geburtsdatum und Grundbuch sind Pflicht, Geburtstag mit Jahr wird übernommen', () => {
  const s = s0();
  const d = unterlagenDaten(s, obj(s, 'NI-1042'), 'vollmacht', {}, { heute: H });
  const fehlt = d.fehlend.map((f) => f.key);
  assert.ok(fehlt.includes('grundbuch'));
  assert.ok(fehlt.includes('flurstueck'));
  assert.ok(!fehlt.includes('person.c8.geburtsdatum'), 'Henrik hat Geburtstag mit Jahr');
  assert.ok(fehlt.includes('person.c9.geburtsdatum'));
  assert.ok(!d.stellen.includes('hausverwaltung'), 'Haus: keine Hausverwaltung');
  const d38 = unterlagenDaten(s, obj(s, 'NI-1038'), 'vollmacht', {}, { heute: H });
  assert.ok(d38.stellen.includes('hausverwaltung'), 'ETW: Hausverwaltung dabei');
  const doc = dokument(d38, { variante: 'papier' });
  assert.ok(doc.bloecke.some((b) => b.liste?.some((x) => /Hausverwaltung/.test(x))));
  assert.match(doc.fuss, /Mustertext, vor Einsatz rechtlich prüfen/);
  assert.match(doc.bloecke[0].text, /^Ich bevollmächtige/);
});

test('Dokument: mehrere Eigentümer schreiben im Plural und unterschreiben alle', () => {
  const s = s0();
  const d = unterlagenDaten(s, obj(s, 'NI-1045'), 'maklerauftrag', {}, { heute: H });
  const doc = dokument(d);
  assert.equal(doc.unterschriften.length, 4, '3 Erben + Maklerin');
  assert.match(doc.bloecke[0].text, /Die Auftraggeber beauftragen/);
  assert.ok(doc.bloecke.some((b) => /Miterben/.test(b.text || '')));
  const txt = dokumentAlsText(doc);
  assert.ok(txt.endsWith(MUSTER_HINWEIS));
});

test('Vertretung: vertretene Person ist Pflichtfeld und steht im Dokument', () => {
  const s = s0();
  const d = unterlagenDaten(s, obj(s, 'NI-1049'), 'maklerauftrag', {}, { heute: H });
  assert.equal(d.werte['vertretung.fuer'], 'Ines Kühl');
  assert.match(dokumentAlsText(dokument(d)), /handelnd für Ines Kühl/);
});

test('Übergabeprotokoll: Käufer und Verkäufer aus den Beteiligten, Zählerstände aus der Übergabe', () => {
  const s = s0();
  const o = obj(s, 'NI-1031');
  let d = unterlagenDaten(s, o, 'uebergabe', {}, { heute: H });
  assert.equal(d.werte.kaeufer, 'Familie Ohm');
  assert.ok(d.fehlend.some((f) => f.key === 'verkaeufer'), 'Verkäufer nicht erfasst');
  assert.ok(d.werte.uebergabedatum, 'Datum aus Kaufvertrag');
  s.uebergaben['NI-1031'] = { datum: '2027-03-15', zaehler: [{ art: 'Strom', nummer: 'A1', stand: '1234' }], schluessel: [{ art: 'Haustür', anzahl: 3 }], maengel: [{ text: 'Kratzer Parkett' }] };
  d = unterlagenDaten(s, o, 'uebergabe', { verkaeufer: 'Erika Muster' }, { heute: H });
  const doc = dokument(d);
  assert.deepEqual(doc.bloecke[0].tabelle.zeilen, [['Strom', 'A1', '1234']]);
  assert.deepEqual(doc.bloecke[2].liste, ['Kratzer Parkett']);
  assert.equal(d.werte.uebergabedatum, '15.03.2027');
});

test('zumSpeichern: Anschrift an den Kontakt, Grundbuch ans Objekt, Rest nur im Dokument', () => {
  assert.deepEqual(zumSpeichern('person.c3.anschrift', 'X'), { ziel: 'kontakt', id: 'c3', feld: 'anschrift', wert: 'X' });
  assert.deepEqual(zumSpeichern('grundbuch', 'AG Kiel'), { ziel: 'objekt', feld: 'grundbuch', wert: 'AG Kiel' });
  assert.equal(zumSpeichern('laufzeit', '6 Monate'), null);
});

test('firma: Einstellungen überschreiben die Platzhalter', () => {
  assert.equal(firma({}).anschrift, '[Büroanschrift]');
  assert.equal(firma({ settings: { firma: { anschrift: 'Holstenstraße 1, 24103 Kiel' } } }).anschrift, 'Holstenstraße 1, 24103 Kiel');
});

test('Mailtext: Du und Sie je Kontakt, umschaltbar', () => {
  const s = s0();
  const o = obj(s, 'NI-1042');
  const henrik = s.contacts.find((c) => c.id === 'c8');
  const du = unterlagenMailText({ c: henrik, o, vorlage: 'maklerauftrag' });
  assert.match(du, /^Lieber Henrik,/);
  assert.match(du, /schicke ich dir/);
  const sie = unterlagenMailText({ c: mitAnsprache(henrik, 'sie'), o, vorlage: 'vollmacht' });
  assert.match(sie, /schicke ich Ihnen/);
  assert.match(sie, /Sie müssen sich um nichts kümmern/);
  assert.doesNotMatch(sie, /\(r\)|1 =/);
});

test('besichtigungUebernahme: Gäste werden Kontakte, Teilnehmer Interessenten, je Person ein Entwurf', () => {
  const s = s0();
  let n = 0;
  const uid = (p) => p + 'neu' + n++;
  const p = { id: 'bp1', eventId: 'e7', objektId: 'NI-1042', datum: H, start: '16:00', personen: [
    { contactId: 'c1', da: true, interesse: 4, notiz: '' },
    { contactId: 'c13', da: false },
    { contactId: 'c4', da: true, interesse: 2, notiz: '' },
    { name: 'Lars Gast', kontakt: 'lars@beispiel.example', da: true, interesse: 3, notiz: 'fragt nach Garage' },
    { contactId: 'c8', da: true }
  ] };
  const r = besichtigungUebernahme(s, p, { uid, h: H });
  assert.equal(r.neueKontakte.length, 1);
  assert.equal(r.neueKontakte[0].c.name, 'Lars Gast');
  assert.deepEqual(r.neueKontakte[0].c.mails, ['lars@beispiel.example']);
  assert.equal(r.neueKontakte[0].c.typ, 'Interessent');
  // c1 ist schon als Kaufinteressentin beteiligt, c8 ist Eigentümer (über Partei) – c8 ist aber nicht direkt beteiligt
  const refs = r.beteiligungen.map((b) => b.ref);
  assert.ok(!refs.includes('c1'), 'c1 schon beteiligt');
  assert.ok(refs.includes('c4'));
  assert.ok(refs.includes(r.neueKontakte[0].c.id));
  assert.ok(r.beteiligungen.every((b) => b.rolle === 'Kaufinteressent'));
  assert.ok(!r.entwuerfe.some((e) => e.an === 'c13'), 'nicht erschienen: kein Entwurf');
  const e1 = r.entwuerfe.find((e) => e.an === 'c1');
  assert.match(e1.text, /^Liebe Frau Möller,/);
  assert.match(e1.text, /Grundrisse/);
  assert.match(e1.betreff, /Unterlagen nach der Besichtigung/);
  // zweiter Lauf erzeugt keine Doppelten
  s.entwuerfe.push(...r.entwuerfe);
  const r2 = besichtigungUebernahme(s, p, { uid, h: H });
  assert.equal(r2.entwuerfe.filter((e) => e.an === 'c1').length, 0);
});

test('unterlagenFuerInteressenten: nur Freigebbares, das vorliegt, und immer das Exposé', () => {
  const s = s0();
  const l = unterlagenFuerInteressenten(obj(s, 'NI-1038'));
  assert.equal(l[0], 'Exposé');
  assert.ok(l.includes('Teilungserklärung'));
  assert.ok(!l.includes('Grundbuchauszug'));
  assert.ok(!l.includes('Baulastenauskunft'), 'nur angefordert');
});
