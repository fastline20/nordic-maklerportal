import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed, heute } from '../src/seed.js';
import { ergaenze } from '../src/seedExtras.js';
import { nebenkosten, finanzierung, kaufpreisaufteilung, afaSatz, mitbewerberAnalyse, pipeline, naechsteRechnungsnummer, rechnungsBetraege, rechnungStatus, steuerExport, loeschVorschlaege, auskunft, anonymisieren, findeWissen, dokumentText, rueckkehrBericht } from '../src/lib/runde6.js';
import { verstehe } from '../src/lib/assist.js';

const stand = () => ergaenze(seed());

test('Nebenkosten SH: Grunderwerbsteuer 6,5 % ohne Inventar', () => {
  const nk = nebenkosten({ preis: 300000, inventar: 10000 });
  assert.equal(nk.zeilen[0][2], 18850);
  assert.equal(nk.summe, 18850 + 4500 + 1500 + 10710);
  assert.equal(nk.gesamt, 300000 + nk.summe);
});

test('Annuität: Rate und Restschuld stimmen mit der Formel', () => {
  const f = finanzierung({ kaufpreis: 300000, nebenkosten: 0, eigenkapital: 0, zins: 0.036, tilgung: 0.02, jahre: 10 });
  assert.equal(f.rate, 1400);
  // geschlossene Formel für die Restschuld nach n Monaten
  const q = 1 + 0.036 / 12, n = 120, r = 300000 * (0.056 / 12);
  const rest = 300000 * q ** n - r * ((q ** n - 1) / (q - 1));
  assert.ok(Math.abs(f.restschuld - rest) < 2, `${f.restschuld} vs ${rest}`);
  assert.equal(f.plan.length, 10);
});

test('Kaufpreisaufteilung im Verhältnis der Werte, Inventar vorab', () => {
  const r = kaufpreisaufteilung({ preis: 315000, inventar: 4500, boden: 60000, gebaeude: 240000, baujahr: 1996 });
  assert.equal(r.aufBoden, Math.round(310500 * 0.2));
  assert.equal(r.aufBoden + r.aufGebaeude + r.inventar, 315000);
  assert.equal(r.grestErsparnis, Math.round(4500 * 0.065));
  assert.equal(afaSatz(1910), 0.025); assert.equal(afaSatz(2024), 0.03); assert.equal(afaSatz(1996), 0.02);
});

test('Mitbewerber: eigenes Angebot im Verhältnis zum Mittel, Senkungen erkannt', () => {
  const s = stand();
  const o = s.objects.find((x) => x.id === 'NI-1042');
  const a = mitbewerberAnalyse(o, s.mitbewerber, heute());
  assert.equal(a.zeilen.length, 4);
  assert.ok(a.zeilen.find((z) => z.id === 'm3').senkung > 0.08);
  assert.match(a.argument, /€\/m²/);
});

test('Pipeline: Herkunft summiert alle Objekte, Dauer je Phase plausibel', () => {
  const s = stand();
  const p = pipeline(s, heute());
  assert.equal(Object.values(p.herkunft).reduce((a, x) => a + x.objekte, 0), s.objects.length);
  for (const d of p.dauer) if (d.tage != null) assert.ok(d.tage >= 0);
  assert.ok(p.provIst > 0, 'NI-1031 beim Notar zählt');
});

test('Rechnungen: Nummern fortlaufend, 19 % USt, überfällig erkannt, Export mit Kopf', () => {
  const s = stand();
  s.rechnungen.push({ id: 'x', nr: 'NI-RE-2026-004', datum: '2026-12-01', faellig: '2026-12-10', netto: 1000, status: 'offen', objektId: 'NI-1031', seite: 'Käufer' });
  assert.equal(naechsteRechnungsnummer(s, 2026), 'NI-RE-2026-005');
  assert.deepEqual(rechnungsBetraege(9450), { netto: 9450, ust: 1795.5, brutto: 11245.5 }); // auf den Cent, nicht auf volle Euro
  assert.equal(rechnungStatus(s.rechnungen.at(-1), '2026-12-17'), 'überfällig');
  assert.match(steuerExport(s.rechnungen).split('\r\n')[0], /Rechnungsnummer/);
});

test('Datenschutz: alter Archiv-Interessent wird zur Löschung vorgeschlagen, Auskunft vollständig, Anonymisieren entfernt Daten', () => {
  const s = stand();
  const v = loeschVorschlaege(s, heute());
  assert.ok(v.some((x) => x.c.id === 'c21'));
  const a = auskunft(s, 'c1');
  assert.ok(a.stammdaten.name && Array.isArray(a.nachrichten));
  const c = anonymisieren(s.contacts.find((x) => x.id === 'c1'));
  assert.equal(c.mails.length, 0); assert.equal(c.anonymisiert, true);
});

test('Wissensbasis: Frage findet die passende Antwort, auch über die Assistentin', () => {
  const s = stand();
  assert.equal(findeWissen(s.wissen, 'Wer zahlt die Provision?').id, 'w3');
  assert.equal(findeWissen(s.wissen, 'xyz'), null);
  assert.match(verstehe('Haben wir einen guten Elektriker?', s).antwort, /Elektro/);
});

test('Dokumenttext für die Signatur nennt Objekt und Halbteilung', () => {
  const s = stand();
  const o = s.objects.find((x) => x.id === 'NI-1047'), c = s.contacts.find((x) => x.id === 'c3');
  const t = dokumentText('Maklervertrag', { o, c, s });
  assert.match(t, /§ 656c BGB/); assert.match(t, new RegExp(c.name));
});

test('Rückkehrbericht findet Termine und Fristen im Zeitraum', () => {
  const s = stand();
  const h = heute();
  const b = rueckkehrBericht(s, h, '2099-01-01');
  assert.ok(b.termine.length > 0 && b.fristen.length > 0);
});
