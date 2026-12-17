// Rechenkern der Übersicht: alles wird aus den Daten des Portals abgeleitet, nichts ist fest eingetragen.
import { passung } from './match.js';

// Erfahrungswerte, wie oft ein Objekt in dieser Phase noch zum Abschluss kommt (einstellbar, hier Vorgabe).
export const CHANCE = { Akquise: 0.15, Aufbereitung: 0.35, Vermarktung: 0.55, Besichtigung: 0.65, Reserviert: 0.85, Notar: 0.95, Verkauft: 1 };

const min = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const addTage = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

// "3,57 % inkl. USt" -> 0.0357
export function provisionSatz(text) {
  const m = String(text || '').match(/(\d+(?:[.,]\d+)?)\s*%/);
  return m ? Math.round(Number(m[1].replace(',', '.')) * 100) / 10000 : 0;
}

// Erwartete Provision je Objekt, gewichtet mit der Chance der Phase.
export function provisionsPrognose(s) {
  const zeilen = s.objects.filter((o) => o.status !== 'Verkauft').map((o) => {
    const geschaetzt = !o.preis;
    const basis = o.preis || o.wert?.wert || 0;
    const satz = provisionSatz(o.provision);
    const brutto = Math.round((basis * Math.round(satz * 10000)) / 10000);
    const chance = CHANCE[o.status] ?? 0.2;
    return { o, basis, geschaetzt, satz, brutto, chance, gewichtet: Math.round(brutto * chance) };
  }).filter((z) => z.basis > 0);
  const summe = (k) => zeilen.reduce((a, z) => a + z[k], 0);
  return { zeilen: zeilen.sort((a, b) => b.gewichtet - a.gewichtet), brutto: summe('brutto'), gewichtet: summe('gewichtet'), ohneWert: s.objects.filter((o) => o.status !== 'Verkauft' && !zeilen.some((z) => z.o.id === o.id)) };
}

// Freie Fenster an Werktagen zwischen von und bis, mit Puffer um jeden Termin (Fahrzeit).
export function freieFenster(events, start, { tage = 5, von = '09:00', bis = '18:00', dauer = 60, puffer = 30 } = {}) {
  const out = [];
  let tag = start; let werktage = 0;
  while (werktage < tage) {
    const wd = new Date(tag + 'T12:00:00').getDay();
    if (wd !== 0 && wd !== 6) {
      werktage++;
      const belegt = events.filter((e) => e.tag === tag && e.status !== 'abgesagt')
        .map((e) => [min(e.start) - puffer, min(e.start) + e.dauer + puffer]).sort((a, b) => a[0] - b[0]);
      let frei = min(von);
      const ende = min(bis);
      for (const [a, b] of belegt) {
        if (a - frei >= dauer) out.push({ tag, von: hhmm(frei), bis: hhmm(Math.min(a, ende)) });
        frei = Math.max(frei, b);
      }
      if (ende - frei >= dauer) out.push({ tag, von: hhmm(frei), bis: hhmm(ende) });
    }
    tag = addTage(tag, 1);
  }
  return out;
}

// Gespräche, in denen die letzte Nachricht vom Kunden kommt.
export function wartetAufAntwort(s) {
  return s.threads.map((th) => {
    const letzte = th.nachrichten.filter((n) => n.dir !== 'sys').at(-1);
    return letzte && letzte.dir === 'in' ? { th, letzte } : null;
  }).filter(Boolean);
}

// Suchkunden, denen ein passendes Objekt noch nicht angeboten wurde (ab 60 Punkten).
export function offeneTreffer(s, ab = 60) {
  const angeboten = new Set(s.angebote || []);
  const out = [];
  for (const p of s.suchprofile.filter((x) => x.aktiv)) {
    for (const o of s.objects.filter((x) => ['Vermarktung', 'Besichtigung'].includes(x.status))) {
      const pa = passung(p, o);
      if (pa && pa.punkte >= ab && !angeboten.has(p.contactId + ':' + o.id)) out.push({ p, o, punkte: pa.punkte });
    }
  }
  return out.sort((a, b) => b.punkte - a.punkte);
}

