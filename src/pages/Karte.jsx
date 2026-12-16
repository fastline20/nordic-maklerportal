import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { rampe, POS, NEG } from '../charts.jsx';
import { KARTEN, POI_ARTEN } from '../lib/geo.js';

const SYM = Object.fromEntries(POI_ARTEN.map((a) => [a.key, a]));
const fmt = (v) => Math.round(v).toLocaleString('de-DE');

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
    t.on('tileerror', () => { fehler += 1; if (fehler > 6) setKachelFehler(true); });
    t.on('tileload', () => setKachelFehler(false));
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
      for (const z of raster) {
        const t = (z.v - rasterMin) / (rasterMax - rasterMin || 1);
        L.rectangle([[z.lat, z.lng], [z.lat + z.dlat, z.lng + z.dlng]], { stroke: false, fillColor: rampe(0.08 + t * 0.92), fillOpacity: 0.5, interactive: true })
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
      for (const p of pois) {
        const a = SYM[p.art];
        L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="poi">${a?.sym || '•'}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }) })
          .bindTooltip(`<b>${p.name}</b><br>${a?.label || ''} · ${fmt(p.m)} m Luftlinie`).addTo(g);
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
      {kachelFehler && <div className="mapwarn">Kartenkacheln laden hier nicht. Im Testserver erscheinen sie; in der Vorschau sperrt der Browser externe Bilder.</div>}
    </div>
  );
}
