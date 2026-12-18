import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed, heute, addTage } from '../src/seed.js';
import { ergaenze } from '../src/seedExtras.js';
import { ergaenzeKomm } from '../src/seedKomm.js';
import { vorschlaege, regelVorschlag } from '../src/lib/automationen.js';
import { fassungFuer, anlassVon, bausteinFelder, fassungsZeile, pruefeBaustein, standardBausteine, STANDARD_BAUSTEINE } from '../src/lib/bausteine.js';
import { mitFassung, fuelleBaustein } from '../src/lib/texte.js';
import { einstellung, istFaellig, naechsterTermin, berichtsInhalt, wochenberichtText, wochenberichtVorschlaege, kalenderwoche } from '../src/lib/wochenbericht.js';
import { nachModus, stelleFuer, nachhakText, fristMailVorschlaege, bewertungVorschlaege, notarDatum, faelligeAutoVersand, sendeAbVorTermin } from '../src/lib/nachfassen.js';
import { einwilligungFuer, kanalFuer, sammelEmpfaenger } from '../src/lib/einwilligung.js';
import { plusMonate, naechstePostkarte, anlassVorschlaege, anstehendePostkarten, postkartenText, anschrift, wiedervorlageText } from '../src/lib/wiedervorlage.js';
import { erkenneAenderung, aenderungAnwenden } from '../src/lib/kontaktAenderung.js';
import { verstehe } from '../src/lib/assist.js';
import { modus, uebersteuern, kopfText } from '../src/lib/besichtigungsmodus.js';

const stand = () => ergaenzeKomm(ergaenze(seed()));
const h = heute();
const k = (s, id) => s.contacts.find((c) => c.id === id);
const freitag = (() => { for (let i = 0; i < 7; i++) { const t = addTage('2026-12-14', i); if (new Date(t + 'T12:00').getDay() === 5) return t; } })();

// ---- Textbausteine ----
test('Bausteine: je Anlass Sie- und Du-Fassung mit ID, keine falschen Anredeformen', () => {
  const l = standardBausteine();
  assert.equal(l.length, STANDARD_BAUSTEINE.length);
  assert.equal(new Set(l.flatMap((b) => [b.sie.id, b.du.id])).size, l.length * 2);
  for (const b of l) assert.deepEqual(pruefeBaustein(b), [], b.anlass);
  assert.deepEqual(pruefeBaustein({ sie: { id: '1', text: 'Kannst du mir helfen?' }, du: { id: '', text: 'Wie geht es dir?' } }), ['Du-Fassung ohne PropStack-ID', 'Sie-Fassung enthält Du-Formen']);
  assert.deepEqual(pruefeBaustein({ sie: { id: '1', text: 'Wie geht es Ihnen?' }, du: { id: '2', text: 'Ich schicke Ihnen das Exposé.' } }), ['Du-Fassung enthält Sie-Formen']);
});

test('Bausteine: Fassung nach Ansprache, Anlass aus der Automation, Anzeige im Entwurf', () => {
  const s = stand();
  assert.equal(fassungFuer(k(s, 'c8')), 'du');
  assert.equal(fassungFuer(k(s, 'c10')), 'sie'); // Sie mit Vornamen bleibt Sie
  assert.equal(fassungFuer(null), 'sie');
  assert.equal(anlassVon({ auto: 'anfrage', ref: 'anfrage:th1' }), 'expose');
  assert.equal(anlassVon({ auto: 'anlaesse', ref: 'anlass:Geburtstag:c8:2026-12-20' }), 'geburtstag');
  assert.equal(anlassVon({ auto: 'bericht', ref: 'wb:NI-1042:c8:2026-51' }), 'wochenbericht');
  assert.equal(anlassVon({ auto: 'fristen', ref: 'fristmail:NI-1031:fr3:überfällig' }), 'nachhaken');
  const f = bausteinFelder(s, { auto: 'erinnerung', ref: 'erinnerung:e11:c8', an: 'c8', kanal: 'WhatsApp' });
  assert.equal(f.fassung, 'du');
  assert.equal(f.anlass, 'erinnerung');
  assert.match(f.bausteinId, /^PS-\d+$/);
  assert.deepEqual(bausteinFelder(s, { typ: 'aufgabe', auto: 'fristen' }), {});
  assert.match(fassungsZeile({ ...f }, s.bausteine), /^Fassung: Du · PropStack-Baustein PS-\d+$/);
});

