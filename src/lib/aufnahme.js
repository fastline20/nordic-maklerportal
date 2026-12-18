// P7 · Objektaufnahme vor Ort (Tablet/Handy): geführter Ablauf in Schritten, Zwischenstand wird laufend
// gespeichert. Am Ende entsteht bzw. aktualisiert sich das Objekt, und die Standardaufgaben für ein neues
// Objekt werden erzeugt. Rein rechnend; die Seite ruft nur auf.
import { benoetigteUnterlagen } from './extras.js';

export const SCHRITTE = [
  ['eckdaten', 'Eckdaten'], ['raeume', 'Räume'], ['zustand', 'Zustand'], ['energie', 'Energie'],
  ['besonderheiten', 'Besonderheiten'], ['unterlagen', 'Unterlagen'], ['fotos', 'Fotos'], ['notiz', 'Sprachnotiz'], ['fertig', 'Abschluss']
];
export const ARTEN = ['Einfamilienhaus', 'Doppelhaushälfte', 'Reihenendhaus', 'Reihenmittelhaus', 'Etagenwohnung', 'Grundstück'];
export const RAUM_VORSCHLAEGE = ['Wohnzimmer', 'Küche', 'Schlafzimmer', 'Kinderzimmer', 'Arbeitszimmer', 'Bad', 'Gäste-WC', 'Flur', 'Hauswirtschaft', 'Keller', 'Dachboden', 'Balkon', 'Terrasse'];
export const BEREICHE = ['Dach', 'Fenster', 'Heizung', 'Elektrik', 'Bad', 'Küche', 'Fassade / Dämmung', 'Leitungen', 'Böden'];
export const ZUSTAENDE = ['neuwertig', 'gepflegt', 'renovierungsbedürftig', 'sanierungsbedürftig'];
export const AUSWEISE = ['Bedarfsausweis', 'Verbrauchsausweis', 'keiner vorhanden', 'unbekannt'];
export const TRAEGER = ['Gas', 'Öl', 'Wärmepumpe', 'Fernwärme', 'Pellets / Holz', 'Strom', 'Sonstiges'];
export const BESONDERHEITEN = ['Garage', 'Carport', 'Keller', 'Balkon', 'Terrasse', 'Garten', 'Kamin', 'Einbauküche', 'Photovoltaik', 'Wasserblick', 'barrierearm', 'Denkmalschutz', 'vermietet', 'Erbbaurecht'];
// Antworten auf „Unterlagen vorhanden?“
export const UNTERLAGEN_ANTWORT = [['vor', 'liegt vor'], ['eigentuemer', 'Eigentümer schickt'], ['fehlt', 'besorge ich']];

const zahl = (v) => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));

