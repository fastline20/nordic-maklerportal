// Freie, echte Geodaten ohne Schlüssel und ohne Kosten.
// - Hintergrundkarten: basemap.de (BKG, CC BY 4.0) und OpenStreetMap (ODbL).
// - Infrastruktur: OpenStreetMap über die Overpass API (fair use, Ergebnis wird im Browser zwischengespeichert).
// - Adresssuche: Nominatim (OpenStreetMap), höchstens eine Anfrage pro Sekunde, nur auf Klick.
// Bodenrichtwerte aus BORIS-SH sind kostenfrei einsehbar (DANord), dürfen aber ohne Vereinbarung mit dem LVermGeo SH
// nicht dauerhaft in eine Anwendung eingebunden werden. Deshalb nur als Link.

const JAHR = new Date().getFullYear();

export const KARTEN = {
  grau: {
    label: 'Karte grau',
    url: 'https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_grau/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png',
    maxZoom: 19,
    attribution: `© <a href="https://www.bkg.bund.de" target="_blank" rel="noreferrer">GeoBasis-DE / BKG</a> (${JAHR}) <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>`
  },
  farbe: {
    label: 'Karte farbig',
    url: 'https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png',
    maxZoom: 19,
    attribution: `© <a href="https://www.bkg.bund.de" target="_blank" rel="noreferrer">GeoBasis-DE / BKG</a> (${JAHR}) <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>`
  },
  osm: {
    label: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap-Mitwirkende</a>'
  }
};

// Kategorien der Infrastruktur mit OSM-Merkmalen. Gehzeit bei 80 m pro Minute (Luftlinie × 1,3 Umwegfaktor).
export const POI_ARTEN = [
  { key: 'schule', label: 'Schule', sym: 'S', q: ['amenity=school'] },
  { key: 'kita', label: 'Kita', sym: 'K', q: ['amenity=kindergarten', 'amenity=childcare'] },
  { key: 'einkauf', label: 'Lebensmittel', sym: 'E', q: ['shop=supermarket', 'shop=convenience', 'shop=bakery'] },
  { key: 'bus', label: 'Bushaltestelle', sym: 'H', q: ['highway=bus_stop'] },
  { key: 'bahn', label: 'Bahnhof', sym: 'B', q: ['railway=station', 'railway=halt'] },
  { key: 'arzt', label: 'Arzt', sym: 'A', q: ['amenity=doctors', 'healthcare=doctor'] },
  { key: 'apotheke', label: 'Apotheke', sym: 'Ap', q: ['amenity=pharmacy'] },
  { key: 'gruen', label: 'Park, Spielplatz', sym: 'P', q: ['leisure=park', 'leisure=playground'] }
];

