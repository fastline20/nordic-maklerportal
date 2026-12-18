// Datenschutz-Grundlagen: Auftragsverarbeiter mit AVV-Stand, Lösch- und Aufbewahrungsfristen je Datenart,
// und ehrliche Übersicht, was das Portal selbst speichert. Alle Fristen sind Vorschläge, festgelegt wird mit der Datenschutzberatung.
import { loeschVorschlaege } from './runde6.js';

export const AVV_STATUS = [['ja', 'liegt vor'], ['nein', 'fehlt'], ['offen', 'offen']];

export const AUFTRAGSVERARBEITER = [
  { id: 'propstack', name: 'PropStack', zweck: 'Maklersoftware, führender Datenbestand: Kontakte, Objekte, Portale', daten: 'Kontakte, Objekte, Nachrichten', ort: 'Deutschland', avv: 'offen', geplant: false },
  { id: 'vercel', name: 'Vercel (Hosting)', zweck: 'Auslieferung des Portals, Server-Funktionen, Automationen', daten: 'alles, was durch das Portal läuft', ort: 'USA, Region EU wählbar; Drittland prüfen', avv: 'offen', geplant: false },
  { id: 'neon', name: 'Neon (Datenbank)', zweck: 'Datenbank des Portals für eigene Daten', daten: 'Entwürfe, Transkripte, Ansprache, Protokolle', ort: 'USA, Region EU wählbar; Drittland prüfen', avv: 'offen', geplant: false },
  { id: 'anthropic', name: 'Anthropic (KI-Anbieter)', zweck: 'Textvorschläge, Zusammenfassungen, Assistentin', daten: 'Ausschnitte aus Nachrichten und Objektdaten je Anfrage', ort: 'USA; Drittland prüfen, kein Training mit Kundendaten vereinbaren', avv: 'offen', geplant: false },
  { id: 'google', name: 'Google Kalender', zweck: 'Termine, buchbare Besichtigungen, Anmeldung', daten: 'Termine mit Namen und Orten', ort: 'USA/EU; Drittland prüfen', avv: 'offen', geplant: false },
  { id: 'ringcentral', name: 'RingCentral (Telefonie)', zweck: 'Cloud-Telefon, Anrufe und Transkripte', daten: 'Rufnummern, Gesprächsaufzeichnungen, Transkripte', ort: 'noch offen', avv: 'offen', geplant: true }
];

// Fristen in Tagen; 0 = gemeinsam mit dem Kontakt löschen. Vorschläge, mit der Datenschutzberatung festlegen.
export const FRISTEN_VORSCHLAG = [
  { id: 'interessent', datenart: 'Interessenten ohne Auftrag und ohne aktives Suchprofil', tage: 730, grundlage: 'Vorschlag: zwei Jahre nach dem letzten Kontakt', waechter: true },
  { id: 'suchprofil', datenart: 'Suchprofile ohne Aktivität', tage: 365, grundlage: 'Vorschlag: ein Jahr, vorher nachfragen' },
  { id: 'gwg', datenart: 'GwG-Unterlagen (Identifizierung, Ausweiskopien)', tage: 1825, grundlage: '§ 8 GwG: fünf Jahre nach Ende der Geschäftsbeziehung' },
  { id: 'rechnung', datenart: 'Rechnungen und Buchungsbelege', tage: 2920, grundlage: '§ 147 AO, § 257 HGB: acht Jahre (seit 2025), Beginn mit Ende des Kalenderjahres', waechter: true },
  { id: 'korrespondenz', datenart: 'Geschäftsbriefe und Mails zu Aufträgen', tage: 2190, grundlage: '§ 257 HGB: sechs Jahre' },
  { id: 'objektunterlagen', datenart: 'Objektunterlagen nach Verkauf (Dateien)', tage: 1095, grundlage: 'Vorschlag: drei Jahre (regelmäßige Verjährung)' },
  { id: 'transkript', datenart: 'Anruf-Transkripte und Sprachnotizen', tage: 90, grundlage: 'Vorschlag: 90 Tage, Wichtiges vorher in die Notiz übernehmen' },
  { id: 'ansprache', datenart: 'Ansprache (Du/Sie, Nähe, persönliche Notizen)', tage: 0, grundlage: 'Vorschlag: zusammen mit dem Kontakt löschen' }
];