export function neueAufnahme({ id, heute, objekt: o = null } = {}) {
  return {
    id, objektId: o?.id || null, schritt: 0, erstellt: heute, aktualisiert: heute,
    eckdaten: { titel: o?.titel || '', art: o?.art || 'Einfamilienhaus', strasse: o && !/\[/.test(o.adresse || '') ? (o.adresse || '').split(',')[0] : '', plz: (o?.adresse || '').match(/\b(\d{5})\b/)?.[1] || '', ort: o?.ort || '', baujahr: o?.baujahr || '', wf: o?.wf || '', grund: o?.grund || '', zimmer: o?.zimmer || '', eigentuemer: '', preisvorstellung: '' },
    raeume: (o?.raeume || []).map((r) => ({ ...r })),
    zustand: { gesamt: o?.zustand || '', modernisierungen: (o?.modernisierungen || []).map((m) => ({ ...m })) },
    energie: { ausweis: '', kennwert: '', traeger: '', heizungJahr: '', gueltigBis: '' },
    besonderheiten: { liste: [...(o?.besonderheiten || [])], text: '' },
    unterlagen: {},
    fotos: [],
    notiz: ''
  };
}

// Wohnfläche aus den Räumen (Balkon und Terrasse zur Hälfte, Keller und Dachboden nicht), auf ganze m²
export function flaecheAusRaeumen(raeume = []) {
  let summe = 0;
  for (const r of raeume) {
    const f = zahl(String(r.flaeche ?? '').replace(',', '.'));
    if (!f) continue;
    if (/keller|dachboden|garage/i.test(r.name)) continue;
    summe += /balkon|terrasse|loggia/i.test(r.name) ? f / 2 : f;
  }
  return Math.round(summe);
}

export function energieText(e = {}) {
  if (!e.ausweis || e.ausweis === 'unbekannt') return 'unbekannt';
  if (e.ausweis === 'keiner vorhanden') return 'fehlt';
  return [`${e.ausweis} liegt vor`, e.kennwert ? `${String(e.kennwert).replace('.', ',')} kWh/(m²·a)` : '', e.traeger, e.heizungJahr ? `Heizung ${e.heizungJahr}` : '', e.gueltigBis ? `gültig bis ${e.gueltigBis}` : ''].filter(Boolean).join(', ');
}

// Ist ein Schritt ausgefüllt? (für die Fortschrittspunkte; nur Eckdaten sind Pflicht)
export function schrittFertig(a, key) {
  const e = a.eckdaten;
  switch (key) {
    case 'eckdaten': return !!(e.titel && e.art && e.ort);
    case 'raeume': return a.raeume.length > 0 || e.art === 'Grundstück';
    case 'zustand': return !!a.zustand.gesamt;
    case 'energie': return !!a.energie.ausweis || e.art === 'Grundstück';
    case 'besonderheiten': return a.besonderheiten.liste.length > 0 || !!a.besonderheiten.text;
    case 'unterlagen': return Object.keys(a.unterlagen).length > 0;
    case 'fotos': return a.fotos.length > 0;
    case 'notiz': return !!a.notiz.trim();
    default: return false;
  }
}

export function fehlendeAngaben(a) {
  const e = a.eckdaten, f = [];
  if (!e.titel?.trim()) f.push('Titel');
  if (!e.art) f.push('Objektart');
  if (!e.ort?.trim()) f.push('Ort');
  const jahr = zahl(e.baujahr);
  if (e.baujahr !== '' && e.baujahr != null && (!jahr || jahr < 1500 || jahr > 2100)) f.push('Baujahr prüfen');
  for (const m of a.zustand.modernisierungen) { const j = zahl(m.jahr); if (m.jahr && (!j || j < 1900 || j > 2100)) { f.push(`Jahr bei ${m.bereich} prüfen`); } }
  return f;
}

// Welche Unterlagen für diese Objektart abgefragt werden (gleiche Liste wie die Unterlagen-Ampel)
export const unterlagenListe = (a) => benoetigteUnterlagen({ art: a.eckdaten.art, beschreibung: a.besonderheiten.liste.includes('vermietet') ? 'vermietet' : '' }).map(([name, quelle]) => ({ name, quelle }));

// Aus der Aufnahme ein Objekt machen bzw. ein bestehendes ergänzen (leere Felder überschreiben nichts)
export function aufnahmeZuObjekt(a, { bestehend = null, id, heute, lage = null } = {}) {
  const e = a.eckdaten;
  const o = bestehend ? structuredClone(bestehend) : {
    id, titel: '', ort: '', adresse: '[Straße Hausnr.]', art: e.art, status: 'Akquise', wf: 0, zimmer: 0, grund: 0, baujahr: 0, preis: 0, provision: '', energie: 'unbekannt', beschreibung: '', portals: {}, views: 0, anfragen: 0, besichtigungen: 0, seit: heute,
    lat: lage?.[0] ?? 54.3233, lng: lage?.[1] ?? 10.1228, beteiligte: [], deps: []
  };
  const setz = (k, v) => { if (v !== '' && v != null && !(typeof v === 'number' && isNaN(v))) o[k] = v; };
  setz('titel', e.titel.trim());
  setz('art', e.art);
  setz('ort', e.ort.trim());
  if (e.strasse || e.plz) o.adresse = `${e.strasse || '[Straße Hausnr.]'}, ${[e.plz, e.ort].filter(Boolean).join(' ')}`;
  setz('baujahr', zahl(e.baujahr));
  const wfRaeume = flaecheAusRaeumen(a.raeume);
  setz('wf', zahl(e.wf) ?? (wfRaeume || null));
  setz('grund', zahl(e.grund));
  setz('zimmer', zahl(e.zimmer) ?? (a.raeume.filter((r) => /zimmer/i.test(r.name)).length || null));
  if (a.raeume.length) o.raeume = a.raeume.map(({ name, flaeche, etage, notiz }) => ({ name, flaeche, etage, notiz }));
  if (a.zustand.gesamt) o.zustand = a.zustand.gesamt;
  const mod = a.zustand.modernisierungen.filter((m) => m.bereich);
  if (mod.length) o.modernisierungen = mod.map(({ bereich, jahr, notiz }) => ({ bereich, jahr: zahl(jahr) || '', notiz: notiz || '' })).sort((x, y) => (y.jahr || 0) - (x.jahr || 0));
  if (a.energie.ausweis || e.art === 'Grundstück') o.energie = e.art === 'Grundstück' ? 'nicht nötig' : energieText(a.energie);
  if (a.besonderheiten.liste.length) o.besonderheiten = [...a.besonderheiten.liste];
  const preis = zahl(String(e.preisvorstellung || '').replace(/\./g, ''));
  if (preis) o.preisvorstellung = preis;
  // Notizen: Aufnahme mit Datum, Besonderheiten und Sprachnotiz, an bestehende Notizen angehängt
  const zeilen = [
    mod.length ? 'Modernisierungen: ' + mod.map((m) => `${m.bereich}${m.jahr ? ' ' + m.jahr : ''}${m.notiz ? ' (' + m.notiz + ')' : ''}`).join(', ') : '',
    a.besonderheiten.text ? 'Besonderheiten: ' + a.besonderheiten.text : '',
    a.notiz.trim() ? 'Notiz vor Ort: ' + a.notiz.trim() : ''
  ].filter(Boolean);
  if (zeilen.length) o.notizen = [o.notizen, `Objektaufnahme ${new Date(heute + 'T12:00').toLocaleDateString('de-DE')}:\n` + zeilen.join('\n')].filter(Boolean).join('\n\n');
  if (/vermietet/.test(a.besonderheiten.liste.join(' ')) && !/vermietet/i.test(o.beschreibung || '')) o.beschreibung = [o.beschreibung, 'Das Objekt ist vermietet.'].filter(Boolean).join(' ');
  // Unterlagen-Ampel
  for (const [name, antwort] of Object.entries(a.unterlagen)) {
    o.unterlagen ||= {};
    if (o.unterlagen[name]?.status === 'liegt vor') continue;
    if (antwort === 'vor') o.unterlagen[name] = { status: 'liegt vor', datum: heute };
    else if (antwort === 'eigentuemer') o.unterlagen[name] = { status: 'angefordert', angefordert: heute, beim: 'Eigentümer' };
    else if (antwort === 'fehlt') o.unterlagen[name] = { status: 'fehlt' };
  }
  if (e.eigentuemer && !o.beteiligte.some((b) => b.ref === e.eigentuemer)) o.beteiligte.push({ ref: e.eigentuemer, rolle: 'Eigentümer', rechte: '', kanal: '' });
  o.aufnahme = { datum: heute, fotos: a.fotos.length };
  return o;
}

// Die zehn Standardaufgaben für ein neues Objekt. ki = passende KI-Lösung aus dem Katalog.
// nur: nur für bestimmte Objektarten; unterlage: entfällt, wenn diese Unterlage schon vorliegt.
export const STANDARDAUFGABEN = [
  { key: 'auftrag', titel: 'Maklerauftrag unterschreiben lassen', typ: 'allgemein', tage: 1, ki: '', schritte: ['Maklerauftrag unter „Unterlagen“ vorausfüllen', 'Vor Ort auf dem Tablet oder auf Papier unterschreiben lassen', 'Vollmacht für die Unterlagen gleich mit unterschreiben lassen'] },
  { key: 'grundbuch', titel: 'Grundbuchauszug anfordern', typ: 'mail', tage: 2, ki: 'Grundbuchauszug', unterlage: 'Grundbuchauszug' },
  { key: 'flurkarte', titel: 'Flurkarte bestellen', typ: 'mail', tage: 3, ki: 'Flurkarte beim Katasteramt', unterlage: 'Flurkarte' },
  { key: 'baulasten', titel: 'Baulastenauskunft beim Kreis anfragen', typ: 'mail', tage: 3, ki: 'Baulastenauskunft', unterlage: 'Baulastenauskunft' },
  { key: 'energie', titel: 'Energieausweis prüfen oder bei Zabel beauftragen', typ: 'mail', tage: 5, ki: 'Energieausweis bei Zabel', unterlage: 'Energieausweis', ohne: ['Grundstück'] },
  { key: 'bauamt', titel: 'Bauunterlagen beim Bauamt anfragen', typ: 'bauamt', tage: 4, ki: 'Bauunterlagen beim Bauamt', unterlage: 'Baugenehmigung und Bauzeichnungen', ohne: ['Grundstück'] },
  { key: 'bplan', titel: 'Bebauungsplan und Erschließung beim Bauamt klären', typ: 'bauamt', tage: 4, ki: 'Bauunterlagen beim Bauamt', unterlage: 'Bebauungsplan-Auszug', nur: ['Grundstück'] },
  { key: 'weg', titel: 'Teilungserklärung und WEG-Unterlagen bei der Hausverwaltung anfordern', typ: 'mail', tage: 3, ki: 'Unterlagen bei der Hausverwaltung', unterlage: 'Teilungserklärung', nur: ['Etagenwohnung'] },
  { key: 'fotos', titel: 'Fotos und Video mit Fastline planen', typ: 'call', tage: 6, ki: '', partner: true },
  { key: 'expose', titel: 'Exposé erstellen', typ: 'allgemein', tage: 10, ki: 'Exposé-Entwurf' },
  { key: 'portale', titel: 'Portale vorbereiten (ImmoScout24, Immowelt, Website)', typ: 'allgemein', tage: 12, ki: '', schritte: ['Energiekennwerte und Pflichtangaben prüfen (GEG § 87)', 'Texte und Bilder aus dem Exposé übernehmen', 'Veröffentlichung über PropStack vorbereiten'] }
];

export function standardaufgaben(o, { heute, addTage, uid = (p) => p + Math.random().toString(36).slice(2, 8), jetzt = '', vorgangId = null, contactId = null, fotoPartnerId = null, vorhandene = [] } = {}) {
  const schon = new Set(vorhandene.filter((t) => t.objektId === o.id).map((t) => t.titel));
  const out = [];
  for (const a of STANDARDAUFGABEN) {
    if (a.nur && !a.nur.includes(o.art)) continue;
    if (a.ohne && a.ohne.includes(o.art)) continue;
    if (a.unterlage && o.unterlagen?.[a.unterlage]?.status === 'liegt vor') continue;
    const titel = `${a.titel} ${o.id}`;
    if (schon.has(titel)) continue;
    out.push({
      id: uid('t'), titel, typ: a.typ, faellig: addTage(heute, a.tage), objektId: o.id, vorgangId, contactId: a.partner ? fotoPartnerId : contactId,
      quelle: 'Objektaufnahme', erledigt: false, ki: a.ki,
      schritte: (a.schritte || [a.titel]).map((l) => ({ l, d: false })),
      log: [{ t: jetzt, who: 'Automatik', text: 'Angelegt aus der Objektaufnahme (Standardaufgaben neues Objekt)' }]
    });
  }
  return out.sort((x, y) => x.faellig.localeCompare(y.faellig));
}

const anz = (n, eins, mehr) => `${n} ${n === 1 ? eins : mehr}`;
// Kurzfassung für den Abschluss-Schritt
export function zusammenfassung(a) {
  const e = a.eckdaten;
  return [
    [e.art, e.ort].filter(Boolean).join(' in '),
    [e.wf || flaecheAusRaeumen(a.raeume) ? `${e.wf || flaecheAusRaeumen(a.raeume)} m² Wohnfläche` : '', e.grund ? `${e.grund} m² Grundstück` : '', e.zimmer ? `${e.zimmer} Zimmer` : '', e.baujahr ? `Baujahr ${e.baujahr}` : ''].filter(Boolean).join(', '),
    a.raeume.length ? `${anz(a.raeume.length, 'Raum', 'Räume')} erfasst` : '',
    a.zustand.gesamt ? `Zustand ${a.zustand.gesamt}${a.zustand.modernisierungen.length ? `, ${anz(a.zustand.modernisierungen.length, 'Modernisierung', 'Modernisierungen')}` : ''}` : '',
    a.energie.ausweis ? 'Energie: ' + energieText(a.energie) : '',
    a.besonderheiten.liste.length ? a.besonderheiten.liste.join(', ') : '',
    Object.keys(a.unterlagen).length ? `${anz(Object.values(a.unterlagen).filter((x) => x === 'vor').length, 'Unterlage liegt', 'Unterlagen liegen')} vor, ${Object.values(a.unterlagen).filter((x) => x !== 'vor').length} offen` : '',
    a.fotos.length ? `${anz(a.fotos.length, 'Foto', 'Fotos')} verschlüsselt abgelegt` : ''
  ].filter(Boolean);
}