test('Bausteine: Text füllen und Fassung umschalten, ohne den Kontakt zu ändern', () => {
  const s = stand();
  const c = k(s, 'c8');
  const o = s.objects.find((x) => x.id === 'NI-1042');
  const b = s.bausteine.find((x) => x.anlass === 'expose');
  const du = fuelleBaustein(b.du.text, { c, o });
  assert.match(du, /^Lieber Henrik,/);
  assert.match(du, /Einfamilienhaus mit Ostseeblick in Eckernförde/);
  const sie = fuelleBaustein(b.sie.text, { c: mitFassung(c, 'sie'), o });
  assert.match(sie, /Herr Lund|Henrik,/);
  assert.match(sie, /Ihr Interesse/);
  assert.equal(c.ansprache, 'du');
  assert.equal(mitFassung(k(s, 'c2'), 'du').ansprache, 'du');
  // Automationsentwurf neu berechnet in der anderen Fassung
  const e11 = s.events.find((e) => e.id === 'e11');
  const sx = { ...s, contacts: s.contacts.map((x) => (x.id === 'c1' ? mitFassung(x, 'du') : x)) };
  const v = regelVorschlag(sx, 'erinnerung', h, `erinnerung:${e11.id}:c1`);
  assert.ok(v && /freue mich/.test(v.text) && /\bdir\b|\bdu\b/i.test(v.text));
});

// ---- Wochenbericht ----
test('Wochenbericht: Standard Freitag 12 Uhr, fällig erst ab der Uhrzeit, nächster Termin', () => {
  const s = stand();
  const e = einstellung(s, 'NI-1049');
  assert.deepEqual({ modus: e.modus, tag: e.tag, zeit: e.zeit, vorschau: e.vorschau }, { modus: 'link', tag: 5, zeit: '12:00', vorschau: true });
  assert.equal(istFaellig(e, freitag, '11:59'), false);
  assert.equal(istFaellig(e, freitag, '12:00'), true);
  assert.equal(istFaellig(e, addTage(freitag, 1), '13:00'), false);
  assert.equal(istFaellig({ ...e, modus: 'aus' }, freitag, '13:00'), false);
  assert.deepEqual(naechsterTermin(e, freitag, '10:00'), { tag: freitag, zeit: '12:00' });
  assert.deepEqual(naechsterTermin(e, freitag, '13:00'), { tag: addTage(freitag, 7), zeit: '12:00' });
  assert.equal(naechsterTermin({ ...e, modus: 'aus' }, freitag), null);
  assert.equal(kalenderwoche('2026-12-18').kw, 51);
});

test('Wochenbericht: Inhalt aus dem Objekt und Text je Kanal in Neles Ton', () => {
  const s = stand();
  const o = s.objects.find((x) => x.id === 'NI-1042');
  const i = berichtsInhalt(s, o, h);
  assert.equal(i.anfragen, o.anfragen);
  assert.equal(i.preis, o.preis);
  assert.ok(Array.isArray(i.offenVonIhnen) && Array.isArray(i.naechste));
  const c = k(s, 'c8');
  const link = wochenberichtText({ c, o, inhalt: i, modus: 'link', link: 'https://x/cockpit/NI-1042', h });
  assert.match(link, /^Lieber Henrik,/);
  assert.match(link, /deinem Verkaufsstand:\nhttps:\/\/x\/cockpit\/NI-1042/);
  assert.match(link, /Angebotspreis steht unverändert bei 549\.000 €/);
  const pdf = wochenberichtText({ c: k(s, 'c17'), o, inhalt: i, modus: 'pdf', h });
  assert.match(pdf, /als PDF an/);
  assert.match(pdf, /Ihnen/);
  const wa = wochenberichtText({ c, o, inhalt: i, modus: 'whatsapp', h });
  assert.ok(wa.length < link.length);
  for (const t of [link, pdf, wa]) { assert.ok(!/von 5|\(\s*\)|undefined|NaN/.test(t), t); assert.ok(!/\n\n\n/.test(t)); }
});

