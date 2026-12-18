import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kanalVon, antwortFrist, reststunden, antwortUhr, uhrBis, rueckrufAufgabe, simulierteAnfrage, bewertungAusAnfrage, kontaktAusAnfrage, onlineSpanne, wirksam, neueAnfragen } from '../src/lib/anfragen.js';
import { seed } from '../src/seed.js';
import { ergaenze } from '../src/seedExtras.js';
import { dringlichkeit, sortiereAufgaben } from '../src/lib/aufgaben.js';

test('Kanal aus UTM-Parametern, ausdrücklicher Kanal gewinnt', () => {
  assert.equal(kanalVon({ utm_source: 'google', utm_medium: 'cpc' }), 'Google Ads');
  assert.equal(kanalVon({ utm_source: 'google', utm_medium: 'organic' }), 'Google organisch');
  assert.equal(kanalVon({ utm_source: 'instagram', utm_medium: 'social' }), 'Instagram');
  assert.equal(kanalVon({ utm_source: 'qr', utm_medium: 'objektschild' }), 'QR Objektschild');
  assert.equal(kanalVon({ utm_source: 'x', kanal: 'Empfehlung' }), 'Empfehlung');
  assert.equal(kanalVon({}), 'Direkt');
});

test('Antwortversprechen: ein Werktag, Wochenende zählt nicht', () => {
  // Dienstag 10:00 -> Mittwoch 10:00
  assert.equal(antwortFrist(new Date(2027, 0, 12, 10, 0)).getTime(), new Date(2027, 0, 13, 10, 0).getTime());
  // Freitag 15:00 -> Montag 15:00
  assert.equal(antwortFrist(new Date(2027, 0, 15, 15, 0)).getTime(), new Date(2027, 0, 18, 15, 0).getTime());
  // Samstag 11:00 -> Uhr läuft ab Montag 8:00 -> Dienstag 8:00
  assert.equal(antwortFrist(new Date(2027, 0, 16, 11, 0)).getTime(), new Date(2027, 0, 19, 8, 0).getTime());
});

test('Antwortuhr zählt Stunden herunter und wird rot, wenn überschritten', () => {
  const a = { status: 'neu', zeitpunkt: new Date(2027, 0, 12, 10, 0).toISOString() };
  assert.equal(Math.round(reststunden(a.zeitpunkt, new Date(2027, 0, 12, 13, 0))), 21);
  const u = antwortUhr(a, new Date(2027, 0, 12, 13, 0));
  assert.equal(u.text, 'Antwortversprechen: noch 21 Std.');
  assert.equal(u.stufe, 'ok');
  const r = antwortUhr(a, new Date(2027, 0, 13, 12, 30));
  assert.equal(r.stufe, 'rot');
  assert.match(r.text, /überschritten seit 3 Std/);
  assert.equal(antwortUhr({ ...a, status: 'angerufen' }).stufe, 'ok');
  assert.equal(uhrBis(new Date(2027, 0, 12, 12, 0), new Date(2027, 0, 12, 10, 0)).stufe, 'gelb');
});

test('Neue Bewertungsanfrage erzeugt eine dringende Rückruf-Aufgabe', () => {
  const a = simulierteAnfrage(0, new Date(2027, 0, 12, 10, 0));
  assert.equal(a.typ, 'website-bewertung');
  assert.equal(a.quelle.kanal, 'Google Ads');
  assert.ok(a.spanneVon < a.spanneBis);
  const t = rueckrufAufgabe(a, 't1');
  assert.equal(t.titel, `Bewertungsanfrage: ${a.name} anrufen`);
  assert.equal(t.dringend, true);
  assert.equal(t.faellig, '2027-01-13');
  assert.equal(dringlichkeit(t, '2027-01-12'), 'dringend');
  assert.equal(sortiereAufgaben([{ id: 'x', titel: 'normal', faellig: '2027-01-12' }, t], '2027-01-12')[0].id, 't1');
});

test('Simulation läuft reihum durch verschiedene Quellen', () => {
  const k = new Set([0, 1, 2, 3, 4].map((i) => simulierteAnfrage(i).quelle.kanal));
  assert.equal(k.size, 5);
});

