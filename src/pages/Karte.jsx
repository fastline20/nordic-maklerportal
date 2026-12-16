import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { rampe, POS, NEG } from '../charts.jsx';
import { KARTEN, POI_ARTEN } from '../lib/geo.js';

const SYM = Object.fromEntries(POI_ARTEN.map((a) => [a.key, a]));
const fmt = (v) => Math.round(v).toLocaleString('de-DE');

// Zeichnet das Raster als ein geglättetes Bild (eine Zelle = ein Pixel, dann weich hochskaliert).
function rasterBild(raster, min, max) {
  if (typeof document === 'undefined' || !raster.length) return null;
  const dlat = raster[0].dlat, dlng = raster[0].dlng;
  let la0 = Infinity, la1 = -Infinity, ln0 = Infinity, ln1 = -Infinity;
  for (const z of raster) { la0 = Math.min(la0, z.lat); la1 = Math.max(la1, z.lat + dlat); ln0 = Math.min(ln0, z.lng); ln1 = Math.max(ln1, z.lng + dlng); }
  const ni = Math.round((la1 - la0) / dlat), nj = Math.round((ln1 - ln0) / dlng);
  if (!ni || !nj || ni > 400 || nj > 400) return null;
  const klein = document.createElement('canvas'); klein.width = nj; klein.height = ni;
  const k = klein.getContext('2d');
  for (const z of raster) {
    const t = (z.v - min) / (max - min || 1);
    k.fillStyle = rampe(0.08 + Math.max(0, Math.min(1, t)) * 0.92);
    k.fillRect(Math.round((z.lng - ln0) / dlng), ni - 1 - Math.round((z.lat - la0) / dlat), 1, 1);
  }
  const f = Math.max(4, Math.floor(800 / Math.max(ni, nj)));
  const gross = document.createElement('canvas'); gross.width = nj * f; gross.height = ni * f;
  const g = gross.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(klein, 0, 0, gross.width, gross.height);
  return { url: gross.toDataURL('image/png'), bounds: [[la0, ln0], [la1, ln1]] };
}