export function distanzM(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const gehMinuten = (m) => Math.max(1, Math.round((m * 1.3) / 80));

function overpassQuery(lat, lng, radius) {
  const teile = POI_ARTEN.flatMap((a) => a.q.map((kv) => { const [k, v] = kv.split('='); return `nwr["${k}"="${v}"](around:${radius},${lat},${lng});`; }));
  const dLat = radius / 111000, dLng = radius / (111000 * Math.cos(lat * Math.PI / 180));
  const bbox = [lat - dLat, lng - dLng, lat + dLat, lng + dLng].map((x) => x.toFixed(5)).join(',');
  return `[out:json][timeout:20][bbox:${bbox}];(${teile.join('')});out center 400;`;
}

function artVon(tags) {
  for (const a of POI_ARTEN) for (const kv of a.q) { const [k, v] = kv.split('='); if (tags[k] === v) return a.key; }
  return null;
}

const SPEICHER = 'nordic-poi-v1';
function cacheLesen() { try { return JSON.parse(localStorage.getItem(SPEICHER) || '{}'); } catch { return {}; } }
function cacheSchreiben(c) { try { localStorage.setItem(SPEICHER, JSON.stringify(c)); } catch { /* voll: egal */ } }

// Lädt echte Infrastruktur im Umkreis (Standard 1.500 m). Ergebnis: { quelle, stand, pois: [{art, name, lat, lng, m}] }
export async function infrastruktur(punkt, radius = 1500, { signal } = {}) {
  const key = `${punkt.lat.toFixed(4)},${punkt.lng.toFixed(4)},${radius}`;
  const cache = cacheLesen();
  const alt = cache[key];
  if (alt && Date.now() - alt.t < 1000 * 60 * 60 * 24 * 14) return { ...alt.d, ausCache: true };
  let json = null, fehler = null;
  // Zuerst über den eigenen Zwischenspeicher auf Vercel (api/poi.js), dann direkt bei den Overpass-Servern.
  const wege = [`/api/poi?lat=${punkt.lat.toFixed(4)}&lng=${punkt.lng.toFixed(4)}&r=${radius}`];
  const daten = encodeURIComponent(overpassQuery(punkt.lat, punkt.lng, radius));
  for (const url of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']) wege.push(`${url}?data=${daten}`);
  for (const url of wege) {
    try {
      const res = await fetch(url, { signal });
      const text = await res.text();
      if (!res.ok || !text.trimStart().startsWith('{')) {
        let hinweis = '';
        try { hinweis = JSON.parse(text).fehler || ''; } catch { /* keine JSON-Antwort */ }
        throw new Error(hinweis || `${url.startsWith('/') ? 'Zwischenspeicher' : new URL(url).host}: ${res.status}`);
      }
      json = JSON.parse(text);
      break;
    } catch (e) { if (e.name === 'AbortError') throw e; fehler = e; }
  }
  if (!json) throw fehler || new Error('Overpass nicht erreichbar');
  const pois = [];
  for (const el of json.elements || []) {
    const lat = el.lat ?? el.center?.lat, lng = el.lon ?? el.center?.lon;
    const art = artVon(el.tags || {});
    if (lat == null || !art) continue;
    pois.push({ id: el.type[0] + el.id, art, name: el.tags.name || POI_ARTEN.find((a) => a.key === art).label, lat, lng, m: Math.round(distanzM(punkt, { lat, lng })) });
  }
  pois.sort((a, b) => a.m - b.m);
  const d = { quelle: 'OpenStreetMap (Overpass API)', stand: new Date().toISOString().slice(0, 10), radius, pois };
  cache[key] = { t: Date.now(), d };
  const keys = Object.keys(cache);
  if (keys.length > 40) delete cache[keys[0]];
  cacheSchreiben(cache);
  return d;
}

// Nächster Treffer je Kategorie
export function naechsteJeArt(pois) {
  return POI_ARTEN.map((a) => ({ ...a, poi: pois.find((p) => p.art === a.key) || null, anzahl: pois.filter((p) => p.art === a.key).length }));
}

// Einfache Lagenote aus der Infrastruktur (nur Orientierung, kein amtlicher Wert)
export function lagePunkte(pois) {
  const ziel = { schule: 1200, kita: 800, einkauf: 600, bus: 400, bahn: 2500, arzt: 1000, apotheke: 1000, gruen: 600 };
  let summe = 0;
  const einzel = POI_ARTEN.map((a) => {
    const p = pois.find((x) => x.art === a.key);
    const s = !p ? 0 : p.m <= ziel[a.key] ? 1 : p.m <= ziel[a.key] * 2 ? 0.5 : 0.2;
    summe += s;
    return { key: a.key, s };
  });
  return { punkte: Math.round((summe / POI_ARTEN.length) * 100), einzel };
}

// Adresssuche über Nominatim. Nur auf ausdrücklichen Klick, nie beim Tippen.
export async function adresseSuchen(text) {
  const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=de&accept-language=de&q=' + encodeURIComponent(text);
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Adresssuche nicht erreichbar');
  const arr = await res.json();
  return arr.map((r) => ({ name: r.display_name, lat: Number(r.lat), lng: Number(r.lon) }));
}

// Link zur amtlichen Bodenrichtwertauskunft (kostenfrei einsehbar)
export const DANORD_BORIS = 'https://danord.gdi-sh.de/viewer/resources/apps/VBORIS/index.html';

// Preisfläche aus Vergleichsobjekten (inverse Distanzgewichtung), nur innerhalb des Suchradius
export function preisflaeche(zentrum, punkte, radiusKm, zellen = 36) {
  if (punkte.length < 3) return [];
  const dLat = radiusKm / 111, dLng = radiusKm / (111 * Math.cos(zentrum.lat * Math.PI / 180));
  const sLat = (2 * dLat) / zellen, sLng = (2 * dLng) / zellen;
  const out = [];
  for (let i = 0; i < zellen; i++) for (let j = 0; j < zellen; j++) {
    const lat = zentrum.lat - dLat + i * sLat, lng = zentrum.lng - dLng + j * sLng;
    const mitte = { lat: lat + sLat / 2, lng: lng + sLng / 2 };
    if (distanzM(zentrum, mitte) > radiusKm * 1000) continue;
    let w = 0, s = 0;
    for (const p of punkte) { const d = distanzM(mitte, p) / 1000 + 0.3; const g = 1 / (d * d); w += g; s += g * p.v; }
    out.push({ lat, lng, dlat: sLat, dlng: sLng, v: Math.round(s / w / 10) * 10 });
  }
  return out;
}
