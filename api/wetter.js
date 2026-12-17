// Wettervorhersage des Deutschen Wetterdienstes (MOSMIX) über Bright Sky, kostenlos und ohne Schlüssel.
// Vercel speichert jede Antwort eine Stunde zwischen; zurück gehen nur die Stundenwerte, die die Übersicht braucht.
const FELDER = ['timestamp', 'temperature', 'precipitation', 'precipitation_probability', 'wind_speed', 'wind_gust_speed', 'condition', 'icon'];
const tagOk = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

export default async function handler(req, res) {
  const lat = Number(req.query.lat), lng = Number(req.query.lng);
  const von = req.query.von, bis = req.query.bis;
  // Nur Schleswig-Holstein und Umgebung, höchstens zehn Tage: kein offener Wetter-Zugang.
  const tage = tagOk(von) && tagOk(bis) ? (new Date(bis) - new Date(von)) / 864e5 : -1;
  if (!(lat > 53 && lat < 55.2 && lng > 7.5 && lng < 11.8) || !(tage >= 0 && tage <= 10)) {
    res.status(400).json({ fehler: 'Punkt oder Zeitraum ungültig' });
    return;
  }
  const url = `https://api.brightsky.dev/weather?lat=${lat.toFixed(3)}&lon=${lng.toFixed(3)}&date=${von}&last_date=${bis}T23:00&tz=Europe/Berlin`;
  try {
    const antwort = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Maklerportal-Prototyp/0.3' } });
    if (!antwort.ok) throw new Error('Bright Sky antwortet mit ' + antwort.status);
    const daten = await antwort.json();
    const stunden = (daten.weather || []).map((w) => Object.fromEntries(FELDER.map((k) => [k, w[k] ?? null])));
    const station = daten.sources?.[0]?.station_name || null;
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=1800');
    res.status(200).json({ stunden, station, quelle: 'Deutscher Wetterdienst (MOSMIX) über Bright Sky' });
  } catch (e) {
    res.status(502).json({ fehler: String(e.message || e).slice(0, 200) });
  }
}
