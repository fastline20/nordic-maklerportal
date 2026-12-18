// Musterdaten für Runde 5 (Besichtigungen, Unterlagen, Fristen, Radar, Empfehlungen, Automationen).
// ergaenze() ergänzt auch einen schon gespeicherten Stand im Browser, ohne etwas zu überschreiben.
// Alle Namen, Nummern und Adressen sind erfunden.
import { heute, addTage } from './seed.js';
import { AUTOMATIONEN, neuFormulieren } from './lib/automationen.js';
import { ergaenzeLead } from './seedLead.js';

export const EXTRAS_VERSION = 3;

export function ergaenze(s) {
  if (!s) return s;
  if (!(s.extras >= EXTRAS_VERSION)) {
    if (!(s.extras >= 1)) stufe1(s);
    if (!(s.extras >= 2)) stufe2(s);
    if (!(s.extras >= 3)) stufe3(s);
    s.extras = EXTRAS_VERSION;
  }
  ergaenzeLead(s); // Website-Anfragen, Herkunft je Auftrag, Erfolgs-Cockpit (eigene Version)
  return s;
}

function stufe1(s) {
  const h = heute();
  const vor = (n) => addTage(h, -n);
  const bis = (n) => addTage(h, n);
  const kontakt = (id) => s.contacts.find((c) => c.id === id);
  const objekt = (id) => s.objects.find((o) => o.id === id);

  // Kontakte: Reaktionszeit, Geburtstage, Historie für das Radar
  const extra = { c1: { reaktionStd: 2 }, c2: { reaktionStd: 6 }, c4: { reaktionStd: 30 }, c5: { reaktionStd: 50 }, c13: { reaktionStd: 3 },
    c8: { geburtstag: '1968-' + bis(2).slice(5) }, c3: { geburtstag: '1959-' + bis(9).slice(5) } };
  for (const [id, v] of Object.entries(extra)) { const c = kontakt(id); if (c) for (const [k, w] of Object.entries(v)) if (c[k] == null || c[k] === '') c[k] = w; }
  const neu = [
    { id: 'c19', name: 'Gerda Paulsen', typ: 'Eigentümer', status: 'Bewertung ohne Auftrag', phones: ['+49 4331 000019'], mails: ['paulsen@beispiel.example'], ort: 'Büdelsdorf', quelle: 'Website', tags: ['Ruhestand'], gwg: 'offen', werbung: true, notizen: 'Einfamilienhaus, zu groß seit die Kinder aus dem Haus sind.', historie: [{ datum: vor(400), art: 'Bewertung', text: 'Online-Bewertung EFH Büdelsdorf, 310.000 €' }] },
    { id: 'c20', name: 'Klaus Thomsen', typ: 'Eigentümer', status: 'Absage', phones: ['+49 4351 000020'], mails: ['thomsen@beispiel.example'], ort: 'Eckernförde', quelle: 'Empfehlung', tags: [], gwg: 'offen', werbung: true, notizen: 'Wollte erst nach dem Umbau der Wohnung in Spanien verkaufen.', historie: [{ datum: vor(330), art: 'Absage', text: 'Verkauf verschoben', wieder: bis(20) }] },
    { id: 'c21', name: 'Birte Clausen', typ: 'Interessent', status: 'Archiv', phones: ['+49 431 0000021'], mails: ['clausen@beispiel.example'], ort: 'Kiel', quelle: 'ImmoScout24', tags: ['Scheidung'], gwg: 'offen', werbung: true, notizen: 'Hatte 2025 eine ETW gesucht; erwähnte, die gemeinsame Wohnung werde verkauft.', historie: [{ datum: vor(120), art: 'Lebensereignis', text: 'Trennung erwähnt, gemeinsame Wohnung in Kiel' }] },
    { id: 'c22', name: 'Ole Brodersen', typ: 'Käufer', status: 'Kunde', phones: ['+49 4331 000022'], mails: ['brodersen@beispiel.example'], ort: 'Rendsburg', quelle: 'Empfehlung', tags: [], gwg: 'geprüft', werbung: true, notizen: '', kaufjahr: 2018, historie: [] },
    { id: 'c23', name: 'Familie Ahrens', typ: 'Käufer', status: 'Kunde', phones: ['+49 4351 000023'], mails: ['ahrens@beispiel.example'], ort: 'Eckernförde', quelle: 'Website', tags: [], gwg: 'geprüft', werbung: true, notizen: 'Sehr zufrieden mit dem Ablauf.', historie: [] },
    { id: 'c24', name: 'Petra Wulf', typ: 'Eigentümer', status: 'Kunde', phones: ['+49 4351 000024'], mails: ['wulf@beispiel.example'], ort: 'Kiel', quelle: 'Empfehlung', tags: [], gwg: 'geprüft', werbung: true, notizen: 'Verkäuferin NI-1022.', historie: [] }
  ];
  for (const c of neu) if (!kontakt(c.id)) s.contacts.push(c);

  // Verkauftes Objekt für Empfehlungen und Kauf-Jubiläum
  if (!objekt('NI-1022')) s.objects.push({ id: 'NI-1022', titel: 'Kapitänshaus am Hafen', ort: 'Eckernförde', adresse: '[Straße Hausnr.], 24340 Eckernförde', art: 'Einfamilienhaus', status: 'Verkauft', wf: 128, zimmer: 5, grund: 410, baujahr: 1910, preis: 498000, provision: '3,57 % inkl. USt', energie: 'Bedarfsausweis liegt vor', beschreibung: 'Saniertes Kapitänshaus nahe Hafen.', portals: {}, views: 3120, anfragen: 41, besichtigungen: 12, seit: addTage(vor(365), -60), verkauftAm: addTage(vor(365), 5), lat: 54.4740, lng: 9.8390,
    beteiligte: [{ ref: 'c24', rolle: 'Eigentümer', rechte: '100 %', kanal: 'Mail' }, { ref: 'c23', rolle: 'Käufer', rechte: '', kanal: 'WhatsApp' }], deps: [] });

  // Unterlagen je Objekt
  const U = (status, angefordert) => ({ status, ...(angefordert ? { angefordert } : {}) });
  const unterlagen = {
    'NI-1042': { Grundbuchauszug: U('liegt vor'), Flurkarte: U('liegt vor'), Baulastenauskunft: U('liegt vor'), Energieausweis: U('liegt vor'), Grundrisse: U('liegt vor'), Wohnflächenberechnung: U('angefordert', vor(9)), 'Baugenehmigung und Bauzeichnungen': U('liegt vor') },
    'NI-1038': { Grundbuchauszug: U('liegt vor'), Flurkarte: U('liegt vor'), Baulastenauskunft: U('angefordert', vor(18)), Energieausweis: U('liegt vor'), Grundrisse: U('liegt vor'), Wohnflächenberechnung: U('liegt vor'), 'Teilungserklärung': U('liegt vor'), 'Protokolle Eigentümerversammlung (3 Jahre)': U('angefordert', vor(6)), 'Wirtschaftsplan und Hausgeld': U('liegt vor') },
    'NI-1049': { Grundbuchauszug: U('angefordert', vor(3)), Grundrisse: U('liegt vor'), Mietvertrag: U('liegt vor') },
    'NI-1031': { Grundbuchauszug: U('liegt vor'), Flurkarte: U('liegt vor'), Baulastenauskunft: U('liegt vor'), Energieausweis: U('angefordert', vor(4)), Grundrisse: U('liegt vor'), Wohnflächenberechnung: U('liegt vor'), 'Baugenehmigung und Bauzeichnungen': U('liegt vor') },
    'NI-1045': { Grundbuchauszug: U('liegt vor'), Flurkarte: U('liegt vor'), 'Bebauungsplan-Auszug': U('liegt vor'), Baulastenauskunft: U('angefordert', vor(16)) },
    'NI-1047': { Grundbuchauszug: U('angefordert', vor(1)) }
  };
  for (const [id, u] of Object.entries(unterlagen)) { const o = objekt(id); if (o && !o.unterlagen) o.unterlagen = u; }

  // Fristen
  const fristen = {
    'NI-1031': [
      { id: 'fr1', titel: 'Reservierung Familie Ohm', datum: vor(20), erledigt: true, wer: 'Nele' },
      { id: 'fr2', titel: 'Finanzierungszusage Familie Ohm', datum: vor(5), erledigt: true, wer: 'Käufer' },
      { id: 'fr3', titel: 'Löschungsbewilligung der Bank', datum: vor(2), erledigt: false, wer: 'Verkäuferbank' },
      { id: 'fr4', titel: 'Notartermin', datum: bis(4), erledigt: false, wer: 'Notariat Kiel' },
      { id: 'fr5', titel: 'Kaufpreisfälligkeit', datum: bis(32), erledigt: false, wer: 'Käufer' },
      { id: 'fr6', titel: 'Übergabe', datum: bis(88), erledigt: false, wer: 'Nele' }
    ],
    'NI-1042': [{ id: 'fr7', titel: 'Finanzierungsnachweis Möller (Zwischenfinanzierung)', datum: bis(2), erledigt: false, wer: 'Dr. Klein' }]
  };
  for (const [id, f] of Object.entries(fristen)) { const o = objekt(id); if (o && !o.fristen) o.fristen = f; }

  // Kaufvertragsdaten (Notartermin-Vorbereitung)
  const o31 = objekt('NI-1031');
  if (o31 && !o31.kaufvertrag) o31.kaufvertrag = { kaeufer: 'Familie Ohm', verkaeufer: 'Eigentümer laut Grundbuch', preis: 315000, inventar: 'Einbauküche 4.500 €', uebergabe: bis(88), bank: 'Förde Sparkasse (Muster)', besonderheiten: 'Löschung der alten Grundschuld; Maklerklausel 3,57 % je Seite', anNotar: false };

  // Besichtigungen mit Teilnehmern; eine morgen für Erinnerung und Besichtigungsmodus
  for (const e of s.events) {
    if (e.id === 'e7' && !e.teilnehmer) e.teilnehmer = ['c1', 'c13', 'c4', 'c5'];
    if (e.id === 'e5' && !e.teilnehmer) e.teilnehmer = ['c2'];
  }
  if (!s.events.some((e) => e.id === 'e11')) s.events.push({ id: 'e11', tag: bis(1), start: '17:00', dauer: 45, typ: 'Besichtigung', titel: 'Besichtigung Eckernförde', objektId: 'NI-1042', mit: 'Sabine Möller, Ehepaar Brandt', ort: 'Eckernförde', vorbereitung: 'Zweitbesichtigung; Finanzierung Möller klären.', status: 'bestätigt', erinnert: false, teilnehmer: ['c1', 'c13'] });
  if (!s.events.some((e) => e.id === 'e12')) s.events.push({ id: 'e12', tag: h, start: '15:30', dauer: 45, typ: 'Besichtigung', titel: 'Besichtigung Düsternbrook', objektId: 'NI-1038', mit: 'Jens Petersen, Birte Clausen', ort: 'Kiel', vorbereitung: 'Hausgeld und Rücklage bereithalten.', status: 'bestätigt', erinnert: false, teilnehmer: ['c2', 'c21'] });

  // Automationen (ersetzen die alte Liste, Lücken-Check bleibt)
  const alt = s.autos || [];
  const luecke = alt.find((a) => a.id === 'a6' || /Lücken/.test(a.name));
  s.autos = [...AUTOMATIONEN.map((a) => ({ id: a.key, key: a.key, name: a.name, text: a.text, wann: a.wann, an: true })), ...(luecke ? [{ ...luecke, key: 'luecken' }] : [])];
  s.autoLauf ||= {};
  s.entwuerfe ||= [];
  s.besichtigungsProtokolle ||= [];
  s.uebergaben ||= {};
  s.empfehlungen ||= { c23: { status: 'gefragt', datum: vor(300) } };
  s.dokEingang ||= [];
  s.settings.buero ||= { name: 'Büro Kiel', lat: 54.3233, lng: 10.1228 };
  s.settings.kmPauschale ??= 0.3;
  s.settings.bewertungsLink ||= 'https://g.page/r/[Nordic-Bewertungslink]';
  s.extras = 1;
}

