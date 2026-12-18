// Kilometerbuch: Startort je Tag, Strecken aus der Reihenfolge der Kalendertermine, Rückfahrt zum Startort.
// Entfernungen sind Schätzungen: Luftlinie × Umwegfaktor 1,3 (geo.js). Im Echtbetrieb über einen Routendienst.
import { distanzM } from './geo.js';

export const UMWEGFAKTOR = 1.3;
export const KMH = 55; // Schnitt für die geschätzte Fahrzeit
export const BUERO_NORTORF = { id: 'buero', name: 'Büro Nortorf', adresse: '[Büroanschrift], 24589 Nortorf', lat: 54.1676, lng: 9.8546 };

export const startorte = (s) => (s?.settings?.kmStartorte?.length ? s.settings.kmStartorte : [BUERO_NORTORF]);
export const standardStart = (s) => startorte(s).find((o) => o.id === (s?.settings?.kmStandardStart || 'buero')) || startorte(s)[0];

// Startort eines Tages: abweichend gewählt oder Standard; bestaetigt = Nele hat den Tag geprüft
export function startFuerTag(s, datum) {
  const t = s?.settings?.kmTage?.[datum] || {};
  const ort = startorte(s).find((o) => o.id === t.start) || standardStart(s);
  return { ort, abweichend: !!t.start && ort.id !== standardStart(s).id, bestaetigt: !!t.ok };
}

export const schaetzKm = (a, b) => Math.round((distanzM(a, b) / 1000) * UMWEGFAKTOR * 10) / 10;
const r1 = (x) => Math.round(x * 10) / 10;

// Termine, die eine Fahrt auslösen: mit Objekt-Koordinaten, nicht abgesagt, nicht Video, Telefon oder Büro
export function fahrtTermine(s, von, bis) {
  const tage = {};
  for (const e of s.events || []) {
    if (!e.tag || e.tag < von || e.tag > bis || e.status === 'abgesagt') continue;
    if (/video|telefon|büro/i.test(e.ort || '')) continue;
    const o = (s.objects || []).find((x) => x.id === e.objektId);
    if (o?.lat == null || o?.lng == null) continue;
    (tage[e.tag] ||= []).push({ e, o });
  }
  for (const l of Object.values(tage)) l.sort((a, b) => (a.e.start || '').localeCompare(b.e.start || ''));
  return tage;
}

export function kilometerbuch(s, von, bis) {
  const tage = fahrtTermine(s, von, bis);
  const fahrten = Object.keys(tage).sort().map((datum) => {
    const { ort, abweichend, bestaetigt } = startFuerTag(s, datum);
    const halte = tage[datum].map(({ e, o }) => ({ name: `${o.ort} (${e.titel})`, kurz: o.ort, objektId: o.id, zeit: e.start, lat: o.lat, lng: o.lng }));
    const punkte = [{ name: ort.name, kurz: ort.name, lat: ort.lat, lng: ort.lng }, ...halte, { name: ort.name + ' (Rückfahrt)', kurz: ort.name, lat: ort.lat, lng: ort.lng }];
    const etappen = [];
    for (let i = 1; i < punkte.length; i++) etappen.push({ von: punkte[i - 1].kurz, nach: punkte[i].kurz, km: schaetzKm(punkte[i - 1], punkte[i]) });
    const km = r1(etappen.reduce((a, x) => a + x.km, 0));
    return { datum, start: ort, abweichend, bestaetigt, halte, etappen, km, minuten: Math.round((km / KMH) * 60), geschaetzt: true };
  });
  return { fahrten, km: r1(fahrten.reduce((a, f) => a + f.km, 0)), offen: fahrten.filter((f) => !f.bestaetigt).length };
}

export function jahresSumme(s, jahr) {
  const kb = kilometerbuch(s, `${jahr}-01-01`, `${jahr}-12-31`);
  const monate = {};
  for (const f of kb.fahrten) { const m = f.datum.slice(0, 7); monate[m] = r1((monate[m] || 0) + f.km); }
  return { jahr, km: kb.km, fahrten: kb.fahrten.length, monate };
}

export function kilometerCsv(fahrten, pauschale = 0.3) {
  const dez = (x, d = 1) => x.toFixed(d).replace('.', ',');
  const z = [['Datum', 'Startort', 'Strecke', 'Anlass', 'km (geschätzt)', 'Pauschale (€)', 'Startort bestätigt', 'Hinweis'],
    ...fahrten.map((f) => [f.datum, f.start.name, [f.start.name, ...f.halte.map((h) => h.kurz), f.start.name].join(' → '), f.halte.map((h) => h.name).join(' / '), dez(f.km), dez(f.km * pauschale, 2), f.bestaetigt ? 'ja' : 'nein', `Schätzung: Luftlinie × ${String(UMWEGFAKTOR).replace('.', ',')}`])];
  return z.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
}
