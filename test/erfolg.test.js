import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monate, plusMonate, zeitraum, monatsZahlen, summe, jeQuelle, pruefungSaetze, erfolgCsv, provisionAusAnfrage, musterErfolg } from '../src/lib/erfolg.js';
import { zielStand, zielSatz } from '../src/lib/ziele.js';
import { seed } from '../src/seed.js';
import { ergaenze } from '../src/seedExtras.js';

const leer = () => ({ anfragen: [], objects: [], erfolg: { besuche: {}, rechner: {}, ads: {}, muster: [] } });

test('Monate und Zeitraum ab Januar 2027, mindestens drei Monate', () => {
  assert.deepEqual(monate('2026-11', '2027-02'), ['2026-11', '2026-12', '2027-01', '2027-02']);
  assert.equal(plusMonate('2027-11', 3), '2028-02');
  assert.deepEqual(zeitraum('2026-12-18'), { von: '2027-01', bis: '2027-03' });
  assert.deepEqual(zeitraum('2027-06-02'), { von: '2027-01', bis: '2027-06' });
});

test('Monatszahlen: Anfragen je Quelle, Termine, Aufträge, Provision und Ads-Kosten', () => {
  const s = leer();
  s.anfragen = [
    { quelle: { kanal: 'Google Ads' }, zeitpunkt: '2027-01-05T09:00:00', terminAm: '2027-01-10', status: 'Auftrag', auftragAm: '2027-01-20', spanneVon: 300000, spanneBis: 340000 },
    { quelle: { utm_source: 'google', utm_medium: 'cpc' }, zeitpunkt: '2027-01-08T09:00:00', status: 'angerufen' },
    { quelle: { kanal: 'Instagram' }, zeitpunkt: '2027-02-03T09:00:00', status: 'neu' }
  ];
  s.objects = [{ id: 'X', quelle: 'Empfehlung', auftragAm: '2027-02-11', preis: 400000, provision: '3,57 % inkl. USt' }];
  s.erfolg.ads = { '2027-01': 400 };
  s.erfolg.besuche = { '2027-01': 900 };
  const z = monatsZahlen(s, { von: '2027-01', bis: '2027-03' });
  assert.equal(z.length, 3);
  assert.equal(z[0].anfragenGesamt, 2);
  assert.equal(z[0].anfragen['Google Ads'], 2);
  assert.equal(z[0].termine, 1);
  assert.equal(z[0].auftraegeGesamt, 1);
  assert.equal(z[0].provisionGesamt, provisionAusAnfrage({ spanneVon: 300000, spanneBis: 340000 }));
  assert.equal(z[0].provisionGesamt, Math.round(320000 * 0.0357 * 2));
  assert.equal(z[0].kostenJeAnfrage, 200);
  assert.equal(z[0].kostenJeAuftrag, 400);
  assert.equal(z[0].besuche, 900);
  assert.equal(z[1].anfragen.Instagram, 1);
  assert.equal(z[1].auftraege.Empfehlung, 1);
  assert.equal(z[1].provision.Empfehlung, Math.round(400000 * 0.0357 * 2));
  assert.equal(z[1].kostenJeAnfrage, null);
  assert.equal(z[2].anfragenGesamt, 0);
  const g = summe(z);
  assert.equal(g.anfragenGesamt, 3);
  assert.equal(g.auftraegeGesamt, 2);
  const q = jeQuelle(z);
  assert.equal(q[0].quelle, 'Empfehlung'); // höchste Provision zuerst
  assert.equal(q.find((x) => x.quelle === 'Google Ads').quote, 0.5);
});

test('Objekt mit verknüpfter Anfrage zählt nur einmal', () => {
  const s = leer();
  s.objects = [{ id: 'X', quelle: 'Google Ads', auftragAm: '2027-01-20', preis: 300000, provision: '3,57 %' }];
  s.anfragen = [{ quelle: { kanal: 'Google Ads' }, zeitpunkt: '2027-01-05T09:00:00', status: 'Auftrag', objektId: 'X' }];
  const z = monatsZahlen(s, { von: '2027-01', bis: '2027-01' });
  assert.equal(z[0].auftraegeGesamt, 1);
  assert.equal(z[0].provisionGesamt, Math.round(300000 * 0.0357 * 2));
});

test('Musterdaten lassen sich ein- und ausschalten', () => {
  const s = leer(); s.erfolg = musterErfolg();
  const mit = summe(monatsZahlen(s, { von: '2027-01', bis: '2027-03', muster: true }));
  const ohne = summe(monatsZahlen(s, { von: '2027-01', bis: '2027-03', muster: false }));
  assert.ok(mit.anfragenGesamt > 20);
  assert.equal(ohne.anfragenGesamt, 0);
  assert.equal(mit.ads, 1500);
});

test('3-Monats-Prüfung spricht in klaren Sätzen', () => {
  const s = leer(); s.erfolg = musterErfolg();
  const z = monatsZahlen(s, { von: '2027-01', bis: '2027-03' });
  const { saetze, fazit } = pruefungSaetze(z);
  assert.equal(saetze.length, 3);
  assert.match(saetze[0], /^Im Januar kamen 7 Anfragen über die Website, daraus 3 Termine und 2 Aufträge\./);
  assert.match(saetze[0], /Google Ads kostete 450 €, das sind 150 € je Anfrage und 450 € je Auftrag\./);
  assert.ok(fazit.some((f) => /^Zusammen in 3 Monaten/.test(f)));
  assert.ok(fazit.some((f) => /Google Ads/.test(f)));
  const eins = pruefungSaetze(monatsZahlen({ ...leer(), anfragen: [{ quelle: { kanal: 'Instagram' }, zeitpunkt: '2027-02-03T09:00:00' }] }, { von: '2027-02', bis: '2027-02' }));
  assert.match(eins.saetze[0], /^Im Februar kam eine Anfrage über die Website, daraus keine Termine und keine Aufträge\./);
});

test('CSV mit Semikolon, Kopfzeile und einer Zeile je Monat', () => {
  const s = leer(); s.erfolg = musterErfolg();
  const z = monatsZahlen(s, { von: '2027-01', bis: '2027-03' });
  const csv = erfolgCsv(z, jeQuelle(z).map((q) => q.quelle)).split('\n');
  assert.equal(csv.length, 4);
  assert.match(csv[0], /^Monat;Besuche;Rechner-Nutzungen;Anfragen gesamt;/);
  assert.match(csv[1], /^Januar 2027;1240;86;7;/);
});

test('Ziel-Zähler: verkauft X von Y und gewichtete Prognose ohne Doppelzählung', () => {
  const s = ergaenze(seed());
  const h = new Date().toISOString().slice(0, 10);
  const z = zielStand(s, h);
  assert.equal(z.ziel.verkaeufe, s.settings.ziele.abschluesse);
  assert.ok(z.verkauft >= 0);
  for (const r of z.zeilen) assert.ok(!['Verkauft'].includes(r.o.status));
  assert.ok(!z.zeilen.some((r) => r.o.id === 'NI-1031' && z.verkauft > 0), 'beurkundetes Objekt nicht doppelt');
  const r42 = z.zeilen.find((r) => r.o.id === 'NI-1042');
  assert.equal(r42.brutto, Math.round(549000 * 0.0714));
  assert.equal(r42.gewichtet, Math.round(r42.brutto * 0.55));
  assert.equal(z.hochrechnung, z.provIst + z.gewichtet);
  assert.match(zielSatz(z), /^Verkauft \d{4}: \d+ von \d+\./);
});