// Hinweise je Objekt, nach Regeln, die man nachlesen kann.
export function objektHinweise(s, h) {
  const out = [];
  const tageSeit = (iso) => Math.round((new Date(h + 'T12:00:00') - new Date(iso + 'T12:00:00')) / 864e5);
  for (const o of s.objects) {
    const amMarkt = ['Vermarktung', 'Besichtigung'].includes(o.status);
    const t = o.seit ? tageSeit(o.seit) : 0;
    if (amMarkt && t > 60) out.push({ o, stufe: 'gelb', text: `${t} Tage am Markt: Preis und Auftritt mit den Eigentümern besprechen` });
    if (amMarkt && o.views >= 500 && o.anfragen / o.views < 0.008) out.push({ o, stufe: 'gelb', text: `${o.views} Aufrufe, nur ${o.anfragen} Anfragen: Preis oder Titelbild prüfen` });
    if (amMarkt && o.anfragen >= 5 && o.besichtigungen / o.anfragen < 0.3) out.push({ o, stufe: 'grau', text: `${o.anfragen} Anfragen, ${o.besichtigungen} Besichtigungen: schneller Termine anbieten` });
    if (o.status !== 'Akquise' && /fehlt|unbekannt/i.test(o.energie || '') && !/nicht nötig/.test(o.energie || '')) out.push({ o, stufe: 'rot', text: 'Energieausweis fehlt: Pflichtangabe in Anzeigen (§ 87 GEG)' });
    if (amMarkt && !Object.values(o.portals || {}).some(Boolean)) out.push({ o, stufe: 'gelb', text: 'In Vermarktung, aber auf keinem Portal veröffentlicht' });
    if (o.status === 'Akquise' && !o.preis && !o.wert) out.push({ o, stufe: 'grau', text: 'Noch kein Angebotspreis: Wertermittlung abschließen' });
  }
  const rang = { rot: 0, gelb: 1, grau: 2 };
  return out.sort((a, b) => rang[a.stufe] - rang[b.stufe]);
}

// Termine der nächsten Tage, bei denen das Wetter zählt.
export const DRAUSSEN = ['Besichtigung', 'Bewertung', 'Akquise'];
export function aussenTermine(s, h, tage = 7) {
  const bis = addTage(h, tage);
  return s.events.filter((e) => e.tag >= h && e.tag < bis && e.status !== 'abgesagt' && (DRAUSSEN.includes(e.typ) || /shooting|drohne|foto/i.test(e.titel + ' ' + (e.vorbereitung || ''))))
    .map((e) => ({ e, o: s.objects.find((o) => o.id === e.objektId) })).filter((x) => x.o?.lat)
    .sort((a, b) => (a.e.tag + a.e.start).localeCompare(b.e.tag + b.e.start));
}

// Wetter zur Terminzeit aus den Stundenwerten des DWD (Bright Sky) bewerten.
export function wetterBewertung(stunden, e) {
  const ab = min(e.start); const bis = ab + (e.dauer || 60);
  const im = stunden.filter((w) => { const m = Number(w.timestamp.slice(11, 13)) * 60 + Number(w.timestamp.slice(14, 16)); return w.timestamp.slice(0, 10) === e.tag && m >= ab - 30 && m <= bis; });
  if (!im.length) return null;
  const max = (k) => Math.max(...im.map((w) => w[k] ?? 0));
  const temp = im.reduce((a, w) => a + (w.temperature ?? 0), 0) / im.length;
  const regen = im.reduce((a, w) => a + (w.precipitation ?? 0), 0);
  const chance = max('precipitation_probability');
  const boeen = max('wind_gust_speed');
  const drohne = /drohne|shooting/i.test(e.titel + ' ' + (e.vorbereitung || ''));
  let stufe = 'gut'; const gruende = [];
  if (regen >= 1 || chance >= 60) { stufe = 'schlecht'; gruende.push('Regen wahrscheinlich'); } else if (regen > 0.2 || chance >= 30) { stufe = 'mittel'; gruende.push('Schauer möglich'); }
  if (drohne && boeen >= 36) { stufe = 'schlecht'; gruende.push(`Böen bis ${Math.round(boeen)} km/h, zu viel für die Drohne`); } else if (boeen >= 50) { if (stufe === 'gut') stufe = 'mittel'; gruende.push(`Böen bis ${Math.round(boeen)} km/h`); }
  return { temp: Math.round(temp), regen: Math.round(regen * 10) / 10, chance, boeen: Math.round(boeen), icon: im[0].icon, stufe, gruende };
}
