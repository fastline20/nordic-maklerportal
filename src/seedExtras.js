// Musterdaten für Runde 5 (Besichtigungen, Unterlagen, Fristen, Radar, Empfehlungen, Automationen).
// ergaenze() ergänzt auch einen schon gespeicherten Stand im Browser, ohne etwas zu überschreiben.
// Alle Namen, Nummern und Adressen sind erfunden.
import { heute, addTage } from './seed.js';
import { AUTOMATIONEN } from './lib/automationen.js';

export const EXTRAS_VERSION = 1;

export function ergaenze(s) {
  if (!s || s.extras >= EXTRAS_VERSION) return s;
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
  s.extras = EXTRAS_VERSION;
  return s;
}