export function fristen(s) {
  const eigene = s?.dsgvo?.fristen || {};
  return FRISTEN_VORSCHLAG.map((f) => (eigene[f.id] != null ? { ...f, tage: eigene[f.id], angepasst: eigene[f.id] !== f.tage } : { ...f, angepasst: false }));
}
export const fristTage = (s, id) => fristen(s).find((f) => f.id === id)?.tage ?? FRISTEN_VORSCHLAG.find((f) => f.id === id)?.tage;

export function fristText(tage) {
  if (!tage) return 'mit dem Kontakt';
  if (tage % 365 === 0) return tage / 365 === 1 ? '1 Jahr' : `${tage / 365} Jahre`;
  if (tage % 30 === 0 && tage < 365) return `${tage / 30} Monate`;
  return `${tage} Tage`;
}

export function auftragsverarbeiter(s) {
  const st = s?.dsgvo?.avv || {};
  const eigene = s?.dsgvo?.avvEigene || [];
  return [...AUFTRAGSVERARBEITER, ...eigene].map((a) => ({ ...a, avv: st[a.id] || a.avv }));
}
export function avvUebersicht(liste) {
  const z = { ja: 0, nein: 0, offen: 0 };
  for (const a of liste) z[a.avv in z ? a.avv : 'offen']++;
  return z;
}

// Fristenwächter Datenschutz: nutzt die eingestellten Fristen
export function loeschFaellig(s, h) {
  const tageInteressent = fristTage(s, 'interessent');
  const interessenten = loeschVorschlaege(s, h, tageInteressent);
  const tageRechnung = fristTage(s, 'rechnung');
  // Aufbewahrung beginnt mit Ende des Kalenderjahres der Rechnung
  const rechnungen = (s.rechnungen || []).filter((r) => {
    if (!r.datum) return false;
    const start = new Date(Number(r.datum.slice(0, 4)), 11, 31);
    return (new Date(h + 'T12:00') - start) / 864e5 > tageRechnung;
  });
  return { interessenten, rechnungen, tageInteressent, tageRechnung };
}

// Was das Portal selbst speichert (zusätzlich zu PropStack) – ehrlich gezählt
export function eigeneDaten(s) {
  const anrufe = (s.threads || []).flatMap((t) => t.nachrichten || []).filter((n) => n.dir === 'call' && (n.zeilen?.length || n.text));
  return [
    { art: 'Dateien (verschlüsselt)', anzahl: (s.files || []).filter((f) => !f.papierkorb).length, wo: 'Prototyp: dieser Browser (IndexedDB). Echtbetrieb: verschlüsselter Dateispeicher.' },
    { art: 'Anruf-Transkripte', anzahl: anrufe.length, wo: 'Prototyp: dieser Browser. Echtbetrieb: Datenbank (Neon), Quelle Telefonanbieter.' },
    { art: 'Ansprache je Kontakt (Du/Sie, Nähe, Persönliches)', anzahl: (s.contacts || []).filter((c) => c.anrede || c.naehe || c.persoenlich).length, wo: 'Nur im Portal, nicht in PropStack.' },
    { art: 'Entwürfe unter Freigaben', anzahl: (s.entwuerfe || []).length, wo: 'Nur im Portal, bis zur Freigabe.' },
    { art: 'Besichtigungsprotokolle', anzahl: (s.besichtigungsProtokolle || []).length, wo: 'Nur im Portal.' },
    { art: 'Chat mit der Assistentin', anzahl: (s.chat || []).length, wo: 'Prototyp: dieser Browser. Echtbetrieb: Datenbank; Anfragen an den KI-Anbieter.' }
  ];
}