// Karte mit Hintergrund nach Wahl, Heatmap-Raster, Vergleichsobjekten, Radius und echter Infrastruktur.
export default function Karte({ zentrum, raster, rasterMin, rasterMax, rasterEinheit, rasterQuelle = '', vergleiche = [], radiusKm, pois = [], onKlick, onVergleich, objektLabel, hoehe = 480, basisStart = 'grau' }) {
  const el = useRef(null);
  const map = useRef(null);
  const ebenen = useRef({});
  const letzterRadius = useRef(null);
  const [basis, setBasis] = useState(basisStart);
  const [kachelFehler, setKachelFehler] = useState(false);

  useEffect(() => {
    if (map.current) return;
    const m = L.map(el.current, { zoomControl: true, scrollWheelZoom: true, attributionControl: true }).setView([zentrum.lat, zentrum.lng], 14);
    m.attributionControl.setPrefix(false);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current; if (!m) return;
    if (ebenen.current.basis) m.removeLayer(ebenen.current.basis);
    const k = KARTEN[basis];
    let fehler = 0;
    const t = L.tileLayer(k.url, { maxZoom: k.maxZoom, attribution: k.attribution, crossOrigin: true });
    t.on('tileerror', () => { fehler += 1; if (fehler === 6) { if (basis !== 'osm') { setKachelFehler(KARTEN[basis].label); setBasis('osm'); } else setKachelFehler('OpenStreetMap'); } });
    
    t.addTo(m); t.bringToBack();
    ebenen.current.basis = t;
  }, [basis]);

  useEffect(() => { map.current?.setView([zentrum.lat, zentrum.lng], map.current.getZoom()); }, [zentrum.lat, zentrum.lng]);

  useEffect(() => {
    const m = map.current; if (!m) return;
    const e = ebenen.current;
    ['raster', 'vgl', 'radius', 'infra', 'objekt'].forEach((k) => { if (e[k]) { m.removeLayer(e[k]); e[k] = null; } });
    if (raster?.length) {
      const g = L.layerGroup();
      const bild = rasterBild(raster, rasterMin, rasterMax);
      if (bild) L.imageOverlay(bild.url, bild.bounds, { opacity: 0.62, interactive: false, className: 'heat' }).addTo(g);
      for (const z of raster) {
        // unsichtbare Zellen nur für den Hinweis beim Überfahren; sichtbar ist das geglättete Bild
        L.rectangle([[z.lat, z.lng], [z.lat + z.dlat, z.lng + z.dlng]], { stroke: false, fillOpacity: 0, interactive: true })
          .bindTooltip(`<b>${fmt(z.v)} ${rasterEinheit}</b>${rasterQuelle ? `<br><span style="color:#6B6B66">${rasterQuelle}</span>` : ''}`, { sticky: true }).addTo(g);
      }
      g.addTo(m); e.raster = g;
    }
    if (radiusKm) {
      e.radius = L.circle([zentrum.lat, zentrum.lng], { radius: radiusKm * 1000, color: '#1D1D1B', weight: 1.5, dashArray: '6 6', fill: false, interactive: false }).addTo(m);
      if (letzterRadius.current !== radiusKm) { m.fitBounds(e.radius.getBounds(), { padding: [12, 12] }); letzterRadius.current = radiusKm; }
    }
    if (pois.length) {
      const g = L.layerGroup();
      // Nur die nächste Einrichtung je Art bekommt ein Symbol; alle übrigen sind kleine Punkte, damit die Karte lesbar bleibt.
      const naechste = new Set();
      const gesehen = new Set();
      for (const p of [...pois].sort((a, b) => a.m - b.m)) if (!gesehen.has(p.art)) { gesehen.add(p.art); naechste.add(p.id); }
      for (const p of pois) {
        if (naechste.has(p.id)) continue;
        L.circleMarker([p.lat, p.lng], { radius: 3, stroke: false, fillColor: '#1D1D1B', fillOpacity: 0.55 })
          .bindTooltip(`<b>${p.name}</b><br>${SYM[p.art]?.label || ''} · ${fmt(p.m)} m Luftlinie`).addTo(g);
      }
      for (const p of pois) {
        if (!naechste.has(p.id)) continue;
        const a = SYM[p.art];
        L.marker([p.lat, p.lng], { zIndexOffset: 500, icon: L.divIcon({ className: '', html: `<div class="poi">${a?.sym || '•'}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }) })
          .bindTooltip(`<b>${p.name}</b><br>nächste(r) ${a?.label || ''} · ${fmt(p.m)} m Luftlinie`).addTo(g);
      }
      g.addTo(m); e.infra = g;
    }
    if (vergleiche.length) {
      const g = L.layerGroup();
      for (const c of vergleiche) {
        const drin = c.aktiv !== false && !c.ausserhalb;
        L.circleMarker([c.lat, c.lng], { radius: 9, color: '#fff', weight: 2.5, fillColor: drin ? POS : '#8A9A9C', fillOpacity: drin ? 1 : 0.75 })
          .bindTooltip(`<b>${c.titel}</b><br>${fmt(c.preis)} € · ${c.wohnflaeche} m² · Bj. ${c.baujahr}<br>${fmt(c.preis / c.wohnflaeche)} €/m² · verkauft ${c.jahr}<br><span style="color:#6B6B66">${drin ? 'fließt ins Mittel' : c.ausserhalb ? 'außerhalb des Radius' : 'ausgeschlossen'} · Klick schaltet um</span>`)
          .on('click', (ev) => { L.DomEvent.stopPropagation(ev); onVergleich?.(c.id); }).addTo(g);
      }
      g.addTo(m); e.vgl = g;
    }
    e.objekt = L.marker([zentrum.lat, zentrum.lng], { icon: L.divIcon({ className: '', html: `<div class="objpin" style="background:${NEG}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] }), zIndexOffset: 1000 }).bindTooltip(`<b>${objektLabel || 'Bewertungsobjekt'}</b>`).addTo(m);
  }, [raster, rasterMin, rasterMax, vergleiche, radiusKm, pois, zentrum.lat, zentrum.lng]);

  useEffect(() => {
    const m = map.current; if (!m || !onKlick) return;
    const f = async (ev) => {
      const p = L.popup({ maxWidth: 280 }).setLatLng(ev.latlng).setContent('<span style="color:#6B6B66">Lage wird geprüft …</span>').openOn(m);
      const html = await onKlick(ev.latlng.lat, ev.latlng.lng);
      if (html) p.setContent(html); else m.closePopup(p);
    };
    m.on('click', f); return () => m.off('click', f);
  }, [onKlick]);

  return (
    <div className="mapwrap" style={{ height: hoehe }}>
      <div ref={el} className="map" style={{ height: '100%' }} />
      <div className="mapbase noprint">
        {Object.entries(KARTEN).map(([k, v]) => <button key={k} className={basis === k ? 'on' : ''} onClick={() => setBasis(k)}>{v.label}</button>)}
      </div>
      {kachelFehler && <div className="mapwarn">{kachelFehler === 'OpenStreetMap' && basis === 'osm' ? 'Die Kartendienste antworten gerade nicht. Später erneut öffnen.' : `${kachelFehler} antwortet gerade nicht, deshalb OpenStreetMap.`} <button className="linkbtn" onClick={() => setKachelFehler(false)}>ausblenden</button></div>}
    </div>
  );
}
