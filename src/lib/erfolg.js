// Erfolgs-Cockpit: Website -> Anfrage -> Termin -> Auftrag, je Monat und je Quelle.
// Reine Logik ohne React. Besuche und Rechner-Nutzungen sind Musterwerte (im Echtbetrieb aus der Website-Statistik),
// Ads-Kosten trägt Nele je Monat ein.
import { kanalVon } from './anfragen.js';
import { provisionSatz } from './dashboard.js';

export const START = '2027-01';
export const SATZ_STANDARD = 0.0357; // je Seite inkl. USt
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export const monatsName = (m) => MONATE[Number(m.slice(5, 7)) - 1];
export const monatLang = (m) => monatsName(m) + ' ' + m.slice(0, 4);
const monatVon = (iso) => { if (!iso) return null; if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso.slice(0, 7); const d = new Date(iso); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };

export function plusMonate(m, n) {
  const j = Number(m.slice(0, 4)), mo = Number(m.slice(5, 7)) - 1 + n;
  const y = j + Math.floor(mo / 12), r = ((mo % 12) + 12) % 12;
  return y + '-' + String(r + 1).padStart(2, '0');
}
export function monate(von, bis) { const out = []; for (let m = von; m <= bis; m = plusMonate(m, 1)) out.push(m); return out; }

// Zeitraum ab Start bis heute, mindestens drei Monate (für die 3-Monats-Prüfung).
export function zeitraum(h, von = START) {
  const jetzt = h.slice(0, 7);
  const min = plusMonate(von, 2);
  return { von, bis: jetzt > min ? jetzt : min };
}

// Erwartete Provision aus einer Anfrage mit Auftrag: Mitte der Spanne, beide Seiten.
export function provisionAusAnfrage(a, satz = SATZ_STANDARD) {
  const basis = a.preis || (a.spanneVon && a.spanneBis ? (a.spanneVon + a.spanneBis) / 2 : 0);
  return Math.round(basis * satz * 2);
}
export function provisionAusObjekt(o) {
  const basis = o.kaufvertrag?.preis || o.preis || o.wert?.wert || 0;
  return Math.round(basis * (provisionSatz(o.provision) || SATZ_STANDARD) * 2);
}

// Alle Ereignisse als einheitliche Zeilen: { kanal, anfrage?: monat, termin?: monat, auftrag?: monat, provision }
export function ereignisse(s, { muster = true } = {}) {
  const out = [];
  const objektMitAnfrage = new Set();
  for (const a of s.anfragen || []) {
    const o = a.objektId ? (s.objects || []).find((x) => x.id === a.objektId) : null;
    if (o) objektMitAnfrage.add(o.id);
    const auftrag = a.status === 'Auftrag' || o ? monatVon(a.auftragAm || o?.auftragAm) : null;
    out.push({ kanal: kanalVon(a.quelle), anfrage: monatVon(a.zeitpunkt), termin: monatVon(a.terminAm), auftrag, provision: auftrag ? (o ? provisionAusObjekt(o) : provisionAusAnfrage(a)) : 0 });
  }
  for (const o of s.objects || []) {
    if (!o.quelle || !o.auftragAm || objektMitAnfrage.has(o.id)) continue;
    out.push({ kanal: o.quelle, anfrage: null, termin: null, auftrag: monatVon(o.auftragAm), provision: provisionAusObjekt(o) });
  }
  if (muster) for (const m of s.erfolg?.muster || []) out.push({ ...m, muster: true });
  return out;
}

// Kennzahlen je Monat.
export function monatsZahlen(s, { von = START, bis, muster = true } = {}) {
  const ev = ereignisse(s, { muster });
  const bisM = bis || von;
  const e = s.erfolg || {};
  return monate(von, bisM).map((m) => {
    const z = { monat: m, besuche: e.besuche?.[m] ?? null, rechner: e.rechner?.[m] ?? null, ads: Number(e.ads?.[m]) || 0, anfragen: {}, auftraege: {}, provision: {}, termine: 0, anfragenGesamt: 0, auftraegeGesamt: 0, provisionGesamt: 0 };
    for (const x of ev) {
      const n = x.anzahl || 1;
      if (x.anfrage === m) { z.anfragen[x.kanal] = (z.anfragen[x.kanal] || 0) + n; z.anfragenGesamt += n; }
      if (x.termin === m) z.termine += x.termine ?? n;
      if (x.auftrag === m) { const k = x.auftraege ?? n; z.auftraege[x.kanal] = (z.auftraege[x.kanal] || 0) + k; z.auftraegeGesamt += k; z.provision[x.kanal] = (z.provision[x.kanal] || 0) + x.provision; z.provisionGesamt += x.provision; }
    }
    const adsAnfragen = z.anfragen['Google Ads'] || 0, adsAuftraege = z.auftraege['Google Ads'] || 0;
    z.kostenJeAnfrage = z.ads && adsAnfragen ? Math.round(z.ads / adsAnfragen) : null;
    z.kostenJeAuftrag = z.ads && adsAuftraege ? Math.round(z.ads / adsAuftraege) : null;
    return z;
  });
}

