import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { rampe, POS, NEG } from '../charts.jsx';

// Karte mit Heatmap-Raster, Vergleichsobjekten, Radius und Infrastruktur.
export default function Karte({ zentrum, raster, rasterMin, rasterMax, rasterEinheit, vergleiche = [], radiusKm, infra = [], onKlick, onVergleich, objektLabel, hoehe = 460 }) {
  const el = useRef(null);
  const map = useRef(null);
  const ebenen = useRef({});

  useEffect(() => {
    if (map.current) return;
    const m = L.map(el.current, { zoomControl: true, scrollWheelZoom: true }).setView([zentrum.lat, zentrum.lng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap-Mitwirkende' }).addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => { map.current?.setView([zentrum.lat, zentrum.lng], map.current.getZoom()); }, [zentrum.lat, zentrum.lng]);

  useEffect(() => {
    const m = map.current; if (!m) return;
    const e = ebenen.current;
    ['raster', 'vgl', 'radius', 'infra', 'objekt'].forEach((k) => { if (e[k]) { m.removeLayer(e[k]); e[k] = null; } });
    if (raster?.length) {
      const g = L.layerGroup();
      for (const z of raster) {
        const t = (z.v - rasterMin) / (rasterMax - rasterMin || 1);
        L.rectangle([[z.lat, z.lng], [z.lat + z.dlat, z.lng + z.dlng]], { stroke: false, fillColor: rampe(t), fillOpacity: 0.55, interactive: true })
          .bindTooltip(`${z.v.toLocaleString('de-DE')} ${rasterEinheit} (Muster)`, { sticky: true }).addTo(g);
      }
      g.addTo(m); e.raster = g;
    }
    if (radiusKm) e.radius = L.circle([zentrum.lat, zentrum.lng], { radius: radiusKm * 1000, color: '#1D1D1B', weight: 1.5, dashArray: '5 5', fill: false, interactive: false }).addTo(m);
    if (vergleiche.length) {
      const g = L.layerGroup();
      for (const c of vergleiche) {
        const drin = c.aktiv !== false && !c.ausserhalb;
        L.circleMarker([c.lat, c.lng], { radius: 8, color: '#fff', weight: 2, fillColor: drin ? POS : '#8A9A9C', fillOpacity: drin ? 1 : 0.7 })
          .bindTooltip(`<b>${c.titel}</b><br>${c.preis.toLocaleString('de-DE')} € · ${c.wohnflaeche} m² · Bj. ${c.baujahr}<br>${Math.round(c.preis / c.wohnflaeche).toLocaleString('de-DE')} €/m² · ${c.jahr}<br><i>${drin ? 'im Mittel' : c.ausserhalb ? 'außerhalb Radius' : 'ausgeschlossen'} · Klick schaltet um</i>`)
          .on('click', () => onVergleich?.(c.id)).addTo(g);
      }
      g.addTo(m); e.vgl = g;
    }
    if (infra.length) {
      const g = L.layerGroup();
      const sym = { Schule: 'S', Kita: 'K', Einkauf: 'E', Bahnhof: 'B', Arzt: 'A' };
      for (const p of infra) L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div style="width:22px;height:22px;border-radius:6px;background:#1D1D1B;color:#fff;font:600 11px Poppins;display:grid;place-items:center">${sym[p.typ] || '•'}</div>`, iconSize: [22, 22] }) }).bindTooltip(`${p.typ}: ${p.name}`).addTo(g);
      g.addTo(m); e.infra = g;
    }
    e.objekt = L.marker([zentrum.lat, zentrum.lng], { icon: L.divIcon({ className: '', html: `<div style="width:18px;height:18px;border-radius:50%;background:${NEG};border:3px solid #fff;box-shadow:0 0 0 2px #1D1D1B"></div>`, iconSize: [18, 18] }), zIndexOffset: 1000 }).bindTooltip(objektLabel || 'Bewertungsobjekt').addTo(m);
  }, [raster, rasterMin, rasterMax, vergleiche, radiusKm, infra, zentrum.lat, zentrum.lng]);

  useEffect(() => {
    const m = map.current; if (!m || !onKlick) return;
    const f = (ev) => { const html = onKlick(ev.latlng.lat, ev.latlng.lng); if (html) L.popup().setLatLng(ev.latlng).setContent(html).openOn(m); };
    m.on('click', f); return () => m.off('click', f);
  }, [onKlick]);

  return <div ref={el} className="map" style={{ height: hoehe }} />;
}