test('Wochenbericht: Automation je Eigentümer, Entwurf oder „geht automatisch“, keine Doppelten', () => {
  const s = stand();
  const v = wochenberichtVorschlaege(s, freitag, { zeit: '12:05' });
  const o42 = v.filter((x) => x.objektId === 'NI-1042');
  assert.deepEqual(o42.map((x) => x.an).sort(), ['c8', 'c9']); // beide aus der Partei
  assert.ok(o42.every((x) => !x.autoVersand && x.kanal === 'Mail'));
  const o38 = v.filter((x) => x.objektId === 'NI-1038');
  assert.ok(o38.length && o38.every((x) => x.autoVersand && /\.pdf$/.test(x.anhang)));
  assert.equal(wochenberichtVorschlaege(s, freitag, { zeit: '11:00' }).length, 0);
  s.wochenbericht['NI-1042'].modus = 'aus';
  assert.equal(wochenberichtVorschlaege(s, freitag, { zeit: '12:05' }).filter((x) => x.objektId === 'NI-1042').length, 0);
  s.wochenbericht['NI-1042'] = { modus: 'whatsapp', tag: 5, zeit: '12:00', vorschau: true };
  const wa = wochenberichtVorschlaege(s, freitag, { zeit: '12:05' }).filter((x) => x.objektId === 'NI-1042');
  assert.ok(wa.every((x) => x.kanal === 'WhatsApp'));
});

test('Auto-Versand: nur offene Entwürfe mit „geht automatisch“ ab ihrem Zeitpunkt, simuliert im Verlauf', () => {
  const s = stand();
  const v = wochenberichtVorschlaege(s, freitag, { zeit: '12:05' }).find((x) => x.autoVersand);
  s.entwuerfe = [{ ...v, id: 'ew1', status: 'offen' }, { ...v, id: 'ew2', ref: 'x', autoVersand: false, status: 'offen' }];
  assert.equal(faelligeAutoVersand(s, `${freitag}T11:00`), 0);
  assert.equal(faelligeAutoVersand(s, `${freitag}T12:01`), 1);
  assert.equal(s.entwuerfe[0].status, 'freigegeben');
  assert.equal(s.entwuerfe[0].automatisch, true);
  assert.equal(s.entwuerfe[1].status, 'offen');
  const th = s.threads.find((t) => t.contactId === v.an);
  assert.ok(th.nachrichten.at(-1).simuliert && /📎 Wochenbericht/.test(th.nachrichten.at(-1).text));
  assert.equal(faelligeAutoVersand(s, `${freitag}T18:00`), 0);
});

// ---- Glückwünsche, Erinnerungen, Fristen ----
test('Glückwünsche je Kontakt: Entwurf, automatisch oder Anruf-Erinnerung', () => {
  const s = stand();
  const v = { ref: 'anlass:Geburtstag:c22:2026-12-20', kanal: 'WhatsApp', an: 'c22', objektId: null, betreff: 'Alles Gute', text: 'Lieber Ole,\n\nalles Liebe zum Geburtstag!\n\nLiebe Grüße\nNele', sendeAm: '2026-12-20' };
  const anruf = nachModus(v, k(s, 'c22'), { anlass: 'Geburtstag' });
  assert.equal(anruf.typ, 'aufgabe');
  assert.equal(anruf.an, undefined);
  assert.match(anruf.betreff, /^Anrufen: Geburtstag Ole Brodersen/);
  assert.equal(nachModus(v, k(s, 'c8')).autoVersand, true);
  assert.deepEqual(nachModus(v, k(s, 'c1')), v);
});

test('Terminerinnerung 24 Stunden vorher, auch für Termine ohne Besichtigung', () => {
  const s = stand();
  const morgen = addTage(h, 1);
  s.events.push({ id: 'eN', tag: morgen, start: '10:00', dauer: 60, typ: 'Notar', titel: 'Notartermin', objektId: 'NI-1031', ort: 'Kiel', status: 'bestätigt', teilnehmer: ['c16'] });
  const v = vorschlaege(s, 'erinnerung', h);
  const n = v.find((x) => x.aktion?.eventId === 'eN');
  assert.ok(n && n.kanal === 'WhatsApp');
  assert.match(n.text, /Notartermin morgen um 10 Uhr beim Notariat in Kiel/);
  assert.match(n.text, /Personalausweis/);
  assert.equal(sendeAbVorTermin({ tag: morgen, start: '10:00' }), `${h}T10:00`);
});

