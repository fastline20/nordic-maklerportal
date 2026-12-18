// Website-Anfragen (Kernstrecke Schritte 3 bis 5): Anfrage kommt rein, Nele ruft innerhalb eines Werktags an,
// aus der Anfrage wird eine Wertermittlung und ein Kontakt in PropStack (im Prototyp simuliert).
// Reine Logik ohne React, damit sie getestet werden kann.
import { GEBAEUDETEILE, MODERNISIERUNG } from './wert.js';

export const TYPEN = {
  'website-bewertung': 'Online-Bewertung',
  'website-suchauftrag': 'Suchauftrag',
  'website-termin': 'Terminwunsch',
  'website-kontakt': 'Kontaktformular',
  finanzierungsrechner: 'Finanzierungsrechner'
};

export const KANAELE = ['Google Ads', 'Google organisch', 'Instagram', 'Facebook', 'QR Objektschild', 'Empfehlung', 'Bestandskunde', 'Netzwerk', 'Portal', 'Direkt'];

export const STATUS = ['neu', 'angerufen', 'Termin vereinbart', 'Auftrag', 'kein Auftrag'];

// Kanal aus den UTM-Parametern der Website ableiten; ein ausdrücklich gesetzter Kanal gewinnt.
export function kanalVon(q = {}) {
  if (q.kanal) return q.kanal;
  const src = String(q.utm_source || '').toLowerCase();
  const med = String(q.utm_medium || '').toLowerCase();
  if (src.includes('google') && /cpc|ppc|paid|ads/.test(med)) return 'Google Ads';
  if (src.includes('google')) return 'Google organisch';
  if (src.includes('instagram') || src === 'ig') return 'Instagram';
  if (src.includes('facebook') || src === 'fb') return 'Facebook';
  if (src.includes('qr') || med.includes('qr') || med.includes('objektschild')) return 'QR Objektschild';
  if (src.includes('empfehlung') || med.includes('empfehlung') || med === 'referral') return 'Empfehlung';
  if (/immoscout|immowelt|kleinanzeigen/.test(src)) return 'Portal';
  return 'Direkt';
}

const istWochenende = (d) => d.getDay() === 0 || d.getDay() === 6;

// Antwortversprechen: ein Werktag. Am Wochenende beginnt die Uhr Montag 8 Uhr;
// fällt das Ende auf ein Wochenende, rutscht es auf Montag zur selben Uhrzeit.
export function antwortFrist(zeitpunkt) {
  const d = new Date(zeitpunkt);
  if (istWochenende(d)) { while (istWochenende(d)) d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); }
  d.setDate(d.getDate() + 1);
  while (istWochenende(d)) d.setDate(d.getDate() + 1);
  return d;
}

// Rest in Stunden (negativ = überschritten), bezogen auf jetzt (Date oder ms).
export function reststunden(zeitpunkt, jetzt = Date.now()) {
  return (antwortFrist(zeitpunkt).getTime() - new Date(jetzt).getTime()) / 36e5;
}

// Ist die Rückruf-Aufgabe erledigt, gilt eine neue Anfrage als beantwortet.
export function wirksam(a, tasks = []) {
  const t = a.aufgabeId && tasks.find((x) => x.id === a.aufgabeId);
  return a.status === 'neu' && t?.erledigt ? { ...a, status: 'angerufen' } : a;
}
export const neueAnfragen = (s) => (s.anfragen || []).map((a) => wirksam(a, s.tasks)).filter((a) => a.status === 'neu');

// Uhr bis zu einem Zeitpunkt (ISO), z. B. für die Rückruf-Aufgabe.
export function uhrBis(bis, jetzt = Date.now()) {
  const std = (new Date(bis).getTime() - new Date(jetzt).getTime()) / 36e5;
  if (std < 0) return { text: `Antwortversprechen überschritten seit ${Math.max(1, Math.ceil(-std))} Std.`, stufe: 'rot', std };
  return { text: `Antwortversprechen: noch ${Math.max(1, Math.floor(std))} Std.`, stufe: std < 4 ? 'gelb' : 'ok', std };
}

export function antwortUhr(a, jetzt = Date.now()) {
  if (a.status !== 'neu') return { text: a.angerufen ? 'Angerufen am ' + new Date(a.angerufen).toLocaleDateString('de-DE') : 'beantwortet', stufe: 'ok', std: null };
  return uhrBis(antwortFrist(a.zeitpunkt), jetzt);
}

const isoTag = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

