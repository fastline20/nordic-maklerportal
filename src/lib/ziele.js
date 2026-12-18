// Ziel-Zähler und Provisionsprognose (P20): beurkundete Verkäufe des Jahres plus offene Pipeline, gewichtet nach Phase.
// Provision immer für beide Seiten (Käufer und Verkäufer je 3,57 % inkl. USt), damit sie zur Jahreszielzahl passt.
import { pipeline } from './runde6.js';
import { CHANCE, provisionSatz } from './dashboard.js';

export function zielStand(s, h) {
  const p = pipeline(s, h);
  const jahr = p.jahr;
  const gezaehlt = (o) => ['Notar', 'Verkauft'].includes(o.status) && (o.phasen || []).some((x) => x.phase === 'Notar' && Number(x.ab.slice(0, 4)) === jahr);
  const zeilen = s.objects.filter((o) => !['Notar', 'Verkauft'].includes(o.status) || (o.status === 'Notar' && !gezaehlt(o))).map((o) => {
    const basis = o.preis || o.wert?.wert || 0;
    const satz = (provisionSatz(o.provision) || 0.0357) * 2;
    const brutto = Math.round(basis * satz);
    const chance = CHANCE[o.status] ?? 0.2;
    return { o, basis, geschaetzt: !o.preis, brutto, chance, gewichtet: Math.round(brutto * chance) };
  }).filter((z) => z.basis > 0).sort((a, b) => b.gewichtet - a.gewichtet);
  const gewichtet = zeilen.reduce((a, z) => a + z.gewichtet, 0);
  const erwarteteVerkaeufe = Math.round((p.abschluesse + zeilen.reduce((a, z) => a + z.chance, 0)) * 10) / 10;
  const ziel = { provision: p.ziel.provision || 0, verkaeufe: p.ziel.abschluesse || 0 };
  const hochrechnung = p.provIst + gewichtet;
  return {
    jahr, ziel, verkauft: p.abschluesse, provIst: p.provIst, soll: p.soll, imPlan: p.imPlan,
    zeilen, gewichtet, hochrechnung, erwarteteVerkaeufe,
    anteilVerkauft: ziel.verkaeufe ? Math.min(1, p.abschluesse / ziel.verkaeufe) : 0,
    anteilProvision: ziel.provision ? Math.min(1, p.provIst / ziel.provision) : 0,
    anteilHochrechnung: ziel.provision ? Math.min(1, hochrechnung / ziel.provision) : 0,
    luecke: Math.max(0, ziel.provision - hochrechnung),
    ohneWert: s.objects.filter((o) => !['Notar', 'Verkauft'].includes(o.status) && !(o.preis || o.wert?.wert))
  };
}

export function zielSatz(z) {
  const v = `Verkauft ${z.jahr}: ${z.verkauft} von ${z.ziel.verkaeufe}.`;
  if (!z.ziel.provision) return v;
  return z.luecke > 0
    ? `${v} Mit der gewichteten Pipeline fehlen noch rund ${Math.round(z.luecke / 1000).toLocaleString('de-DE')} Tsd. € zum Provisionsziel.`
    : `${v} Mit der gewichteten Pipeline ist das Provisionsziel erreichbar.`;
}
