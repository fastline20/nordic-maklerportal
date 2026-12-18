// Musterdaten und Migration für die Kernstrecke Website -> Auftrag (Website-Anfragen, Herkunft je Auftrag, Erfolgs-Cockpit).
// Eigene Versionsnummer (s.leadVersion), damit gespeicherte Stände ergänzt werden, ohne etwas zu überschreiben.
// Alle Namen, Nummern und Adressen sind erfunden.
import { heute, addTage } from './seed.js';
import { rueckrufAufgabe, kanalVon } from './lib/anfragen.js';
import { musterErfolg } from './lib/erfolg.js';

export const LEAD_VERSION = 1;

// Herkunft (Kanal) je Objekt
const QUELLE = { 'NI-1022': 'Empfehlung', 'NI-1031': 'Google organisch', 'NI-1042': 'Empfehlung', 'NI-1038': 'Bestandskunde', 'NI-1049': 'Google Ads', 'NI-1045': 'Netzwerk', 'NI-1047': 'Empfehlung' };

const vorStd = (std) => new Date(Date.now() - std * 36e5).toISOString();

export function ergaenzeLead(s) {
  if (!s || s.leadVersion >= LEAD_VERSION) return s;
  const h = heute();
  const vor = (n) => addTage(h, -n);

  for (const o of s.objects || []) {
    if (!o.quelle && QUELLE[o.id]) o.quelle = QUELLE[o.id];
    if (!o.auftragAm) { const ab = (o.phasen || []).find((p) => p.phase === 'Aufbereitung')?.ab; if (ab) o.auftragAm = ab; }
  }
  for (const d of s.deals || []) { const o = (s.objects || []).find((x) => x.id === d.objektId); if (!d.quelle && o?.quelle) d.quelle = o.quelle; }

  if (!s.anfragen) {
    const B = (x) => ({ typ: 'website-bewertung', newsletter: false, merkmale: [], ...x });
    s.anfragen = [
      B({ id: 'wa1', art: 'Einfamilienhaus', plz: '24589', ort: 'Nortorf', wfl: 138, gfl: 720, zi: 5, bj: 1976, zust: 'gepflegt', merkmale: ['Garage', 'Keller', 'Kamin'], name: 'Heike Rohwer', tel: '+49 4392 000071', email: 'rohwer@beispiel.example', newsletter: true, spanneVon: 315000, spanneBis: 365000, quelle: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'bewertung-rd-eck', kanal: 'Google Ads' }, zeitpunkt: vorStd(3), status: 'neu' }),
      B({ id: 'wa2', art: 'Doppelhaushälfte', plz: '24782', ort: 'Büdelsdorf', wfl: 112, gfl: 360, zi: 4, bj: 1999, zust: 'modernisiert', merkmale: ['Wärmepumpe', 'Carport'], name: 'Lars Petersen-Wiese', tel: '+49 4331 000072', email: 'pwiese@beispiel.example', spanneVon: 300000, spanneBis: 345000, quelle: { utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'reel-wertcheck', kanal: 'Instagram' }, zeitpunkt: vorStd(30), status: 'neu' }),
      B({ id: 'wa3', art: 'Reihenmittelhaus', plz: '24103', ort: 'Kiel', wfl: 104, gfl: 190, zi: 4, bj: 1965, zust: 'renovierungsbedürftig', merkmale: ['Keller'], name: 'Marion Thiessen', tel: '+49 431 0000073', email: 'thiessen@beispiel.example', newsletter: true, spanneVon: 280000, spanneBis: 330000, quelle: { utm_source: 'google', utm_medium: 'organic', kanal: 'Google organisch' }, zeitpunkt: vorStd(4 * 24 + 5), status: 'angerufen', angerufen: vorStd(4 * 24 - 2) }),
      B({ id: 'wa4', art: 'Einfamilienhaus', plz: '24340', ort: 'Eckernförde', wfl: 148, gfl: 610, zi: 5, bj: 1991, zust: 'gepflegt', merkmale: ['Wintergarten'], name: 'Kai Albertsen', tel: '+49 4351 000074', email: 'albertsen@beispiel.example', spanneVon: 525000, spanneBis: 610000, quelle: { utm_source: 'qr', utm_medium: 'objektschild', utm_campaign: 'NI-1042', kanal: 'QR Objektschild' }, zeitpunkt: vorStd(9 * 24), status: 'Termin vereinbart', angerufen: vorStd(9 * 24 - 4), terminAm: addTage(h, 3) }),
      B({ id: 'wa5', art: 'Doppelhaushälfte', plz: '24768', ort: 'Rendsburg', wfl: 124, gfl: 410, zi: 4, bj: 1998, zust: 'gepflegt', merkmale: ['Garage', 'Garten'], name: 'Uwe Jansen', tel: '+49 4331 000003', email: 'jansen@beispiel.example', spanneVon: 305000, spanneBis: 345000, quelle: { utm_source: 'empfehlung', utm_medium: 'referral', kanal: 'Empfehlung' }, zeitpunkt: vorStd(6 * 24), status: 'Termin vereinbart', angerufen: vorStd(6 * 24 - 3), terminAm: vor(2), kontaktId: 'c3', objektId: 'NI-1047' }),
      B({ id: 'wa6', art: 'Reihenmittelhaus', plz: '24340', ort: 'Eckernförde', wfl: 118, gfl: 280, zi: 4, bj: 1972, zust: 'gepflegt', name: 'Svenja Kühl', tel: '+49 160 0000012', email: 's.kuehl@beispiel.example', spanneVon: 365000, spanneBis: 410000, quelle: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'bewertung-rd-eck', kanal: 'Google Ads' }, zeitpunkt: vorStd(26 * 24), status: 'Auftrag', angerufen: vorStd(26 * 24 - 2), terminAm: vor(22), auftragAm: vor(4), kontaktId: 'c12', objektId: 'NI-1049' }),
      { id: 'wa7', typ: 'finanzierungsrechner', name: 'Tobias Reimers', tel: '+49 170 0000075', email: 'reimers@beispiel.example', newsletter: false, merkmale: [], ort: 'Kiel', kaufpreis: 420000, eigenkapital: 90000, quelle: { utm_source: 'google', utm_medium: 'organic', kanal: 'Google organisch' }, zeitpunkt: vorStd(2 * 24), status: 'angerufen', angerufen: vorStd(2 * 24 - 6) }
    ];
    s.anfragen.forEach((a) => { a.quelle.kanal ||= kanalVon(a.quelle); });
    for (const a of s.anfragen.filter((x) => x.status === 'neu' && x.typ === 'website-bewertung')) {
      const t = rueckrufAufgabe(a, 'tw-' + a.id, 'Website');
      if (!s.tasks.some((x) => x.id === t.id)) { s.tasks.unshift(t); a.aufgabeId = t.id; }
    }
  }
  if (!s.erfolg) s.erfolg = musterErfolg();
  s.leadVersion = LEAD_VERSION;
  return s;
}
