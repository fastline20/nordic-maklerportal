// Musterdaten. Alle Namen, Nummern und Adressen sind erfunden.
import { OBJEKT_1047, VERGLEICHE, MARKT } from './lib/markt.js';
import { RESIDUAL_1045 } from './lib/wert.js';

const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const heute = () => iso(new Date());
export const addTage = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
export const montag = (s) => { const d = new Date(s + 'T12:00:00'); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return iso(d); };

export function seed() {
  const h = heute();
  const mo = montag(h);
  const t = (n) => addTage(mo, n);
  const L = (zeit, who, text) => ({ t: zeit, who, text });

  const contacts = [
    { id: 'c1', name: 'Sabine Möller', typ: 'Interessent', status: 'Besichtigung', phones: ['+49 431 0000001'], mails: ['moeller@beispiel.example'], ort: 'Kiel', quelle: 'Website', tags: ['Familie', 'Finanzierung bestätigt'], gwg: 'offen', werbung: true, notizen: 'Verkauft vorher ihre Wohnung in Kiel.', geburtstag: '' },
    { id: 'c2', name: 'Jens Petersen', typ: 'Interessent', status: 'Termin bestätigt', phones: ['+49 431 0000002'], mails: ['petersen@beispiel.example'], ort: 'Hamburg', quelle: 'ImmoScout24', tags: ['Kapitalanleger'], gwg: 'offen', werbung: true, notizen: '' },
    { id: 'c3', name: 'Uwe Jansen', typ: 'Eigentümer', status: 'Akquise', phones: ['+49 4331 000003'], mails: ['jansen@beispiel.example'], ort: 'Rendsburg', quelle: 'Empfehlung', tags: ['Erbe', 'Verkauf bis Januar'], gwg: 'geprüft', werbung: true, notizen: 'Vormittags erreichbar.' },
    { id: 'c4', name: 'T. Karstens', typ: 'Interessent', status: 'Exposé', phones: ['+49 151 00000004'], mails: ['karstens@beispiel.example'], ort: '', quelle: 'ImmoScout24', tags: ['neu'], gwg: 'offen', werbung: true, notizen: '' },
    { id: 'c5', name: 'Dr. Lena Hansen', typ: 'Suchkunde', status: 'Followup fällig', phones: ['+49 431 0000005'], mails: ['hansen@beispiel.example'], ort: 'Kiel', quelle: 'Website', tags: ['flexibel'], gwg: 'offen', werbung: true, notizen: '' },
    { id: 'c6', name: 'Notariat Kiel', typ: 'Partner', status: 'Partner', phones: ['+49 431 0000020'], mails: ['notar@beispiel.example'], ort: 'Kiel', quelle: '', tags: ['Notar'], gwg: '–', werbung: false, notizen: '' },
    { id: 'c7', name: 'Energieberatung Zabel', typ: 'Partner', status: 'Partner', phones: ['+49 4331 0000030'], mails: ['info@zabel-energie.example'], ort: 'Rendsburg', quelle: '', tags: ['Energieausweise'], gwg: '–', werbung: false, notizen: '' },
    { id: 'c8', name: 'Henrik Lund', typ: 'Eigentümer', status: 'Vermarktung', phones: ['+49 4351 000008'], mails: ['lund@beispiel.example'], ort: 'Eckernförde', quelle: 'Empfehlung', tags: [], gwg: 'geprüft', werbung: true, notizen: '' },
    { id: 'c9', name: 'Maren Lund', typ: 'Eigentümer', status: 'Vermarktung', phones: ['+49 152 00000018'], mails: [], ort: 'Eckernförde', quelle: 'Empfehlung', tags: ['neue Nummer seit Dezember'], gwg: 'geprüft', werbung: true, notizen: '' },
    { id: 'c10', name: 'Anke Holm', typ: 'Eigentümer', status: 'Akquise', phones: ['+49 4346 000010'], mails: ['anke.holm@beispiel.example'], ort: 'Gettorf', quelle: 'Empfehlung', tags: ['Sprecherin Erben'], gwg: 'geprüft', werbung: true, notizen: 'Abends erreichbar.' },
    { id: 'c11', name: 'Jörg Holm', typ: 'Eigentümer', status: 'Akquise', phones: [], mails: ['j.holm@beispiel.example'], ort: 'München', quelle: '', tags: ['nur Mail'], gwg: 'offen', werbung: true, notizen: '' },
    { id: 'c12', name: 'Svenja Kühl', typ: 'Eigentümer', status: 'Aufbereitung', phones: ['+49 160 0000012'], mails: ['s.kuehl@beispiel.example'], ort: 'Kiel', quelle: 'Website', tags: ['Vorsorgevollmacht'], gwg: 'geprüft', werbung: true, notizen: 'Handelt für ihre Mutter Ines Kühl.' },
    { id: 'c13', name: 'Ehepaar Brandt', typ: 'Suchkunde', status: 'Exposé geöffnet', phones: ['+49 431 0000013'], mails: ['brandt@beispiel.example'], ort: 'Kiel', quelle: 'Website', tags: [], gwg: 'offen', werbung: true, notizen: '' },
    { id: 'c14', name: 'Dr. Klein Finanzberatung', typ: 'Partner', status: 'Partner', phones: ['+49 431 0000040'], mails: ['berater@drklein.example'], ort: 'Kiel', quelle: '', tags: ['Finanzierung'], gwg: '–', werbung: false, notizen: '' },
    { id: 'c15', name: 'Fastline Team Foto', typ: 'Partner', status: 'Partner', phones: ['+49 431 0000010'], mails: ['foto@fastline.example'], ort: 'Kiel', quelle: '', tags: ['Foto, Video, Drohne'], gwg: '–', werbung: false, notizen: '' },
    { id: 'c16', name: 'Familie Ohm', typ: 'Käufer', status: 'Notar', phones: ['+49 4331 000016'], mails: ['ohm@beispiel.example'], ort: 'Rendsburg', quelle: 'ImmoScout24', tags: [], gwg: 'geprüft', werbung: true, notizen: '' },
    { id: 'c17', name: 'Herr Voss', typ: 'Eigentümer', status: 'Besichtigung', phones: ['+49 431 0000017'], mails: ['voss@beispiel.example'], ort: 'Kiel', quelle: 'Website', tags: [], gwg: 'geprüft', werbung: true, notizen: '' },
    { id: 'c18', name: 'Hausverwaltung Nord', typ: 'Partner', status: 'Partner', phones: ['+49 431 0000050'], mails: ['info@hv-nord.example'], ort: 'Kiel', quelle: '', tags: ['WEG'], gwg: '–', werbung: false, notizen: '' }
  ];

  const parties = [
    { id: 'p1', name: 'Familie Lund', typ: 'Ehepaar', regel: 'Entscheidungen, Preisänderungen und Berichte an beide. Was einer schreibt, steht im gemeinsamen Verlauf.', members: [{ contactId: 'c8', anteil: '50 %', sprecher: false, unterschrift: true }, { contactId: 'c9', anteil: '50 %', sprecher: false, unterschrift: true }] },
    { id: 'p2', name: 'Erbengemeinschaft Holm', typ: 'Erbengemeinschaft', regel: 'Verkauf nur mit allen drei Erben. Nachrichten an die Sprecherin, Zusammenfassungen an alle. Erbschein liegt vor, Grundbuchberichtigung beantragt.', members: [{ contactId: 'c10', anteil: '1/3', sprecher: true, unterschrift: true }, { contactId: 'c11', anteil: '1/3', sprecher: false, unterschrift: true }, { contactId: 'c3', anteil: '1/3', sprecher: false, unterschrift: true }] }
  ];

  const objects = [
    { id: 'NI-1042', titel: 'Einfamilienhaus mit Ostseeblick', ort: 'Eckernförde', adresse: '[Straße Hausnr.], 24340 Eckernförde', art: 'Einfamilienhaus', status: 'Vermarktung', wf: 142, zimmer: 5, grund: 620, baujahr: 1985, preis: 549000, provision: '3,57 % inkl. USt', energie: 'Bedarfsausweis liegt vor', beschreibung: 'Helles Einfamilienhaus mit fünf Zimmern, Südgarten und Blick auf die Ostsee aus dem Obergeschoss. Der Strand ist fünf Gehminuten entfernt.', portals: { is24: true, iw: true, web: true, social: true }, views: 1730, anfragen: 11, besichtigungen: 9, seit: addTage(h, -22), lat: 54.4693, lng: 9.8380,
      beteiligte: [{ ref: 'p1', rolle: 'Eigentümer', rechte: 'je 50 %', kanal: 'Berichte an beide' }, { ref: 'c1', rolle: 'Kaufinteressentin', rechte: 'Reservierung angefragt', kanal: 'WhatsApp' }, { ref: 'c14', rolle: 'Partner Finanzierung', rechte: 'nur Status', kanal: 'Telefon' }],
      deps: [{ id: 'd1', art: 'Kette', text: 'Familie Möller kauft nur, wenn ihre Wohnung in Kiel vorher verkauft ist.', status: 'offen' }] },
    { id: 'NI-1038', titel: 'Altbauwohnung am Düsternbrooker Weg', ort: 'Kiel', adresse: '[Straße Hausnr.], 24105 Kiel', art: 'Etagenwohnung', status: 'Besichtigung', wf: 96, zimmer: 3, grund: 0, baujahr: 1908, preis: 429000, provision: '3,57 % inkl. USt', energie: 'Verbrauchsausweis liegt vor', beschreibung: 'Altbau mit Stuck und Dielen, Balkon zum Hof.', portals: { is24: true, web: true }, views: 980, anfragen: 6, besichtigungen: 4, seit: addTage(h, -35), lat: 54.3330, lng: 10.1530,
      beteiligte: [{ ref: 'c17', rolle: 'Eigentümer', rechte: '100 %', kanal: 'Mail' }, { ref: 'c18', rolle: 'Hausverwaltung', rechte: 'Unterlagen', kanal: 'Mail' }], deps: [] },
    { id: 'NI-1049', titel: 'Reihenhaus in Borby', ort: 'Eckernförde', adresse: '[Straße Hausnr.], 24340 Eckernförde', art: 'Reihenmittelhaus', status: 'Aufbereitung', wf: 118, zimmer: 4, grund: 280, baujahr: 1972, preis: 389000, provision: '3,57 % inkl. USt', energie: 'fehlt', beschreibung: 'Reihenmittelhaus in ruhiger Lage, vermietet.', portals: {}, views: 0, anfragen: 0, besichtigungen: 0, seit: addTage(h, -4), lat: 54.4740, lng: 9.8300,
      beteiligte: [{ ref: 'c12', rolle: 'Bevollmächtigte', rechte: 'Vorsorgevollmacht für Ines Kühl', kanal: 'Mail und WhatsApp' }], deps: [{ id: 'd2', art: 'Bedingung', text: 'Notartermin erst, wenn der Einzugstermin im betreuten Wohnen feststeht.', status: 'offen' }] },
    { id: 'NI-1031', titel: 'Reihenhaus am Kanal', ort: 'Rendsburg', adresse: '[Straße Hausnr.], 24768 Rendsburg', art: 'Reihenendhaus', status: 'Notar', wf: 118, zimmer: 4, grund: 240, baujahr: 1994, preis: 315000, provision: '3,57 % inkl. USt', energie: 'fehlt, Anfrage an Zabel', beschreibung: 'Reihenendhaus mit Blick auf den Kanal.', portals: {}, views: 2210, anfragen: 14, besichtigungen: 8, seit: addTage(h, -80), lat: 54.3040, lng: 9.6550,
      beteiligte: [{ ref: 'c16', rolle: 'Käufer', rechte: 'Reservierung', kanal: 'WhatsApp' }, { ref: 'c6', rolle: 'Notar', rechte: 'Datenraum', kanal: 'Mail' }], deps: [{ id: 'd3', art: 'Bedingung', text: 'Löschungsbewilligung der Bank für die alte Grundschuld fehlt.', status: 'offen' }] },
    { id: 'NI-1045', titel: 'Baugrundstück Feldweg', ort: 'Gettorf', adresse: '[Straße], 24214 Gettorf', art: 'Grundstück', status: 'Aufbereitung', wf: 0, zimmer: 0, grund: 780, baujahr: 0, preis: 0, provision: '3,57 % inkl. USt', energie: 'nicht nötig', beschreibung: 'Baugrundstück am Ortsrand, B-Plan GRZ 0,3, GFZ 0,4.', portals: {}, views: 0, anfragen: 0, besichtigungen: 0, seit: addTage(h, -10), lat: 54.4080, lng: 9.9800,
      beteiligte: [{ ref: 'p2', rolle: 'Eigentümer', rechte: 'je 1/3, alle müssen zustimmen', kanal: 'Sprecherin Anke Holm' }, { ref: 'c15', rolle: 'Partner Foto', rechte: 'Medien', kanal: 'Mail' }], deps: [{ id: 'd4', art: 'Bedingung', text: 'Vermarktung startet, wenn alle drei Erben den Maklervertrag unterschrieben haben.', status: '2 von 3' }] },
    { id: 'NI-1047', titel: 'Doppelhaushälfte', ort: 'Rendsburg', adresse: '[Straße Hausnr.], 24768 Rendsburg', art: 'Doppelhaushälfte', status: 'Akquise', wf: 124, zimmer: 4, grund: 410, baujahr: 1998, preis: 0, provision: '3,57 % inkl. USt', energie: 'unbekannt', beschreibung: 'Gepflegte Doppelhaushälfte mit Garten und Garage.', portals: {}, views: 0, anfragen: 0, besichtigungen: 0, seit: addTage(h, -2), lat: OBJEKT_1047.lat, lng: OBJEKT_1047.lng,
      beteiligte: [{ ref: 'c3', rolle: 'Eigentümer', rechte: '100 %', kanal: 'Telefon vormittags' }], deps: [{ id: 'd5', art: 'Querverbindung', text: 'Herr Jansen ist auch Miterbe von NI-1045 Gettorf.', status: 'aktiv' }] }
  ];

  const phasen = ['Akquise und Bewertung', 'Unterlagen und Aufbereitung', 'Exposé und Vermarktung', 'Besichtigungen', 'Verhandlung und Reservierung', 'Notar und Kaufvertrag', 'Übergabe und Nachbetreuung'];
  const deals = [
    { id: 'v1', objektId: 'NI-1047', titel: 'Doppelhaushälfte Rendsburg', art: 'Verkauf', phase: 0, start: addTage(h, -2), ziel: addTage(h, 70) },
    { id: 'v2', objektId: 'NI-1042', titel: 'Einfamilienhaus Eckernförde', art: 'Verkauf', phase: 2, start: addTage(h, -40), ziel: addTage(h, 45) },
    { id: 'v3', objektId: 'NI-1031', titel: 'Reihenhaus Rendsburg', art: 'Verkauf', phase: 5, start: addTage(h, -100), ziel: addTage(h, 10) },
    { id: 'v4', objektId: 'NI-1045', titel: 'Baugrundstück Gettorf', art: 'Verkauf', phase: 1, start: addTage(h, -10), ziel: addTage(h, 90) },
    { id: 'v5', objektId: 'NI-1038', titel: 'Altbauwohnung Kiel', art: 'Verkauf', phase: 3, start: addTage(h, -50), ziel: addTage(h, 30) },
    { id: 'v6', objektId: 'NI-1049', titel: 'Reihenhaus Borby', art: 'Verkauf', phase: 1, start: addTage(h, -4), ziel: addTage(h, 100) }
  ];

  const tasks = [
    { id: 't1', titel: 'Bauunterlagen NI-1047 beim Bauamt anfragen', typ: 'bauamt', vorgangId: 'v1', objektId: 'NI-1047', contactId: 'c3', faellig: h, quelle: 'Vorgang', erledigt: false, ki: 'Bauunterlagen beim Bauamt',
      schritte: [{ l: 'Zuständiges Bauamt nach Adresse ermitteln', d: true, who: 'Assistentin' }, { l: 'Flurstück und Eigentümer aus PropStack übernehmen', d: true, who: 'Assistentin' }, { l: 'Unterlagenliste zusammenstellen', d: true, who: 'Assistentin' }, { l: 'Vollmacht des Eigentümers anhängen', d: true, who: 'Assistentin' }, { l: 'Adresse und Unterlagen gegenprüfen', d: false }, { l: 'Anfrage senden', d: false }, { l: 'Wiedervorlage nach 10 Tagen', d: false }],
      unterlagen: [['Baugenehmigung mit Bauschein', true], ['Genehmigte Bauzeichnungen', true], ['Baubeschreibung', true], ['Wohnflächenberechnung', true], ['Lageplan', true], ['Schlussabnahme', true], ['Statik', false]],
      recherche: 'Grundstück liegt im Kreis Rendsburg-Eckernförde. Zuständig: Untere Bauaufsicht des Kreises, Kaiserstraße 8, 24768 Rendsburg (gegenprüfen).',
      mail: { an: 'bauaufsicht@kreis-rd-eck.example', betreff: 'Akteneinsicht Bauakte, Gemarkung [Gemarkung], Flurstück [Nr.]', text: 'Sehr geehrte Damen und Herren,\n\nim Auftrag des Eigentümers Herrn Uwe Jansen bitte ich um Kopien aus der Bauakte für das Grundstück [Straße Hausnr.], 24768 Rendsburg.\n\nDie Vollmacht liegt bei. Die Gebühren übernehme ich.\n\nMit freundlichen Grüßen\nNele, Nordic Immobilien GmbH', gesendet: false },
      log: [L('gestern 18:02', 'Automatik', 'Aufgabe angelegt: Phase Akquise gestartet'), L('heute 03:14', 'Assistentin', 'Recherche: zuständig ist die Untere Bauaufsicht des Kreises'), L('heute 03:16', 'Assistentin', 'Anfrage-Entwurf mit 6 Unterlagen erstellt')] },
    { id: 't2', titel: 'Grundrisse NI-1045 nach Shooting anfordern', typ: 'mail', vorgangId: 'v4', objektId: 'NI-1045', contactId: 'c15', faellig: t(4), quelle: 'Vorgang', erledigt: false, ki: 'Partner-Anfrage',
      schritte: [{ l: 'Shooting-Termin bestätigt', d: true, who: 'Assistentin' }, { l: 'Anfrage an Fastline vorbereiten', d: true, who: 'Assistentin' }, { l: 'Anfrage senden oder anrufen', d: false }, { l: 'Grundrisse prüfen und ins Objekt laden', d: false }],
      mail: { an: 'foto@fastline.example', betreff: 'Lageplan und Drohnenbilder NI-1045', text: 'Hallo Fastline-Team,\n\nnach dem Shooting brauche ich für das Grundstück in Gettorf den Lageplan als PDF und die Drohnenbilder in Webgröße, bis Mittwoch.\n\nDanke und viele Grüße\nNele', gesendet: false },
      call: { nummer: '+49 431 0000010', leitfaden: '1. Liefertermin klären\n2. Format PDF und PNG\n3. Direkt ins Objekt hochladen' },
      log: [L('Mo 09:30', 'Automatik', 'Aufgabe angelegt: Shooting im Kalender')] },
    { id: 't3', titel: 'Rückruf Uwe Jansen wegen Bewertung', typ: 'call', vorgangId: 'v1', objektId: 'NI-1047', contactId: 'c3', faellig: h, quelle: 'Assistentin', erledigt: false, ki: 'Gesprächsleitfaden und Transkript',
      schritte: [{ l: 'Bewertungsunterlagen bereitlegen', d: true, who: 'Assistentin' }, { l: 'Anrufen', d: false }, { l: 'Ergebnis festhalten', d: false }],
      call: { nummer: '+49 4331 000003', leitfaden: '1. Termin bestätigen\n2. Ausweis für GwG mitbringen lassen\n3. Modernisierungen seit 2010 erfragen' },
      log: [L('heute 07:42', 'Assistentin', 'Aus Sprachnachricht angelegt')] },
    { id: 't4', titel: 'Energieausweis NI-1031 bei Zabel anfragen', typ: 'mail', vorgangId: 'v3', objektId: 'NI-1031', contactId: 'c7', faellig: h, quelle: 'Vorgang', erledigt: false, ki: 'Energieausweis bei Zabel',
      schritte: [{ l: 'Objektdaten und Grundrisse zusammenstellen', d: true, who: 'Assistentin' }, { l: 'Anfrage senden', d: false }, { l: 'Begehung eintragen', d: false }],
      mail: { an: 'info@zabel-energie.example', betreff: 'Energieausweis Reihenhaus Rendsburg (NI-1031)', text: 'Hallo Herr Zabel,\n\nfür ein Reihenhaus in Rendsburg (118 m², Gas-Brennwert) brauche ich einen Bedarfsausweis. Passt Ihnen eine Begehung in der ersten Januarwoche?\n\nViele Grüße\nNele', gesendet: false },
      log: [L('Do 11:00', 'Automatik', 'Energieausweis fehlt beim Wechsel in Phase Notar')] },
    { id: 't5', titel: 'Kaufvertragsentwurf Rendsburg prüfen', typ: 'pruefen', vorgangId: 'v3', objektId: 'NI-1031', contactId: 'c6', faellig: t(3), quelle: 'Nele', erledigt: false, ki: 'Notarvorbereitung',
      schritte: [{ l: 'Entwurf gegen Reservierung prüfen', d: true, who: 'Assistentin' }, { l: 'Abweichungen klären', d: false }, { l: 'Rückmeldung an Notariat', d: false }],
      pruefpunkte: [['Kaufpreis 315.000 € wie reserviert', true], ['Übergabe 15.03. (Entwurf: 01.04.)', false], ['Maklerklausel fehlt', false], ['Energieausweis als Anlage', true]],
      log: [L('Di 16:20', 'Nele', 'Aus Mail des Notariats angelegt')] },
    { id: 't6', titel: 'Rückmeldungen nach Sammelbesichtigung auswerten', typ: 'allgemein', vorgangId: 'v2', objektId: 'NI-1042', contactId: null, faellig: t(3), quelle: 'Vorgang', erledigt: false, ki: '',
      schritte: [{ l: 'Rückmeldelinks verschicken', d: false, who: 'Automatik' }, { l: 'Antworten sammeln', d: false }, { l: 'Favoriten an Familie Lund melden', d: false }], log: [L('heute 06:00', 'Automatik', 'Aufgabe angelegt')] },
    { id: 't7', titel: 'Schlüssel NI-1038 beim Hausmeister holen', typ: 'allgemein', vorgangId: 'v5', objektId: 'NI-1038', contactId: null, faellig: addTage(h, -1), quelle: 'Assistentin', erledigt: true, ki: '', schritte: [{ l: 'Abholen', d: true }], log: [L('gestern 15:30', 'Nele', 'Erledigt')] }
  ];

  const ev = (id, tag, start, dauer, typ, titel, objektId, mit, ort, vorbereitung) => ({ id, tag, start, dauer, typ, titel, objektId, mit, ort, vorbereitung, status: 'bestätigt', erinnert: false });
  const events = [
    ev('e1', t(0), '09:00', 60, 'Notar', 'Notar Rendsburg', 'NI-1031', 'Familie Ohm', 'Notariat Kiel', 'Kaufvertragsentwurf mit 2 Abweichungen, Ausweise geprüft (GwG).'),
    ev('e2', t(0), '16:00', 60, 'Akquise', 'Akquise Gettorf', 'NI-1045', 'Anke Holm, Jörg Holm per Video', 'Gettorf', 'Erbschein liegt vor; alle drei Erben müssen zustimmen.'),
    ev('e3', t(1), '10:00', 120, 'Intern', 'Bürozeit', '', 'Nele', 'Büro Kiel', '4 Rückrufe gebündelt.'),
    ev('e4', t(1), '14:00', 60, 'Partner', 'Fastline Abstimmung', 'NI-1045', 'Fastline Team Foto', 'Video', 'Shot-Liste angehängt.'),
    ev('e5', t(2), '10:00', 45, 'Besichtigung', 'Besichtigung Düsternbrook', 'NI-1038', 'Jens Petersen', 'Kiel', 'Teilungserklärung im Datenraum, Mietrendite vorbereitet.'),
    ev('e6', t(2), '13:30', 90, 'Bewertung', 'Bewertung Rendsburg', 'NI-1047', 'Uwe Jansen', 'Rendsburg', 'Bodenrichtwert, Vergleichsobjekte, Ausweis und Heizungsrechnung mitbringen lassen.'),
    ev('e7', t(2), '16:00', 100, 'Besichtigung', 'Sammelbesichtigung Eckernförde', 'NI-1042', 'Möller, Brandt, Karstens, Hansen', 'Eckernförde', '4 bestätigt, 1 offen.'),
    ev('e8', t(3), '11:00', 30, 'Partner', 'Telefon Dr. Klein', 'NI-1042', 'Dr. Klein Finanzberatung', 'Telefon', 'Zwischenfinanzierung Möller.'),
    ev('e9', t(4), '09:00', 120, 'Partner', 'Shooting NI-1045', 'NI-1045', 'Fastline Team Foto', 'Gettorf', 'Drohne, Lageplan, 12 Bilder.'),
    ev('e10', t(4), '15:00', 30, 'Intern', 'Wochenbericht Lund', 'NI-1042', 'Henrik und Maren Lund', 'Büro', 'Bericht an beide Eigentümer.')
  ];

  const threads = [
    { id: 'th1', contactId: 'c1', ordner: 'Posteingang', ungelesen: true, objektId: 'NI-1042', nachrichten: [
      { id: 'n1', kanal: 'Mail', dir: 'out', zeit: 'Mo 10:05', text: 'Exposé NI-1042 gesendet (Anfragenmanager).' },
      { id: 'n2', kanal: 'Telefon', dir: 'call', zeit: 'Di 17:20 · 2:10 Min.', text: 'Rückruf zu Garten und Schulweg.', zeilen: [['Möller', 'Wie weit ist die Grundschule?'], ['Nele', 'Etwa 700 Meter, zu Fuß zehn Minuten.']] },
      { id: 'n3', kanal: 'Mail', dir: 'in', zeit: 'gestern 17:02', text: 'Von Dr. Klein in Kopie: Die Finanzierung ist bestätigt, unter der Bedingung, dass die Wohnung in Kiel verkauft wird.', dateien: ['f6'] },
      { id: 'n4', kanal: 'WhatsApp', dir: 'in', zeit: 'heute 08:12', text: 'Guten Morgen! Ist das Haus in Eckernförde noch zu haben? Wir würden gern heute noch einmal kommen.' }] },
    { id: 'th2', contactId: 'c4', ordner: 'Posteingang', ungelesen: true, objektId: 'NI-1042', nachrichten: [
      { id: 'n5', kanal: 'Mail', dir: 'in', zeit: 'heute 07:55', text: 'Guten Tag, ich interessiere mich für das Einfamilienhaus in Eckernförde. Ist eine Besichtigung möglich?' },
      { id: 'n6', kanal: 'System', dir: 'sys', zeit: 'heute 07:55', text: 'Anfragenmanager: Kontakt angelegt, Exposé mit Widerrufsbelehrung gesendet.' }] },
    { id: 'th3', contactId: 'c3', ordner: 'Posteingang', ungelesen: false, objektId: 'NI-1047', nachrichten: [
      { id: 'n7', kanal: 'Telefon', dir: 'call', zeit: 'Mo 11:02 · 6:30 Min.', text: 'Erstgespräch: Doppelhaushälfte von 1998, geerbt, Verkauf bis Januar.', zeilen: [['Jansen', 'Ich habe das Haus von meiner Mutter geerbt.'], ['Nele', 'Dann schaue ich mir das am Mittwoch an.']] },
      { id: 'n8', kanal: 'WhatsApp', dir: 'in', zeit: 'heute 08:40', text: 'Hier schon mal der Ausweis und die Rechnung von der Heizung.', dateien: ['f2', 'f3'] },
      { id: 'n9', kanal: 'System', dir: 'sys', zeit: 'heute 08:41', text: '2 Anhänge abgelegt; Ausweis als sensibel markiert.' }] },
    { id: 'th4', contactId: 'c6', ordner: 'Posteingang', ungelesen: false, objektId: 'NI-1031', nachrichten: [
      { id: 'n10', kanal: 'Mail', dir: 'in', zeit: 'Di 16:18', text: 'Anbei der Entwurf des Kaufvertrags zur Durchsicht. Termin wie besprochen am Montag, 09:00.', dateien: ['f1'] }] },
    { id: 'th5', contactId: 'c9', ordner: 'Posteingang', ungelesen: true, objektId: 'NI-1042', nachrichten: [
      { id: 'n11', kanal: 'WhatsApp', dir: 'in', zeit: 'heute 07:20', text: 'Guten Morgen Nele, hier ist Maren Lund mit meiner neuen Nummer. Können wir nach der Besichtigung den Preis besprechen?' },
      { id: 'n12', kanal: 'System', dir: 'sys', zeit: 'heute 07:20', text: 'Neue Nummer zugeordnet: Maren Lund, Familie Lund (Eigentümer NI-1042). Henrik Lund sieht den Verlauf mit.' }] },
    { id: 'th6', contactId: null, nummer: '+49 160 0000099', ordner: 'Nicht zugeordnet', ungelesen: true, nachrichten: [
      { id: 'n13', kanal: 'WhatsApp', dir: 'in', zeit: 'heute 06:40', text: 'Moin, haben Sie auch Wohnungen in Kiel? 3 Zimmer, Balkon, bis 400.000.' }] }
  ];

  const files = [
    { id: 'f1', name: 'Entwurf_KV_Rendsburg.pdf', typ: 'Kaufvertrag', groesse: 421888, sensibel: false, links: [['kontakt', 'c6'], ['objekt', 'NI-1031'], ['vorgang', 'v3']], quelle: 'Mail-Anhang vom Notariat Kiel', freigabe: 'Datenraum NI-1031', frist: '6 Jahre (Geschäftsbrief)', ki: true, erstellt: addTage(h, -1), protokoll: ['abgelegt aus Mail', 'Assistentin: 4 Prüfpunkte gelesen'] },
    { id: 'f2', name: 'Personalausweis_Jansen.pdf', typ: 'Ausweis (GwG)', groesse: 1153433, sensibel: true, links: [['kontakt', 'c3'], ['objekt', 'NI-1047']], quelle: 'WhatsApp von Uwe Jansen', freigabe: 'nur Nele', frist: '5 Jahre nach Ende der Geschäftsbeziehung (GwG § 8)', ki: false, erstellt: h, protokoll: ['abgelegt aus WhatsApp', 'als sensibel markiert'] },
    { id: 'f3', name: 'Rechnung_Heizung_2019.pdf', typ: 'Modernisierung', groesse: 225280, sensibel: false, links: [['kontakt', 'c3'], ['objekt', 'NI-1047']], quelle: 'WhatsApp von Uwe Jansen', freigabe: 'intern', frist: 'mit dem Objekt', ki: true, erstellt: h, protokoll: ['abgelegt aus WhatsApp', 'Wertermittlung: Heizung 2019 übernommen'] },
    { id: 'f4', name: 'Erbschein_Holm.pdf', typ: 'Erbschein', groesse: 655360, sensibel: true, links: [['kontakt', 'c10'], ['kontakt', 'c11'], ['kontakt', 'c3'], ['objekt', 'NI-1045']], quelle: 'Mail von Anke Holm', freigabe: 'nur Nele und Notar', frist: '6 Jahre', ki: false, erstellt: addTage(h, -30), protokoll: ['abgelegt aus Mail'] },
    { id: 'f5', name: 'Vollmacht_Erben_Holm.pdf', typ: 'Vollmacht', groesse: 317440, sensibel: false, links: [['objekt', 'NI-1045'], ['kontakt', 'c10']], quelle: 'Scan', freigabe: 'intern', frist: '6 Jahre', ki: true, erstellt: addTage(h, -12), protokoll: ['Handy-Scan'] },
    { id: 'f6', name: 'Finanzierungsbestaetigung_Moeller.pdf', typ: 'Finanzierung', groesse: 184320, sensibel: true, links: [['kontakt', 'c1'], ['objekt', 'NI-1042'], ['kontakt', 'c14']], quelle: 'Mail von Dr. Klein', freigabe: 'nur Nele', frist: '6 Jahre', ki: false, erstellt: addTage(h, -1), protokoll: ['abgelegt aus Mail'] },
    { id: 'f7', name: 'Energieausweis_NI-1042.pdf', typ: 'Energieausweis', groesse: 911360, sensibel: false, links: [['objekt', 'NI-1042'], ['kontakt', 'c8']], quelle: 'Upload Nele', freigabe: 'öffentlich im Exposé', frist: 'mit dem Objekt', ki: true, erstellt: addTage(h, -26), protokoll: ['Upload'] },
    { id: 'f8', name: 'Teilungserklaerung_Duesternbrook.pdf', typ: 'Teilungserklärung', groesse: 3565158, sensibel: false, links: [['objekt', 'NI-1038'], ['kontakt', 'c18']], quelle: 'Antwort der Hausverwaltung', freigabe: 'Datenraum NI-1038', frist: 'mit dem Objekt', ki: true, erstellt: addTage(h, -7), protokoll: ['abgelegt aus Mail'] }
  ];

  const suchprofile = [
    { id: 's1', contactId: 'c1', arten: ['Einfamilienhaus', 'Doppelhaushälfte'], orte: ['Eckernförde', 'Kiel'], preisMax: 560000, wfMin: 120, zimmerMin: 4, aktiv: true },
    { id: 's2', contactId: 'c13', arten: ['Einfamilienhaus', 'Reihenmittelhaus', 'Reihenendhaus'], orte: ['Eckernförde'], preisMax: 420000, wfMin: 100, zimmerMin: 4, aktiv: true },
    { id: 's3', contactId: 'c5', arten: ['Einfamilienhaus', 'Doppelhaushälfte'], orte: ['Rendsburg', 'Kiel'], preisMax: 380000, wfMin: 110, zimmerMin: 4, aktiv: true },
    { id: 's4', contactId: 'c2', arten: ['Etagenwohnung'], orte: ['Kiel'], preisMax: 450000, wfMin: 70, zimmerMin: 2, aktiv: true }
  ];

  const templates = [
    { id: 'tp1', name: 'Exposé senden', text: 'Guten Tag {name},\n\nvielen Dank für Ihr Interesse. Anbei das Exposé. Für eine Besichtigung wählen Sie hier einen Termin: [Buchungslink].\n\nViele Grüße\nNele' },
    { id: 'tp2', name: 'Besichtigung anbieten', text: 'Hallo {name}, für die Besichtigung habe ich folgende Zeiten frei: [Slots]. Passt Ihnen davon etwas? Viele Grüße, Nele' },
    { id: 'tp3', name: 'Absage freundlich', text: 'Guten Tag {name},\n\ndas Objekt ist inzwischen reserviert. Gern nehme ich Sie in meine Suchkartei auf, dann bekommen Sie neue Angebote zuerst.\n\nViele Grüße\nNele' },
    { id: 'tp4', name: 'Finanzierungs-Check anbieten', text: 'Hallo {name}, möchten Sie vorab Ihre Finanzierung prüfen lassen? Mein Partner Dr. Klein meldet sich gern bei Ihnen. Viele Grüße, Nele' }
  ];

  const autos = [
    { id: 'a1', name: 'Anfragenmanager', text: 'Portal-Anfrage: Kontakt und Deal anlegen, Exposé mit Widerrufsbelehrung senden, Antwortentwurf erstellen', an: true },
    { id: 'a2', name: 'Suchkunden-Abgleich', text: 'Neues Objekt oder Preisänderung: passende Suchkunden finden, Angebote als Entwurf', an: true },
    { id: 'a3', name: 'Besichtigung', text: 'Bestätigung, Erinnerung am Vortag, Rückmeldelink danach', an: true },
    { id: 'a4', name: 'Wochenbericht', text: 'Freitags Eigentümer-Report an alle Eigentümer einer Partei', an: true },
    { id: 'a5', name: 'Geburtstage', text: 'Glückwunsch als Entwurf am Morgen', an: false },
    { id: 'a6', name: 'Lücken-Check KI-Lösungen', text: 'Täglich 03:00: Vorgänge ohne KI-Lösung finden und Lösung entwerfen', an: true }
  ];

  const ki = {
    letzterLauf: 'heute 03:00',
    katalog: [
      ['Bauunterlagen beim Bauamt', 'findet das zuständige Bauamt, stellt Unterlagen zusammen, hängt die Vollmacht an', 6, 'aktiv'],
      ['Grundbuchauszug', 'Antrag beim Grundbuchamt mit Flurstück und Vollmacht', 4, 'aktiv'],
      ['Flurkarte beim Katasteramt', 'bestellt die Flurkarte beim LVermGeo SH', 4, 'aktiv'],
      ['Baulastenauskunft', 'fragt beim Kreis an und ordnet die Antwort zu', 3, 'aktiv'],
      ['Unterlagen bei der Hausverwaltung', 'Teilungserklärung, Protokolle, Wirtschaftsplan, Hausgeld', 2, 'aktiv'],
      ['Energieausweis bei Zabel', 'Objektdaten und Grundrisse, Terminvorschläge', 3, 'aktiv'],
      ['Notarvorbereitung', 'Daten für den Kaufvertrag, Prüfung des Entwurfs', 2, 'aktiv'],
      ['Exposé-Entwurf', 'Texte, Bildauswahl, Pflichtangaben, Portaltexte', 5, 'aktiv'],
      ['Wertermittlung', 'Marktdaten, Vergleichsobjekte, Verfahren, Bericht', 3, 'aktiv'],
      ['Absage an Interessenten', 'freundliche Absage mit Angebot für die Suchkartei', 11, 'aktiv'],
      ['Finanzierungsanfrage Dr. Klein', 'Eckdaten mit Einwilligung an Dr. Klein', 2, 'aktiv'],
      ['Erbengemeinschaft koordinieren', 'Nachrichten an alle Erben, Zustimmungen sammeln', 1, 'Test'],
      ['Übergabeprotokoll', 'Zählerstände, Schlüssel, Mängel per Sprache', 0, 'in Entwicklung']
    ].map(([name, text, genutzt, status], i) => ({ id: 'k' + i, name, text, genutzt, status })),
    luecken: [
      { id: 'g1', titel: 'Löschungsbewilligung bei der Bank anfordern', fund: '3-mal in 30 Tagen von Hand erledigt (NI-1031, NI-1022).', plan: '1. Grundschuld aus dem Grundbuchauszug lesen\n2. Bank aus den Partnern wählen\n3. Anfrage mit Vollmacht, Notar als Empfänger\n4. Wiedervorlage nach 10 Tagen', status: 'entworfen' },
      { id: 'g2', titel: 'Denkmalschutz-Auskunft einholen', fund: '3-mal in Notizen erwähnt, zuletzt NI-1038.', plan: '1. Adresse in der Denkmalliste SH prüfen\n2. Bei Treffer Anfrage an die untere Denkmalschutzbehörde\n3. Ergebnis am Objekt und im Exposé-Check', status: 'entworfen' }
    ],
    issues: [{ titel: 'KI-Lösung: Übergabeprotokoll', status: 'Pull Request offen' }, { titel: 'KI-Lösung: Flurkarte beim Katasteramt', status: 'live' }]
  };

  const bewertungen = { 'NI-1047': { ...OBJEKT_1047, typ: 'haus', stichtag: h, versionen: [], begruendung: '' }, 'NI-1045': { ...RESIDUAL_1045, typ: 'residual', id: 'NI-1045', titel: 'Baugrundstück Gettorf', region: 'Ost', lat: 54.4080, lng: 9.9800, stichtag: h, versionen: [], begruendung: '' } };

  return { version: 1, user: 'Nele', contacts, parties, objects, deals, phasen, tasks, events, threads, files, suchprofile, templates, autos, ki, bewertungen, vergleiche: VERGLEICHE, markt: structuredClone(MARKT),
    settings: { abwesend: false, bis: addTage(h, 17), text: 'Danke für Ihre Nachricht. Ich bin bis {bis} im Urlaub. In dringenden Fällen hilft Ihnen meine Assistentin weiter.', weiterleitung: 'nur Eigentümer' },
    chat: [{ from: 'bot', text: 'Guten Morgen, Nele. Die Bauamt-Anfrage für Rendsburg wartet auf dein Gegenprüfen.' }],
    aktivitaeten: [], exposes: {} };
}