// Summe über mehrere Monate, gleiche Form wie ein Monat.
export function summe(zahlen) {
  const z = { besuche: 0, rechner: 0, ads: 0, anfragen: {}, auftraege: {}, provision: {}, termine: 0, anfragenGesamt: 0, auftraegeGesamt: 0, provisionGesamt: 0 };
  for (const m of zahlen) {
    for (const k of ['besuche', 'rechner', 'ads', 'termine', 'anfragenGesamt', 'auftraegeGesamt', 'provisionGesamt']) z[k] += m[k] || 0;
    for (const k of ['anfragen', 'auftraege', 'provision']) for (const [q, v] of Object.entries(m[k])) z[k][q] = (z[k][q] || 0) + v;
  }
  const a = z.anfragen['Google Ads'] || 0, b = z.auftraege['Google Ads'] || 0;
  z.kostenJeAnfrage = z.ads && a ? Math.round(z.ads / a) : null;
  z.kostenJeAuftrag = z.ads && b ? Math.round(z.ads / b) : null;
  return z;
}

// Je Quelle über den Zeitraum: Anfragen, Aufträge, Provision, Quote.
export function jeQuelle(zahlen) {
  const s = summe(zahlen);
  const quellen = new Set([...Object.keys(s.anfragen), ...Object.keys(s.auftraege)]);
  return [...quellen].map((q) => ({ quelle: q, anfragen: s.anfragen[q] || 0, auftraege: s.auftraege[q] || 0, provision: s.provision[q] || 0, quote: s.anfragen[q] ? (s.auftraege[q] || 0) / s.anfragen[q] : null }))
    .sort((a, b) => b.provision - a.provision || b.anfragen - a.anfragen);
}

const zahl = (n, eins, mehr) => `${n === 0 ? 'keine' : n === 1 ? (eins === 'Anfrage' || eins === 'Besichtigung' ? 'eine' : 'ein') : n.toLocaleString('de-DE')} ${n === 1 ? eins : mehr}`;
const euro = (v) => Math.round(v).toLocaleString('de-DE') + ' €';

// Klare Sätze für die 3-Monats-Prüfung, wie Nele sie im Gespräch sagen würde.
export function pruefungSaetze(zahlen) {
  const saetze = zahlen.map((z) => {
    let t = `Im ${monatsName(z.monat)} ${z.anfragenGesamt === 1 ? 'kam' : 'kamen'} ${zahl(z.anfragenGesamt, 'Anfrage', 'Anfragen')} über die Website`;
    t += z.anfragenGesamt || z.auftraegeGesamt ? `, daraus ${zahl(z.termine, 'Termin', 'Termine')} und ${zahl(z.auftraegeGesamt, 'Auftrag', 'Aufträge')}.` : '.';
    if (z.provisionGesamt) t += ` Erwartete Provision: ${euro(z.provisionGesamt)}.`;
    if (z.ads) t += z.kostenJeAnfrage ? ` Google Ads kostete ${euro(z.ads)}, das sind ${euro(z.kostenJeAnfrage)} je Anfrage${z.kostenJeAuftrag ? ` und ${euro(z.kostenJeAuftrag)} je Auftrag` : ''}.` : ` Google Ads kostete ${euro(z.ads)}, brachte aber keine Anfrage.`;
    return t;
  });
  const g = summe(zahlen);
  const q = jeQuelle(zahlen);
  const fazit = [];
  if (zahlen.length) fazit.push(`Zusammen in ${zahlen.length} Monaten: ${zahl(g.anfragenGesamt, 'Anfrage', 'Anfragen')}, ${zahl(g.termine, 'Termin', 'Termine')}, ${zahl(g.auftraegeGesamt, 'Auftrag', 'Aufträge')} und ${euro(g.provisionGesamt)} erwartete Provision.`);
  const beste = q.find((x) => x.auftraege > 0);
  if (beste) fazit.push(`Die meiste Provision kam über ${beste.quelle}: ${zahl(beste.auftraege, 'Auftrag', 'Aufträge')} aus ${zahl(beste.anfragen, 'Anfrage', 'Anfragen')}, zusammen ${euro(beste.provision)}.`);
  const ads = q.find((x) => x.quelle === 'Google Ads');
  if (g.ads) {
    if (ads?.auftraege) {
      const jeAuftrag = ads.provision / ads.auftraege;
      fazit.push(`Google Ads: ${euro(g.ads)} Kosten, ${euro(g.kostenJeAuftrag)} je Auftrag bei rund ${euro(jeAuftrag)} Provision je Auftrag. ${jeAuftrag > g.kostenJeAuftrag * 3 ? 'Das lohnt sich, weiterlaufen lassen.' : 'Das ist knapp, Anzeigen und Budget prüfen.'}`);
    } else fazit.push(`Google Ads: ${euro(g.ads)} Kosten, bisher kein Auftrag daraus. Anzeigen und Zielseite prüfen, bevor das Budget weiterläuft.`);
  }
  if (g.besuche && g.anfragenGesamt) fazit.push(`Von ${g.besuche.toLocaleString('de-DE')} Besuchen auf der Website hat etwa jeder ${Math.round(g.besuche / g.anfragenGesamt)}. eine Anfrage geschickt.`);
  return { saetze, fazit };
}