test('Fristenwächter: Nachhak-Text an die Verkäuferbank, nicht an Nele', () => {
  const s = stand();
  const o = s.objects.find((x) => x.id === 'NI-1031');
  const fr3 = o.fristen.find((f) => f.id === 'fr3');
  assert.equal(stelleFuer(s, o, fr3), 'ck0');
  assert.equal(stelleFuer(s, o, { wer: 'Nele' }), null);
  assert.equal(stelleFuer(s, o, { wer: 'Notariat Kiel' }), 'c6');
  assert.equal(stelleFuer(s, s.objects.find((x) => x.id === 'NI-1042'), { wer: 'Dr. Klein' }), 'c14');
  const v = fristMailVorschlaege(s, h);
  const m = v.find((x) => x.ref.startsWith('fristmail:NI-1031:fr3'));
  assert.ok(m && m.an === 'ck0' && m.kanal === 'Mail');
  assert.match(m.text, /^Guten Tag,/);
  assert.match(m.text, /Löschungsbewilligung/);
  assert.match(m.text, /Notartermin ist/);
  const alle = vorschlaege(s, 'fristen', h);
  assert.ok(alle.some((x) => x.typ === 'aufgabe') && alle.some((x) => x.ref.startsWith('fristmail:')));
  assert.match(nachhakText({ c: k(s, 'c14'), o, f: { titel: 'Finanzierungsnachweis', datum: h, tage: 0 }, h }), /Finanzierungsnachweis\. Fällig ist sie heute/);
});

test('Bewertungsanfrage X Tage nach dem Notartermin, einmal je Partei', () => {
  const s = stand();
  const o22 = s.objects.find((x) => x.id === 'NI-1022');
  assert.ok(notarDatum(o22, h));
  assert.equal(notarDatum(s.objects.find((x) => x.id === 'NI-1031'), h), null); // Notartermin steht noch aus
  let v = bewertungVorschlaege(s, h);
  assert.ok(v.some((x) => x.an === 'c24')); // Verkäuferin noch nicht gefragt
  assert.ok(!v.some((x) => x.an === 'c23')); // Käufer schon gefragt
  s.entwuerfe.push({ ...v[0], status: 'offen' });
  assert.equal(bewertungVorschlaege(s, h).filter((x) => x.an === v[0].an).length, 0);
  // Partei: nur ein Entwurf für das Ehepaar
  const o42 = s.objects.find((x) => x.id === 'NI-1042');
  o42.status = 'Verkauft'; o42.fristen = [{ id: 'n', titel: 'Notartermin', datum: addTage(h, -10), erledigt: true }];
  s.settings.bewertungNachTagen = 7;
  v = bewertungVorschlaege(s, h).filter((x) => x.objektId === 'NI-1042');
  assert.equal(v.length, 1);
  assert.deepEqual(v[0].aktion.contactIds.sort(), ['c8', 'c9']);
  s.settings.bewertungNachTagen = 14;
  assert.equal(bewertungVorschlaege(s, h).filter((x) => x.objektId === 'NI-1042').length, 0);
});

test('Automationen nach Umbau: Empfänger stimmen, keine Doppelten', () => {
  const s = stand();
  for (const key of ['bericht', 'erinnerung', 'fristen', 'anlaesse', 'bewertung']) {
    const v = vorschlaege(s, key, h, { erzwingen: true });
    for (const e of v) { assert.ok(e.ref && e.betreff && e.text, key); if (e.typ !== 'aufgabe') assert.ok(k(s, e.an), `${key}: ${e.an}`); }
    s.entwuerfe.push(...v.map((e) => ({ ...e, status: 'offen' })));
    assert.equal(vorschlaege(s, key, h, { erzwingen: true }).length, 0, key);
  }
});