// Dringende Rückruf-Aufgabe zu einer neuen Bewertungsanfrage.
export function rueckrufAufgabe(a, id, zeit = '') {
  const frist = antwortFrist(a.zeitpunkt);
  const was = [a.art, a.ort, a.wfl ? a.wfl + ' m²' : ''].filter(Boolean).join(', ');
  return {
    id, titel: `Bewertungsanfrage: ${a.name} anrufen`, typ: 'call', faellig: isoTag(frist), dringend: true,
    anfrageId: a.id, antwortBis: frist.toISOString(), objektId: null, contactId: a.kontaktId || null, vorgangId: null,
    quelle: 'Website', erledigt: false, ki: '',
    call: { nummer: a.tel || '', leitfaden: `Danke für die Anfrage. Online-Spanne ${spanneText(a)} kurz erklären, Besichtigungstermin für die genaue Bewertung vorschlagen.` },
    schritte: [{ l: 'Anrufen und Online-Spanne erklären', d: false }, { l: 'Termin vor Ort vorschlagen', d: false }, { l: 'Kontakt in PropStack anlegen', d: false }],
    log: [{ t: zeit, who: 'Website', text: `Neue ${TYPEN[a.typ] || 'Anfrage'} über ${kanalVon(a.quelle)}` }]
  };
}

export const spanneText = (a) => (a.spanneVon && a.spanneBis ? `${Math.round(a.spanneVon / 1000)}.000 bis ${Math.round(a.spanneBis / 1000)}.000 €` : 'ohne Spanne');

// Grobe Online-Spanne wie auf der Website (Muster: Quadratmeterpreise je Ort, ± 8 %).
const QM = { Eckernförde: 3900, Kiel: 3600, Rendsburg: 2700, Büdelsdorf: 2800, Nortorf: 2500, Gettorf: 3100 };
const ZUST = { 'renovierungsbedürftig': 0.82, gepflegt: 1, modernisiert: 1.1, neuwertig: 1.2 };
export function onlineSpanne({ ort, wfl, zust }) {
  const mitte = (QM[ort] || 2800) * (wfl || 0) * (ZUST[zust] || 1);
  const r = (v) => Math.round(v / 5000) * 5000;
  return { spanneVon: r(mitte * 0.92), spanneBis: r(mitte * 1.08) };
}

export const ORTE = {
  Eckernförde: { plz: '24340', lat: 54.4693, lng: 9.8380 }, Kiel: { plz: '24103', lat: 54.3233, lng: 10.1228 },
  Rendsburg: { plz: '24768', lat: 54.3010, lng: 9.6630 }, Büdelsdorf: { plz: '24782', lat: 54.3185, lng: 9.6786 },
  Nortorf: { plz: '24589', lat: 54.1670, lng: 9.8540 }, Gettorf: { plz: '24214', lat: 54.4080, lng: 9.9800 }
};

// Ablauf für den Knopf „Neue Website-Anfrage simulieren“: reihum verschiedene Quellen.
const MUSTER = [
  { name: 'Frauke Detlefsen', art: 'Einfamilienhaus', ort: 'Nortorf', wfl: 132, gfl: 690, zi: 5, bj: 1979, zust: 'gepflegt', merkmale: ['Garage', 'Kamin'], newsletter: true, quelle: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'bewertung-nortorf' } },
  { name: 'Malte Iversen', art: 'Doppelhaushälfte', ort: 'Büdelsdorf', wfl: 118, gfl: 380, zi: 4, bj: 2002, zust: 'modernisiert', merkmale: ['Wärmepumpe'], newsletter: false, quelle: { utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'reel-wertcheck' } },
  { name: 'Ingrid Sönnichsen', art: 'Reihenmittelhaus', ort: 'Kiel', wfl: 96, gfl: 210, zi: 4, bj: 1968, zust: 'renovierungsbedürftig', merkmale: ['Keller'], newsletter: false, quelle: { utm_source: 'google', utm_medium: 'organic' } },
  { name: 'Bernd Rathje', art: 'Einfamilienhaus', ort: 'Eckernförde', wfl: 154, gfl: 720, zi: 6, bj: 1994, zust: 'gepflegt', merkmale: ['Wintergarten', 'Doppelgarage'], newsletter: true, quelle: { utm_source: 'qr', utm_medium: 'objektschild', utm_campaign: 'NI-1042' } },
  { name: 'Silke Martens', art: 'Einfamilienhaus', ort: 'Rendsburg', wfl: 126, gfl: 540, zi: 5, bj: 1988, zust: 'gepflegt', merkmale: ['Garten'], newsletter: true, quelle: { kanal: 'Empfehlung', utm_source: 'empfehlung', utm_medium: 'referral' } }
];

export function simulierteAnfrage(nr, zeitpunkt = new Date()) {
  const m = MUSTER[nr % MUSTER.length];
  const o = ORTE[m.ort];
  const slug = m.name.toLowerCase().split(' ').at(-1).replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ä/g, 'ae');
  return {
    id: 'web' + Date.now().toString(36).slice(-5) + nr, typ: 'website-bewertung', ...m, plz: o.plz,
    tel: '+49 ' + (4300 + nr) + ' ' + String(100000 + nr * 37).slice(-6), email: `${slug}@beispiel.example`,
    ...onlineSpanne(m), quelle: { ...m.quelle, kanal: kanalVon(m.quelle) }, zeitpunkt: new Date(zeitpunkt).toISOString(), status: 'neu', simuliert: true
  };
}