// CSV für Excel (Semikolon, deutsche Zahlen).
export function erfolgCsv(zahlen, quellen) {
  const kopf = ['Monat', 'Besuche', 'Rechner-Nutzungen', 'Anfragen gesamt', ...quellen.map((q) => 'Anfragen ' + q), 'Termine', 'Aufträge gesamt', ...quellen.map((q) => 'Aufträge ' + q), 'Provision erwartet (€)', ...quellen.map((q) => 'Provision ' + q + ' (€)'), 'Ads-Kosten (€)', 'Kosten je Ads-Anfrage (€)', 'Kosten je Ads-Auftrag (€)'];
  const f = (v) => (v == null ? '' : String(v));
  const zeilen = zahlen.map((z) => [monatLang(z.monat), f(z.besuche), f(z.rechner), z.anfragenGesamt, ...quellen.map((q) => z.anfragen[q] || 0), z.termine, z.auftraegeGesamt, ...quellen.map((q) => z.auftraege[q] || 0), z.provisionGesamt, ...quellen.map((q) => z.provision[q] || 0), z.ads, f(z.kostenJeAnfrage), f(z.kostenJeAuftrag)]);
  const esc = (v) => (/[;"\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  return [kopf, ...zeilen].map((r) => r.map(esc).join(';')).join('\n');
}

// Musterdaten für die Vorschau der ersten drei Monate (aggregiert je Monat und Quelle).
export function musterErfolg() {
  const r = (monat, kanal, anzahl, termine, auftraege, provision) => ({ kanal, anfrage: monat, termin: termine ? monat : null, auftrag: auftraege ? monat : null, anzahl, termine, auftraege, provision });
  return {
    besuche: { '2027-01': 1240, '2027-02': 1385, '2027-03': 1610 },
    rechner: { '2027-01': 86, '2027-02': 97, '2027-03': 121 },
    ads: { '2027-01': 450, '2027-02': 450, '2027-03': 600 },
    muster: [
      r('2027-01', 'Google Ads', 3, 1, 1, 21400), r('2027-01', 'Google organisch', 2, 1, 0, 0), r('2027-01', 'Instagram', 1, 0, 0, 0), r('2027-01', 'Empfehlung', 1, 1, 1, 27100),
      r('2027-02', 'Google Ads', 4, 2, 1, 23900), r('2027-02', 'Google organisch', 2, 1, 1, 19300), r('2027-02', 'QR Objektschild', 2, 1, 0, 0), r('2027-02', 'Instagram', 1, 0, 0, 0),
      r('2027-03', 'Google Ads', 5, 2, 2, 46400), r('2027-03', 'Google organisch', 3, 1, 1, 22100), r('2027-03', 'Instagram', 2, 1, 0, 0), r('2027-03', 'QR Objektschild', 1, 1, 1, 30700), r('2027-03', 'Empfehlung', 1, 0, 0, 0)
    ]
  };
}
