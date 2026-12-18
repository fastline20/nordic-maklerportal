// Musterdaten und Migration für Kommunikation, Automationen und Nachfassen (Runde 7, Termin 18.12.2026):
// PropStack-Textbausteine Du/Sie, Wochenbericht je Objekt, Glückwunsch-Einstellung je Kontakt, Bank als
// zuständige Stelle für den Fristenwächter, Wiedervorlage Eigentümer. Ergänzt alte Stände genau einmal.
// Alle Namen, Nummern und Adressen sind erfunden.
import { heute, addTage } from './seed.js';
import { AUTOMATIONEN } from './lib/automationen.js';
import { standardBausteine } from './lib/bausteine.js';

export const KOMM_VERSION = 1;

export function ergaenzeKomm(s) {
  if (!s || s.komm >= KOMM_VERSION) return s;
  const h = heute();
  const vor = (n) => addTage(h, -n);
  const kontakt = (id) => s.contacts.find((c) => c.id === id);

  s.bausteine ||= standardBausteine();
  s.settings ||= {};
  s.settings.bewertungNachTagen ??= 7;
  s.settings.besichtigungsmodus ??= null;
  s.wochenbericht ||= { 'NI-1042': { modus: 'link', tag: 5, zeit: '12:00', vorschau: true }, 'NI-1038': { modus: 'pdf', tag: 5, zeit: '12:00', vorschau: false } };

  // Automationen: neue Regel und aktualisierte Beschreibungen
  s.autos ||= [];
  for (const a of AUTOMATIONEN) {
    const x = s.autos.find((y) => y.key === a.key);
    if (x) Object.assign(x, { name: a.name, text: a.text, wann: a.wann });
    else s.autos.push({ id: a.key, key: a.key, name: a.name, text: a.text, wann: a.wann, an: true });
  }

  // Glückwünsche und Erinnerungen je Kontakt (Muster)
  const glueck = { c8: 'automatisch', c22: 'anruf', c23: 'anruf' };
  for (const [id, m] of Object.entries(glueck)) { const c = kontakt(id); if (c && !c.glueckwunsch) c.glueckwunsch = m; }

  // Verkäuferbank als zuständige Stelle für die Löschungsbewilligung
  if (!kontakt('ck0')) s.contacts.push({ id: 'ck0', name: 'Förde Sparkasse, Löschungsabteilung (Muster)', typ: 'Partner', anrede: 'Firma', status: 'Partner', phones: ['+49 431 0000070'], mails: ['loeschung@foerde-sparkasse.example'], ort: 'Kiel', quelle: '', tags: ['Bank'], gwg: '–', werbung: false, notizen: 'Ansprechpartnerin Löschungen; Bearbeitung meist 10 Arbeitstage.' });

  // Wiedervorlage: Eigentümer mit Einwertung ohne Auftrag
  const eig = [
    { id: 'ck1', name: 'Inga Feddersen', anrede: 'Frau', naehe: 'bekannt', ort: 'Eckernförde', phones: ['+49 4351 000081'], mails: ['feddersen@beispiel.example'], notizen: 'Haus der Eltern, will erst mit den Geschwistern sprechen.' },
    { id: 'ck2', name: 'Familie Rohwer', anrede: 'Familie', naehe: 'bekannt', ort: 'Rendsburg', phones: ['+49 4331 000082'], mails: ['rohwer@beispiel.example'], notizen: 'Denken an eine kleinere Wohnung, sobald die Tochter ausgezogen ist.' },
    { id: 'ck3', name: 'Dirk Sönnichsen', anrede: 'Herr', naehe: 'neu', ort: 'Kiel', phones: ['+49 431 0000083'], mails: ['soennichsen@beispiel.example'], notizen: 'Eigentumswohnung, vermietet; prüft Verkauf aus steuerlichen Gründen.' },
    { id: 'ck4', name: 'Marlies Thordsen', anrede: 'Frau', naehe: 'vertraut', ansprache: 'du', ort: 'Gettorf', phones: ['+49 4346 000084'], mails: ['thordsen@beispiel.example'], notizen: 'Kennt Nele vom Segelverein; Haus nach dem Tod ihres Mannes zu groß.' }
  ];
  for (const c of eig) if (!kontakt(c.id)) s.contacts.push({ typ: 'Eigentümer', status: 'Bewertung ohne Auftrag', quelle: 'Website-Bewertung', tags: [], gwg: 'offen', werbung: true, einwilligung: { datum: vor(200), quelle: 'Bewertungstermin', wortlaut: 'Infos zum Immobilienmarkt per Mail und Post' }, letzterKontakt: vor(40), ...c });
  s.wiedervorlage ||= [
    { id: 'wv1', contactId: 'c19', objektArt: 'Einfamilienhaus', strasse: 'Lindenweg 7', plz: '24782', ort: 'Büdelsdorf', lat: 54.3180, lng: 9.6760, einwertung: { datum: vor(400), wert: 310000, art: 'Online-Bewertung mit Rückruf' }, grund: 'Haus zu groß seit die Kinder aus dem Haus sind', postkarten: [{ stufe: 3, datum: vor(308) }, { stufe: 6, datum: vor(217) }], status: 'offen', erledigt: [] },
    { id: 'wv2', contactId: 'ck1', objektArt: 'Einfamilienhaus', strasse: 'Möwenstieg 12', plz: '24340', ort: 'Eckernförde', lat: 54.4660, lng: 9.8420, einwertung: { datum: vor(84), wert: 465000, art: 'Vor-Ort-Termin' }, grund: 'Elternhaus, Geschwister noch uneinig', postkarten: [], status: 'offen', erledigt: [] },
    { id: 'wv3', contactId: 'ck2', objektArt: 'Doppelhaushälfte', strasse: 'Am Kanalufer 3', plz: '24768', ort: 'Rendsburg', lat: 54.3010, lng: 9.6620, einwertung: { datum: vor(176), wert: 289000, art: 'Vor-Ort-Termin' }, grund: 'wollen verkleinern, wenn die Tochter auszieht', postkarten: [{ stufe: 3, datum: vor(85) }], status: 'offen', erledigt: [] },
    { id: 'wv4', contactId: 'ck3', objektArt: 'Etagenwohnung', strasse: 'Holtenauer Straße 140', plz: '24105', ort: 'Kiel', lat: 54.3380, lng: 10.1320, einwertung: { datum: vor(41), wert: 238000, art: 'Vor-Ort-Termin' }, grund: 'vermietete Wohnung, Steuerfrage offen', postkarten: [], status: 'offen', erledigt: [] },
    { id: 'wv5', contactId: 'ck4', objektArt: 'Einfamilienhaus', strasse: 'Kirchweg 21', plz: '24214', ort: 'Gettorf', lat: 54.4060, lng: 9.9760, einwertung: { datum: vor(358), wert: 398000, art: 'Vor-Ort-Termin' }, grund: 'Haus nach dem Tod des Mannes zu groß', postkarten: [{ stufe: 3, datum: vor(265) }, { stufe: 6, datum: vor(176) }], status: 'offen', erledigt: [] }
  ];

  // Suchkunden für den Sammelversand: einer mit Einwilligung, einer ohne Nachweis, einer hat widerrufen
  const such = [
    { id: 'ck5', name: 'Kirsten Wendt', anrede: 'Frau', naehe: 'neu', ort: 'Kiel', phones: ['+49 431 0000085'], mails: ['wendt@beispiel.example'], einwilligung: { datum: vor(60), quelle: 'Website', wortlaut: 'Passende Immobilienangebote per E-Mail' } },
    { id: 'ck6', name: 'Lars Ebeling', anrede: 'Herr', naehe: 'neu', ort: 'Eckernförde', phones: ['+49 151 00000086'], mails: ['ebeling@beispiel.example'], einwilligung: null },
    { id: 'ck7', name: 'Frauke Mommsen', anrede: 'Frau', naehe: 'bekannt', ort: 'Eckernförde', phones: ['+49 4351 000087'], mails: ['mommsen@beispiel.example'], einwilligung: { datum: vor(300), quelle: 'Besichtigung', wortlaut: 'Infos zu passenden Immobilien per Mail und WhatsApp', widerruf: vor(12) } }
  ];
  for (const c of such) if (!kontakt(c.id)) s.contacts.push({ typ: 'Suchkunde', status: 'Suchprofil', quelle: 'Website', tags: [], gwg: 'offen', werbung: true, letzterKontakt: vor(30), notizen: '', ...c });
  for (const [i, cid] of ['ck5', 'ck6', 'ck7'].entries()) if (!s.suchprofile.some((p) => p.contactId === cid)) s.suchprofile.push({ id: 'sk' + (i + 1), contactId: cid, arten: ['Einfamilienhaus', 'Doppelhaushälfte'], orte: ['Eckernförde', 'Kiel'], preisMax: 600000, wfMin: 120, zimmerMin: 4, aktiv: true });

  s.komm = KOMM_VERSION;
  return s;
}