// Runde 6: Rundgang, Mitbewerber, Signaturen, Rechnungen, Ziele, Vertretung, Datenschutz, Wissensbasis
function stufe2(s) {
  const h = heute();
  const vor = (n) => addTage(h, -n);
  const bis = (n) => addTage(h, n);
  const objekt = (id) => s.objects.find((o) => o.id === id);

  // 360°-Rundgang mit personalisierten Links (Muster)
  const o42 = objekt('NI-1042');
  if (o42 && !o42.rundgang) o42.rundgang = { anbieter: 'Ogulo', url: '', aufrufe: [
    { contactId: 'c1', datum: vor(6), minuten: 14, raeume: 11 }, { contactId: 'c1', datum: vor(2), minuten: 9, raeume: 7 },
    { contactId: 'c13', datum: vor(5), minuten: 3, raeume: 4 }, { contactId: 'c4', datum: vor(4), minuten: 7, raeume: 9 },
    { contactId: null, datum: vor(3), minuten: 2, raeume: 3 }, { contactId: null, datum: vor(1), minuten: 5, raeume: 6 }] };
  const o38 = objekt('NI-1038');
  if (o38 && !o38.rundgang) o38.rundgang = { anbieter: 'Matterport', url: '', aufrufe: [{ contactId: 'c2', datum: vor(8), minuten: 11, raeume: 6 }, { contactId: null, datum: vor(2), minuten: 4, raeume: 3 }] };

  // Mitbewerber im Umkreis (Muster; im Echtbetrieb aus einer lizenzierten Marktdatenquelle)
  s.mitbewerber ||= [
    { id: 'm1', objektId: 'NI-1042', titel: 'EFH mit Garten', ort: 'Eckernförde-Borby', km: 1.8, wf: 136, zimmer: 5, baujahr: 1998, preis: 519000, start: vor(64), senkungen: [{ datum: vor(30), von: 559000 }], anbieter: 'Makler A' },
    { id: 'm2', objektId: 'NI-1042', titel: 'Haus nahe Strand', ort: 'Eckernförde', km: 1.1, wf: 150, zimmer: 5, baujahr: 2004, preis: 598000, start: vor(41), senkungen: [], anbieter: 'privat' },
    { id: 'm3', objektId: 'NI-1042', titel: 'Einfamilienhaus, ruhige Lage', ort: 'Altenhof', km: 4.6, wf: 128, zimmer: 4, baujahr: 1985, preis: 455000, start: vor(112), senkungen: [{ datum: vor(70), von: 495000 }, { datum: vor(21), von: 475000 }], anbieter: 'Makler B' },
    { id: 'm4', objektId: 'NI-1042', titel: 'Neubau-Stadthaus', ort: 'Eckernförde', km: 2.3, wf: 140, zimmer: 5, baujahr: 2023, preis: 689000, start: vor(18), senkungen: [], anbieter: 'Bauträger' },
    { id: 'm5', objektId: 'NI-1038', titel: 'Altbau 3 Zimmer, Balkon', ort: 'Kiel-Düsternbrook', km: 0.6, wf: 88, zimmer: 3, baujahr: 1910, preis: 409000, start: vor(52), senkungen: [{ datum: vor(14), von: 429000 }], anbieter: 'Makler C' },
    { id: 'm6', objektId: 'NI-1038', titel: 'Wohnung mit Fördeblick', ort: 'Kiel-Blücherplatz', km: 1.4, wf: 102, zimmer: 3, baujahr: 1928, preis: 465000, start: vor(23), senkungen: [], anbieter: 'Makler A' },
    { id: 'm7', objektId: 'NI-1038', titel: 'Gründerzeit, saniert', ort: 'Kiel-Schreventeich', km: 2.2, wf: 94, zimmer: 3, baujahr: 1905, preis: 389000, start: vor(88), senkungen: [{ datum: vor(40), von: 419000 }], anbieter: 'privat' }
  ];

  // Phasenverlauf für die Pipeline-Analyse
  const phasen = { 'NI-1022': [['Akquise', vor(470)], ['Aufbereitung', vor(452)], ['Vermarktung', vor(425)], ['Besichtigung', vor(410)], ['Reserviert', vor(392)], ['Notar', vor(380)], ['Verkauft', vor(360)]],
    'NI-1031': [['Akquise', vor(130)], ['Aufbereitung', vor(105)], ['Vermarktung', vor(80)], ['Besichtigung', vor(62)], ['Reserviert', vor(20)], ['Notar', vor(6)]],
    'NI-1042': [['Akquise', vor(48)], ['Aufbereitung', vor(36)], ['Vermarktung', vor(22)]],
    'NI-1038': [['Akquise', vor(60)], ['Aufbereitung', vor(47)], ['Vermarktung', vor(35)], ['Besichtigung', vor(12)]],
    'NI-1049': [['Akquise', vor(20)], ['Aufbereitung', vor(4)]], 'NI-1045': [['Akquise', vor(30)], ['Aufbereitung', vor(10)]], 'NI-1047': [['Akquise', vor(2)]] };
  const herkunft = { 'NI-1022': 'Empfehlung', 'NI-1031': 'Website-Bewertung', 'NI-1042': 'Empfehlung', 'NI-1038': 'Bestandskunde', 'NI-1049': 'Website-Bewertung', 'NI-1045': 'Netzwerk', 'NI-1047': 'Website-Bewertung' };
  for (const o of s.objects) { if (!o.phasen && phasen[o.id]) o.phasen = phasen[o.id].map(([p, d]) => ({ phase: p, ab: d })); if (!o.herkunft && herkunft[o.id]) o.herkunft = herkunft[o.id]; }
  s.bewertungsAnfragen ||= { jahr: Number(h.slice(0, 4)), anzahl: 19, auftraege: 7 };
  s.settings.ziele ||= { jahr: Number(h.slice(0, 4)), provision: 120000, abschluesse: 8 };

  // Rechnungen (NI-1022 bezahlt im Vorjahr)
  s.rechnungen ||= [
    { id: 'r1', nr: `NI-RE-${Number(h.slice(0, 4)) - 1}-007`, objektId: 'NI-1022', an: 'c24', seite: 'Verkäufer', netto: Math.round(498000 * 0.03), datum: vor(360), faellig: vor(346), bezahlt: vor(350), status: 'bezahlt' },
    { id: 'r2', nr: `NI-RE-${Number(h.slice(0, 4)) - 1}-008`, objektId: 'NI-1022', an: 'c23', seite: 'Käufer', netto: Math.round(498000 * 0.03), datum: vor(360), faellig: vor(346), bezahlt: vor(341), status: 'bezahlt' }
  ];

  // E-Signaturen (Ablauf nach Vorbild FASTLINE Sign)
  s.signaturen ||= [
    { id: 'sg1', dokument: 'Maklervertrag', objektId: 'NI-1047', an: 'c3', status: 'versendet', erstellt: vor(1), gueltigBis: bis(13), token: 'demo-sg1', code: null, protokoll: [{ t: vor(1) + ' 16:02', text: 'Anfrage angelegt, Einladung freigegeben' }] }
  ];

  // Vertretung, Datenschutz, Wissensbasis
  s.settings.vertretung ||= { aktiv: false, von: bis(7), bis: bis(14), vertreter: '', text: 'Ich bin vom {von} bis {bis} im Urlaub. Ihre Nachricht ist angekommen; ich melde mich direkt nach meiner Rückkehr. In dringenden Fällen erreichen Sie {vertreter}.' };
  for (const c of s.contacts) { if (c.werbung && !c.einwilligung) c.einwilligung = { datum: vor(30 + (c.id.charCodeAt(c.id.length - 1) % 9) * 40), quelle: c.quelle || 'persönlich', wortlaut: 'Infos zu passenden Immobilien per Mail und WhatsApp' }; c.letzterKontakt ||= vor(c.typ === 'Interessent' && c.status === 'Archiv' ? 780 : 20); }
  s.dsgvo ||= { anfragen: [], geloescht: [] };
  s.wissen ||= [
    { id: 'w1', art: 'Textbaustein', titel: 'Besichtigung anbieten', stichworte: 'besichtigung termin', text: 'Gern zeige ich Ihnen das Objekt persönlich. Passt Ihnen einer dieser Termine: {termine}? Bitte bringen Sie, wenn vorhanden, eine Finanzierungsbestätigung mit.' },
    { id: 'w2', art: 'Standardantwort', titel: 'Ist das Objekt noch frei?', stichworte: 'noch frei verfügbar zu haben', text: 'Ja, das Objekt ist noch verfügbar. Es gibt bereits mehrere Interessenten; für eine Besichtigung melden Sie sich am besten bald.' },
    { id: 'w3', art: 'Standardantwort', titel: 'Provision', stichworte: 'provision courtage makler kosten', text: 'Die Provision beträgt 3,57 % inkl. USt und wird nach § 656c BGB zu gleichen Teilen von Käufer und Verkäufer getragen. Sie ist mit Beurkundung des Kaufvertrags fällig.' },
    { id: 'w4', art: 'Standardantwort', titel: 'Energieausweis', stichworte: 'energieausweis energie heizung', text: 'Der Energieausweis liegt vor und ist im Exposé abgebildet. Gern schicke ich Ihnen eine Kopie.' },
    { id: 'w5', art: 'Handwerker', titel: 'Elektro Hansen (Muster)', stichworte: 'elektriker elektro strom', text: 'Zuverlässig, kurzfristig, Raum Eckernförde. Tel. +49 4351 0000060' },
    { id: 'w6', art: 'Handwerker', titel: 'Malerbetrieb Storm (Muster)', stichworte: 'maler streichen renovieren', text: 'Für schnelle Auffrischung vor Fotos, Raum Kiel und Rendsburg. Tel. +49 431 0000061' },
    { id: 'w7', art: 'Notiz', titel: 'Gutachter je Fall', stichworte: 'gutachter sachverständiger', text: 'Bei Erbfällen und Scheidung Gutachter nach § 194 BauGB empfehlen; Kontakte im Netzwerk erfragen.' }
  ];
  s.extras = 2;
}