// ---- Einwilligung ----
test('Einwilligung je Kanal aus dem Wortlaut, mit Grund', () => {
  const s = stand();
  assert.equal(einwilligungFuer(k(s, 'c1'), 'Mail').ok, true);
  assert.equal(einwilligungFuer(k(s, 'c1'), 'WhatsApp').ok, true);
  assert.deepEqual(einwilligungFuer(k(s, 'ck5'), 'WhatsApp'), { ok: false, grund: 'Einwilligung gilt nicht für WhatsApp' });
  assert.equal(kanalFuer(k(s, 'ck5'), 'WhatsApp').kanal, 'Mail');
  assert.equal(einwilligungFuer(k(s, 'ck6'), 'Mail').grund, 'keine Einwilligung hinterlegt');
  assert.match(einwilligungFuer(k(s, 'ck7'), 'Mail').grund, /^Einwilligung widerrufen am/);
  assert.equal(einwilligungFuer({ ...k(s, 'c1'), werbung: false }, 'Mail').grund, 'hat Werbung abgelehnt');
  assert.equal(einwilligungFuer({ ...k(s, 'c1'), mails: [] }, 'Mail').grund, 'keine Mailadresse');
  const l = sammelEmpfaenger(['c1', 'ck5', 'ck6', 'ck7'].map((id) => ({ c: k(s, id) })), 'Mail');
  assert.deepEqual(l.map((x) => x.ok), [true, true, false, false]);
});

// ---- Wiedervorlage ----
test('Wiedervorlage: Monate rechnen, nächste Postkarte, anstehende Karten', () => {
  assert.equal(plusMonate('2026-01-31', 1), '2026-02-28');
  assert.equal(plusMonate('2026-03-15', 12), '2027-03-15');
  const s = stand();
  assert.equal(s.wiedervorlage.length, 5);
  const w2 = s.wiedervorlage.find((w) => w.id === 'wv2');
  assert.equal(naechstePostkarte(w2, h).stufe, 3);
  const w1 = s.wiedervorlage.find((w) => w.id === 'wv1');
  const p1 = naechstePostkarte(w1, h);
  assert.equal(p1.stufe, 12);
  assert.ok(p1.tage < 0 && p1.ansteht);
  assert.equal(naechstePostkarte({ ...w1, status: 'Auftrag' }, h), null);
  assert.equal(naechstePostkarte({ ...w1, postkarten: [3, 6, 12].map((stufe) => ({ stufe })) }, h), null);
  const an = anstehendePostkarten(s, h).map((x) => x.w.id);
  assert.ok(an.includes('wv1') && an.includes('wv2') && an.includes('wv3') && an.includes('wv5'));
  assert.ok(!an.includes('wv4'));
});

test('Wiedervorlage: Anlass-Vorschläge mit verkauftem Objekt in der Nähe und Marktbericht', () => {
  const s = stand();
  const w3 = s.wiedervorlage.find((w) => w.id === 'wv3');
  const v = anlassVorschlaege(s, w3, h);
  assert.ok(v.some((x) => x.art === 'postkarte'));
  const nah = v.find((x) => x.art === 'nah');
  assert.equal(nah.objektId, 'NI-1031');
  assert.ok(v.some((x) => x.art === 'markt'));
  assert.ok(!anlassVorschlaege(s, { ...w3, erledigt: ['nah:NI-1031'] }, h).some((x) => x.art === 'nah'));
});

test('Postkarte: persönlicher Text in Du oder Sie, Anschrift, Mail-Text', () => {
  const s = stand();
  const w5 = s.wiedervorlage.find((w) => w.id === 'wv5');
  const du = postkartenText({ c: k(s, 'ck4'), w: w5, stufe: 12 });
  assert.match(du, /^Liebe Marlies,/);
  assert.match(du, /bei dir in Gettorf/);
  assert.match(du, /Nele König$/);
  const w2 = s.wiedervorlage.find((w) => w.id === 'wv2');
  const sie = postkartenText({ c: k(s, 'ck1'), w: w2, stufe: 3 });
  assert.match(sie, /^Liebe Frau Feddersen,/);
  assert.match(sie, /Ihr Haus in Eckernförde/);
  assert.deepEqual(anschrift(k(s, 'ck2'), s.wiedervorlage.find((w) => w.id === 'wv3')), ['Familie Rohwer', 'Am Kanalufer 3', '24768 Rendsburg']);
  const m = wiedervorlageText({ c: k(s, 'ck2'), w: s.wiedervorlage.find((w) => w.id === 'wv3'), art: 'nah', o: s.objects.find((o) => o.id === 'NI-1031') });
  assert.match(m, /^Liebe Familie Rohwer,/);
  assert.match(m, /ein Reihenhaus am Kanal zum Notar gebracht/);
});

