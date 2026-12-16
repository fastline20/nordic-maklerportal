// Holt Infrastruktur aus OpenStreetMap (Overpass) für einen Punkt und lässt Vercel das Ergebnis 14 Tage zwischenspeichern.
// So fragt nicht jeder Aufruf die öffentlichen Overpass-Server, die bei Last mit 429 oder 504 antworten.
const SERVER = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];
const TAGS = ['amenity=school', 'amenity=kindergarten', 'amenity=childcare', 'shop=supermarket', 'shop=convenience', 'shop=bakery',
  'highway=bus_stop', 'railway=station', 'railway=halt', 'amenity=doctors', 'healthcare=doctor', 'amenity=pharmacy', 'leisure=park', 'leisure=playground'];

export default async function handler(req, res) {
  const lat = Number(req.query.lat), lng = Number(req.query.lng), r = Math.round(Number(req.query.r) || 1500);
  // Nur Schleswig-Holstein und Umgebung, Radius bis 3 km: das Werkzeug ist kein offener Overpass-Zugang.
  if (!(lat > 53 && lat < 55.2 && lng > 7.5 && lng < 11.8) || !(r >= 200 && r <= 3000)) {
    res.status(400).json({ fehler: 'Punkt oder Radius ungültig' });
    return;
  }
  const la = lat.toFixed(4), ln = lng.toFixed(4);
  const teile = TAGS.map((kv) => { const [k, v] = kv.split('='); return `nwr["${k}"="${v}"](around:${r},${la},${ln});`; }).join('');
  // Ein fester Ausschnitt um den Punkt macht die Abfrage schnell; around filtert danach auf den Kreis.
  const dLat = r / 111000, dLng = r / (111000 * Math.cos(lat * Math.PI / 180));
  const bbox = [lat - dLat, lng - dLng, lat + dLat, lng + dLng].map((x) => x.toFixed(5)).join(',');
  const q = encodeURIComponent(`[out:json][timeout:20][bbox:${bbox}];(${teile});out center 400;`);
  const fehler = [];
  for (const url of SERVER) {
    try {
      const antwort = await fetch(`${url}?data=${q}`, { signal: AbortSignal.timeout(22000), headers: { 'User-Agent': 'Maklerportal-Prototyp/0.3' } });
      const text = await antwort.text();
      if (!antwort.ok || text.trimStart().startsWith('<')) {
        const hinweis = (text.match(/<remark>([^<]{1,160})/) || text.match(/<p[^>]*>(?:<strong[^>]*>)?([^<]{4,160})/) || [])[1];
        fehler.push(`${new URL(url).host} ${antwort.status}${hinweis ? ' (' + hinweis.trim() + ')' : ''}`);
        continue;
      }
      const daten = JSON.parse(text);
      res.setHeader('Cache-Control', 'public, s-maxage=1209600, stale-while-revalidate=604800');
      res.status(200).json({ elements: daten.elements || [], quelle: new URL(url).host });
      return;
    } catch (e) {
      fehler.push(`${new URL(url).host} ${e.name === 'TimeoutError' ? 'Zeitüberschreitung' : 'nicht erreichbar'}`);
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(502).json({ fehler: fehler.join(', ') });
}