test('Wertermittlung wird aus der Anfrage vorbefüllt', () => {
  const a = simulierteAnfrage(1); // DHH Büdelsdorf, modernisiert
  const b = bewertungAusAnfrage(a, { mieten: { Rendsburg: 9.1 } }, '2027-01-12');
  assert.equal(b.typ, 'haus');
  assert.equal(b.gebaeudeart, 'dhh');
  assert.equal(b.wohnflaeche, a.wfl);
  assert.equal(b.grundstueck, a.gfl);
  assert.equal(b.baujahr, a.bj);
  assert.equal(b.region, 'Rendsburg');
  assert.equal(b.miete, 9.1);
  assert.equal(b.stufen.dach, 4);
  assert.equal(b.ausAnfrage, a.id);
});

test('Kontakt aus Anfrage: Einwilligung im Format des DSGVO-Cockpits, Newsletter nur wenn gewünscht', () => {
  const mit = kontaktAusAnfrage({ ...simulierteAnfrage(0), newsletter: true }, 'cX', '2027-01-12');
  assert.deepEqual(Object.keys(mit.einwilligung).sort(), ['datum', 'quelle', 'wortlaut']);
  assert.equal(mit.einwilligung.quelle, 'Website');
  assert.equal(mit.werbung, true);
  assert.deepEqual(mit.einwilligungen.map((e) => e.zweck), ['Bewertung', 'Newsletter']);
  const ohne = kontaktAusAnfrage({ ...simulierteAnfrage(1), newsletter: false }, 'cY', '2027-01-12');
  assert.equal(ohne.werbung, false);
  assert.deepEqual(ohne.einwilligungen.map((e) => e.zweck), ['Bewertung']);
  assert.match(ohne.einwilligung.wortlaut, /kein Newsletter/);
});

test('Online-Spanne steigt mit Zustand', () => {
  const a = onlineSpanne({ ort: 'Kiel', wfl: 100, zust: 'gepflegt' });
  const b = onlineSpanne({ ort: 'Kiel', wfl: 100, zust: 'modernisiert' });
  assert.ok(b.spanneVon > a.spanneVon);
});

test('Musterdaten: Anfragen aus verschiedenen Quellen, Rückruf-Aufgaben und Herkunft je Objekt', () => {
  const s = ergaenze(seed());
  assert.ok(s.anfragen.length >= 4 && s.anfragen.length <= 7);
  const kanaele = new Set(s.anfragen.map((a) => a.quelle.kanal));
  for (const k of ['Google Ads', 'Google organisch', 'Instagram', 'QR Objektschild', 'Empfehlung']) assert.ok(kanaele.has(k), k);
  const neu = s.anfragen.filter((a) => a.status === 'neu');
  assert.ok(neu.length >= 1);
  for (const a of neu) assert.ok(s.tasks.some((t) => t.id === a.aufgabeId && t.dringend && t.titel.startsWith('Bewertungsanfrage:')));
  assert.equal(s.objects.find((o) => o.id === 'NI-1049').quelle, 'Google Ads');
  assert.ok(s.deals.find((d) => d.objektId === 'NI-1049').quelle);
  assert.equal(neueAnfragen(s).length, neu.length);
});

test('Migration ergänzt alten Speicherstand einmal und überschreibt nichts', () => {
  const s = ergaenze(seed());
  delete s.leadVersion; delete s.anfragen; s.objects[0].quelle = 'Portal';
  const zahlTasks = s.tasks.length;
  ergaenze(s);
  assert.ok(s.anfragen.length > 0);
  assert.equal(s.objects[0].quelle, 'Portal');
  const nach = s.tasks.length;
  assert.ok(nach >= zahlTasks);
  ergaenze(s);
  assert.equal(s.tasks.length, nach, 'zweiter Lauf ändert nichts');
});

test('Erledigte Rückruf-Aufgabe zählt als beantwortet', () => {
  const a = { id: 'a', status: 'neu', aufgabeId: 't' };
  assert.equal(wirksam(a, [{ id: 't', erledigt: true }]).status, 'angerufen');
  assert.equal(wirksam(a, [{ id: 't', erledigt: false }]).status, 'neu');
});