// Vorbefüllte Wertermittlung aus einer Bewertungsanfrage (Felder wie in Wertermittlung.jsx angelegt).
const ART = { Einfamilienhaus: ['efh', '1.01'], Zweifamilienhaus: ['zfh', '1.01'], Doppelhaushälfte: ['dhh', '2.01'], Reihenendhaus: ['dhh', '2.01'], Reihenmittelhaus: ['rmh', '3.01'] };
const STUFE = { 'renovierungsbedürftig': 2, gepflegt: 3, modernisiert: 4, neuwertig: 4 };
const REGION = (ort) => (ort === 'Eckernförde' ? 'Eckernförde' : ['Rendsburg', 'Büdelsdorf', 'Nortorf'].includes(ort) ? 'Rendsburg' : ort === 'Gettorf' ? 'Ost' : 'Nord');
export function bewertungAusAnfrage(a, markt = {}, stichtag = new Date().toISOString().slice(0, 10)) {
  const [ga, nhk] = ART[a.art] || ['efh', '1.01'];
  const region = REGION(a.ort);
  const geo = ORTE[a.ort] || ORTE.Rendsburg;
  const st = STUFE[a.zust] || 3;
  const merk = (a.merkmale || []).join(' ').toLowerCase();
  return {
    typ: 'haus', id: a.id, titel: `${a.art} ${a.ort} (Anfrage ${a.name})`, region, lat: geo.lat, lng: geo.lng, gebaeudeart: ga, nhkTyp: nhk,
    baujahr: a.bj, wohnflaeche: a.wfl, bgf: Math.round((a.wfl || 0) * 1.65), grundstueck: a.gfl || 0,
    brw: a.ort === 'Eckernförde' ? 260 : a.ort === 'Kiel' ? 300 : 160, brwQuelle: 'Musterwert, bitte in BORIS-SH (DANord) prüfen', brwZuschlag: 0,
    wohnlage: 'mittel', keller: /keller/.test(merk) ? 'voll' : 'ohne', garage: /doppelgarage/.test(merk) ? 20000 : /garage/.test(merk) ? 12000 : 0,
    stufen: Object.fromEntries(GEBAEUDETEILE.map(([k]) => [k, st])), mod: Object.fromEntries(MODERNISIERUNG.map(([k]) => [k, 0])), modPunkte: 0,
    miete: markt.mieten?.[region] || 9.5, mieteQuelle: `Angebotsmieten ${region} 2024 (GMB)`, liegenschaftszins: 2.0, swfLage: 1, swfManuell: '',
    gewichtung: { vgl: 60, sach: 30, ertrag: 10 }, bog: [], stichtag, versionen: [],
    begruendung: `Vorbefüllt aus der Website-Anfrage vom ${new Date(a.zeitpunkt).toLocaleDateString('de-DE')} (Angaben der Eigentümer, Zustand „${a.zust || 'unbekannt'}“, Online-Spanne ${spanneText(a)}). Vor Ort prüfen.`,
    ausAnfrage: a.id
  };
}

// Kontakt wie in PropStack anlegen; Einwilligungen im Format des DSGVO-Cockpits (einwilligung: { datum, quelle, wortlaut }).
export function kontaktAusAnfrage(a, id, tag) {
  const wortlaut = a.newsletter
    ? 'Rückmeldung zur Bewertungsanfrage; Newsletter mit Marktberichten per Mail'
    : 'Rückmeldung zur Bewertungsanfrage (kein Newsletter)';
  return {
    id, name: a.name, typ: 'Eigentümer', status: 'Bewertungsanfrage', phones: a.tel ? [a.tel] : [], mails: a.email ? [a.email] : [], ort: a.ort,
    quelle: 'Website', kanal: kanalVon(a.quelle), tags: ['Website-Bewertung'], gwg: 'offen', werbung: !!a.newsletter, anrede: 'ohne', naehe: 'neu',
    notizen: `${a.art} in ${a.ort}, ${a.wfl} m² Wohnfläche, Baujahr ${a.bj}. Online-Spanne ${spanneText(a)}.`,
    einwilligung: { datum: tag, quelle: 'Website', wortlaut },
    einwilligungen: [
      { zweck: 'Bewertung', datum: tag, quelle: 'Website', wortlaut: 'Kontaktaufnahme zur Bewertungsanfrage' },
      ...(a.newsletter ? [{ zweck: 'Newsletter', datum: tag, quelle: 'Website', wortlaut: 'Newsletter mit Marktberichten per Mail' }] : [])
    ],
    historie: [{ datum: tag, art: 'Bewertung', text: `Online-Bewertung ${a.art} ${a.ort}, ${spanneText(a)}` }],
    letzterKontakt: tag, anfrageId: a.id
  };
}
