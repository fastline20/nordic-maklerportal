// Büro: Startliste der Wissensbasis, Wünsche an die Entwicklung (Monatsliste) und Migration der Büro-Felder.
import { BUERO_NORTORF } from './kilometer.js';
import { KONTEN_SKR03 } from './datev.js';
import { STANDARD_ANSICHT } from './rollen.js';

// P25 · Erste 20 Einträge der Wissensbasis, leere Platzhalter zum Füllen
export const WISSEN_KATEGORIEN = [['Handwerk', 'Handwerker'], ['Behörden', 'Behörde'], ['Partner', 'Partner'], ['Notare', 'Notar'], ['Vorlagen', 'Textbaustein']];
const W = (id, kat, titel, hinweis) => ({ id, kat, art: WISSEN_KATEGORIEN.find((k) => k[0] === kat)[1], titel, hinweis });
export const WISSEN_START = [
  W('ws1', 'Handwerk', 'Dachdecker', 'Name, Telefon, kurzfristig für Gutachten?'),
  W('ws2', 'Handwerk', 'Elektriker', 'Name, Telefon, E-Check und Zählerschrank'),
  W('ws3', 'Handwerk', 'Heizung und Sanitär', 'Name, Telefon, Wärmepumpe oder Gas'),
  W('ws4', 'Handwerk', 'Maler und Renovierung', 'Name, Telefon, für Aufbereitung vor dem Verkauf'),
  W('ws5', 'Handwerk', 'Energieberatung und Energieausweis', 'Name, Telefon, Bedarfs- oder Verbrauchsausweis, Dauer'),
  W('ws6', 'Behörden', 'Bauamt (Bauakte, Baugenehmigung)', 'Zuständiges Amt, Ansprechpartner, Telefon, Gebühr'),
  W('ws7', 'Behörden', 'Baulastenverzeichnis Kreis', 'Kreis, Antrag per Mail oder Formular, Dauer'),
  W('ws8', 'Behörden', 'Grundbuchamt', 'Amtsgericht, Weg zum Grundbuchauszug mit Vollmacht'),
  W('ws9', 'Behörden', 'Gutachterausschuss', 'Kreis, Bodenrichtwerte, Kaufpreissammlung'),
  W('ws10', 'Behörden', 'Untere Bodenschutzbehörde (Altlasten)', 'Kreis, Anfrage für Grundstücke'),
  W('ws11', 'Partner', 'Finanzierungsberatung', 'Name, Telefon, für welche Käufer'),
  W('ws12', 'Partner', 'Foto, Video und Drohne', 'Name, Telefon, Vorlauf'),
  W('ws13', 'Partner', 'Hausverwaltung', 'Name, Telefon, für Teilungserklärung und Protokolle'),
  W('ws14', 'Partner', 'Entrümpelung und Umzug', 'Name, Telefon, für Erbfälle und Senioren'),
  W('ws15', 'Notare', 'Notariat Rendsburg', 'Name, Telefon, Vorlauf für Termine'),
  W('ws16', 'Notare', 'Notariat Kiel', 'Name, Telefon, Vorlauf für Termine'),
  W('ws17', 'Notare', 'Notariat Eckernförde', 'Name, Telefon, Vorlauf für Termine'),
  W('ws18', 'Vorlagen', 'Antwort auf eine Erstanfrage', 'Dein üblicher Text, wenn jemand ein Exposé anfragt'),
  W('ws19', 'Vorlagen', 'Absage nach der Besichtigung', 'Freundlich, ohne Gründe aufzuzählen'),
  W('ws20', 'Vorlagen', 'Unterlagen beim Verkäufer anfordern', 'Liste und Ton, wie du es sagen würdest')
];

// Stand der Startliste: erledigt, wenn ein Eintrag der Wissensbasis daraus angelegt wurde und noch existiert
export function startlisteStand(s) {
  const zu = s?.wissenStart || {};
  const ids = new Set((s?.wissen || []).map((w) => w.id));
  const liste = WISSEN_START.map((x) => ({ ...x, wissenId: zu[x.id] && ids.has(zu[x.id]) ? zu[x.id] : null }));
  return { liste, fertig: liste.filter((x) => x.wissenId).length, gesamt: liste.length };
}

// P26 · Wünsche an die Entwicklung sammeln sich in einer Monatsliste
export const PRIORITAETEN = [['hoch', 'Hoch'], ['mittel', 'Mittel'], ['niedrig', 'Niedrig']];
const PRIO_RANG = { hoch: 0, mittel: 1, niedrig: 2 };
// Besprechung im Folgemonat des Wunsches
export function besprechungsMonat(isoTag) {
  const [y, m] = isoTag.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}
export const monatLabel = (ym) => new Date(ym + '-15T12:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });

export function neuerWunsch(wuensche, { titel, text = '', prio = 'mittel', quelle = 'Nele' }, h, id) {
  if (!titel?.trim()) return wuensche;
  return [{ id, titel: titel.trim(), text: text.trim(), prio, quelle, erstellt: h, monat: besprechungsMonat(h), status: 'gesammelt' }, ...(wuensche || [])];
}
// Gruppen je Besprechungsmonat, darin nach Priorität und Datum; Erledigtes ans Ende
export function wuenscheNachMonat(wuensche) {
  const g = {};
  for (const w of wuensche || []) (g[w.monat] ||= []).push(w);
  return Object.keys(g).sort().map((monat) => ({
    monat,
    liste: g[monat].sort((a, b) => (a.status === 'besprochen') - (b.status === 'besprochen') || PRIO_RANG[a.prio] - PRIO_RANG[b.prio] || (a.erstellt || '').localeCompare(b.erstellt || ''))
  }));
}
export function agendaText(gruppe) {
  return [`Zur Besprechung im ${monatLabel(gruppe.monat)}`, '', ...gruppe.liste.filter((w) => w.status !== 'besprochen').map((w, i) => `${i + 1}. [${PRIORITAETEN.find((p) => p[0] === w.prio)?.[1] || w.prio}] ${w.titel}${w.text ? ' – ' + w.text : ''}`)].join('\n');
}

// Migration für gespeicherte Stände: nur fehlende Felder ergänzen
export function ergaenzeBuero(s) {
  if (!s || typeof s !== 'object') return s;
  s.settings ||= {};
  s.settings.ansicht ||= STANDARD_ANSICHT;
  s.settings.kmStartorte ||= [{ ...BUERO_NORTORF }];
  s.settings.kmStandardStart ||= 'buero';
  s.settings.kmTage ||= {};
  // Büro ist in Nortorf (bisheriger Musterwert war Kiel)
  if (!s.settings.buero || s.settings.buero.name === 'Büro Kiel') s.settings.buero = { name: BUERO_NORTORF.name, lat: BUERO_NORTORF.lat, lng: BUERO_NORTORF.lng };
  s.settings.datevKonten ||= { ...KONTEN_SKR03 };
  s.dsgvo ||= { anfragen: [], geloescht: [] };
  s.dsgvo.avv ||= {};
  s.dsgvo.fristen ||= {};
  s.wissenStart ||= {};
  if (s.ki) s.ki.wuensche ||= [];
  return s;
}