// ---- Assistentin ----
test('Assistentin: Kontaktänderung nur mit Rückfrage, erst nach Ja gespeichert', () => {
  const s = stand();
  const r = verstehe('Mit Möller sind wir jetzt per Du', s);
  assert.ok(r.frage && !r.aendern);
  assert.match(r.antwort, /^Ich habe verstanden: Bei Sabine Möller soll Ansprache .*auf „Du“ geändert werden\..*Soll ich das ändern\?$/);
  assert.equal(k(s, 'c1').ansprache, undefined);
  assert.ok(aenderungAnwenden(s, r.frage));
  assert.equal(k(s, 'c1').ansprache, 'du');
  const b = erkenneAenderung('Petersen ist Arzt', s);
  assert.deepEqual(b.frage, { contactId: 'c2', feld: 'beruf', wert: 'Arzt', alt: null });
  aenderungAnwenden(s, b.frage);
  assert.equal(k(s, 'c2').beruf, 'Arzt');
  assert.equal(erkenneAenderung('er ist Arzt', s).frage, null);
  assert.equal(erkenneAenderung('Mit Lund sind wir per Du', s).frage, null); // steht schon
  assert.equal(erkenneAenderung('Was steht heute an?', s), null);
  const g = erkenneAenderung('Jansen hat Geburtstag am 3.5.', s);
  assert.equal(g.frage.feld, 'geburtstag');
  assert.match(verstehe('Termin morgen 14 Uhr Besichtigung NI-1042 mit Möller', s).antwort, /^Termin eingetragen/);
});

// ---- Besichtigungsmodus ----
test('Besichtigungsmodus folgt dem Kalender und lässt sich übersteuern', () => {
  const events = [{ id: 'b', typ: 'Besichtigung', tag: '2026-12-18', start: '15:30', dauer: 45, status: 'bestätigt' }, { id: 'n', typ: 'Notar', tag: '2026-12-18', start: '10:00', dauer: 60 }];
  const um = (t) => new Date(`2026-12-18T${t}:00`);
  assert.equal(modus(events, um('10:30'), null).an, false);
  assert.equal(modus(events, um('15:40'), null).an, true);
  assert.equal(modus(events, um('15:40'), null).bis, '2026-12-18T16:15');
  assert.equal(modus(events, um('16:15'), null).an, false);
  assert.equal(modus(events, um('12:00'), null).naechste.id, 'b');
  const aus = uebersteuern(events, um('15:40'), 'aus');
  assert.deepEqual(aus, { wert: 'aus', bis: '2026-12-18T16:15' });
  assert.equal(modus(events, um('15:50'), aus).an, false);
  assert.equal(modus(events, um('15:50'), aus).quelle, 'manuell');
  const an = uebersteuern(events, um('11:00'), 'an');
  assert.equal(an.bis, '2026-12-18T12:00');
  assert.equal(modus(events, um('12:30'), an).an, false); // Übersteuerung abgelaufen
  assert.equal(kopfText({ an: true }, ''), 'Besichtigungsmodus: Anrufe gehen an Mailbox (Simulation)');
  assert.equal(kopfText({ an: true }, 'Jan'), 'Besichtigungsmodus: Anrufe gehen an Vertretung (Jan) (Simulation)');
});

test('Migration Kommunikation: genau einmal, mit Bausteinen und neuer Automation', () => {
  const s = stand();
  const n = s.contacts.length;
  ergaenzeKomm(s);
  assert.equal(s.contacts.length, n);
  assert.ok(s.autos.some((a) => a.key === 'bewertung' && a.an));
  assert.equal(s.autos.find((a) => a.key === 'bericht').name, 'Wochenbericht an Verkäufer');
  assert.ok(s.bausteine.length >= 12);
});

test('Fassung umschalten: auch die Bewertungsbitte wird aus der Regel neu formuliert', () => {
  const s = stand();
  const v = bewertungVorschlaege(s, h).find((x) => x.an === 'c24');
  s.entwuerfe.push({ ...v, auto: 'bewertung', status: 'offen' });
  const sx = { ...s, contacts: s.contacts.map((x) => (x.id === 'c24' ? mitFassung(x, 'du') : x)) };
  const neu = regelVorschlag(sx, 'bewertung', h, v.ref);
  assert.ok(neu);
  assert.match(neu.text, /ich denke immer noch gern/);
  assert.match(neu.text, /\bdich\b/);
});