// Stufe 3 (Fast, 17.12.2026): Ansprache und Nähe je Kontakt, damit Texte persönlich werden.
// Musterwerte; Nele pflegt sie am Kontakt. Danach offene Entwürfe der Automationen neu formulieren.
const ANSPRACHE = {
  c1: { anrede: 'Frau', naehe: 'bekannt', persoenlich: { kinder: 'zwei', interessen: 'sucht mit Familie, Garten wichtig' } },
  c2: { anrede: 'Herr', naehe: 'neu' },
  c3: { anrede: 'Herr', naehe: 'bekannt', persoenlich: { interessen: 'Garten' } },
  c4: { anrede: 'ohne', naehe: 'neu' },
  c5: { anrede: 'Frau', titel: 'Dr.', naehe: 'bekannt' },
  c8: { anrede: 'Herr', naehe: 'vertraut', ansprache: 'du', persoenlich: { partner: 'Maren', partnerRolle: 'Frau', interessen: 'segelt' } },
  c9: { anrede: 'Frau', naehe: 'vertraut', ansprache: 'du', persoenlich: { partner: 'Henrik', partnerRolle: 'Mann', interessen: 'segelt' } },
  c10: { anrede: 'Frau', naehe: 'bekannt', ansprache: 'sie-vorname' },
  c11: { anrede: 'Herr', naehe: 'neu' },
  c12: { anrede: 'Frau', naehe: 'bekannt', persoenlich: { interessen: 'kümmert sich um ihre Mutter' } },
  c13: { anrede: 'Ehepaar', naehe: 'bekannt' },
  c16: { anrede: 'Familie', naehe: 'bekannt', persoenlich: { kinder: 'drei' } },
  c17: { anrede: 'Herr', naehe: 'bekannt' },
  c19: { anrede: 'Frau', naehe: 'bekannt', persoenlich: { interessen: 'Garten, Ruhestand' } },
  c20: { anrede: 'Herr', naehe: 'bekannt' },
  c21: { anrede: 'Frau', naehe: 'neu' },
  c22: { anrede: 'Herr', naehe: 'vertraut', ansprache: 'du', persoenlich: { interessen: 'Hund' } },
  c23: { anrede: 'Familie', naehe: 'vertraut' },
  c24: { anrede: 'Frau', naehe: 'bekannt' }
};
function stufe3(s) {
  for (const c of s.contacts) {
    const a = ANSPRACHE[c.id];
    if (a && !c.anrede) Object.assign(c, a);
    if (!c.anrede && c.typ === 'Partner') c.anrede = 'Firma';
  }
  neuFormulieren(s, heute(), { alle: true });
}
