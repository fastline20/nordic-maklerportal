// Marktdaten für den Kreis Rendsburg-Eckernförde. Quelle: Grundstücksmarktbericht 2024 des Gutachterausschusses
// (Immobilienrichtwerte Stichtag 01.01.2025, Preisindex 2020 = 100). Werte für 2026 sind fortgeschrieben (Muster) und
// werden im Portal unter „Marktdaten“ gepflegt, sobald der neue Bericht erscheint.
export const MARKT = {
  stand: 'GMB 2024, Kreis RD-ECK; fortgeschrieben auf 12/2026 (Muster)',
  jahr: 2026,
  gnd: 80,
  bpi: 190,
  bpiHinweis: 'Baupreisindex Wohngebäude auf Basis 2010 = 100. 2024 rund 183 (2015 = 100: 163,3); 2026 fortgeschrieben.',
  regionalfaktor: 1.0,
  aussenanlagen: 5,
  grundMax: { efh: 1800, zfh: 1800, dhh: 800, rmh: 600 },
  bwk: { verwaltung: 351, instandhaltung: 13.8, mietausfall: 2, stand: '2025, nach VPI fortgeschrieben (Muster)' },
  irw: {
    Nord: { wert: 2600, baujahr: 1975, index: 117.3 },
    Rendsburg: { wert: 2200, baujahr: 1965, index: 117.3 },
    Ost: { wert: 2700, baujahr: 1980, index: 117.3 },
    West: { wert: 1950, baujahr: 1970, index: 117.3 },
    'Eckernförde': { wert: 3300, baujahr: 1975, index: 117.3 }
  },
  indexJahr: { 2019: 87.0, 2020: 100, 2021: 113.4, 2022: 130.2, 2023: 119.8, 2024: 117.3, 2025: 118.5, 2026: 119.6 },
  indexStichtag: 119.6,
  swfIndex: { 2020: 100, 2021: 113.0, 2022: 114.0, 2023: 100.5, 2024: 95.5 },
  mieten: { 'Eckernförde': 10.81, Nord: 11.23, Ost: 10.44, Rendsburg: 8.97, West: 8.73 },
  umsatz: { 2023: { vertraege: 2447, mio: 739 }, 2024: { vertraege: 2790, mio: 886 } },
  verkaeufe2024: { EFH: 1007, DHH: 185, REH: 56, RMH: 112, ZFH: 36, ETW: 516 }
};

// Bewertungsobjekt NI-1047 (Musterdaten)
export const OBJEKT_1047 = {
  id: 'NI-1047', titel: 'Doppelhaushälfte Rendsburg', region: 'Rendsburg', lat: 54.2968, lng: 9.6795,
  gebaeudeart: 'dhh', nhkTyp: '2.01', baujahr: 1998, wohnflaeche: 124, bgf: 205, grundstueck: 410,
  brw: 130, brwQuelle: 'BORIS-SH, Zone Rendsburg-Mastbrook (Musterwert)', brwZuschlag: 0,
  wohnlage: 'mittel', keller: 'voll', garage: 12000,
  stufen: { aussenwaende: 3, dach: 3, fenster: 3, innenwaende: 3, decken: 3, fussboden: 3, sanitaer: 2, heizung: 4, technik: 3 },
  mod: { heizung: 2, fenster: 1, bad: 0, dach: 0, fassade: 0, leitungen: 0, innenausbau: 1, grundriss: 0 },
  modPunkte: 4, miete: 9.2, mieteQuelle: 'Angebotsmieten Rendsburg 2024: 8,97 €/m² (GMB); Zuschlag für Haus mit Garten', liegenschaftszins: 2.0,
  swfLage: 0.95, swfManuell: '', gewichtung: { vgl: 60, sach: 30, ertrag: 10 },
  bog: [{ id: 'b1', art: 'instandhaltung', label: 'Feuchtigkeit im Keller-Abstellraum', kosten: 6000, faktor: 1 }]
};

// Vergleichskaufpreise (Muster; im Echtbetrieb aus Sprengnetter, Kaufpreissammlung oder eigenen Verkäufen)
export const VERGLEICHE = [
  { id: 'k1', titel: 'DHH Rendsburg-Hoheluft', jahr: 2026, preis: 318000, wohnflaeche: 118, baujahr: 1996, wohnlage: 'mittel', lat: 54.3012, lng: 9.6711, quelle: 'Kaufpreissammlung (Muster)' },
  { id: 'k2', titel: 'DHH Büdelsdorf', jahr: 2026, preis: 352000, wohnflaeche: 126, baujahr: 2001, wohnlage: 'gut', lat: 54.3185, lng: 9.6786, quelle: 'Sprengnetter (Muster)' },
  { id: 'k3', titel: 'REH Rendsburg-Neuwerk', jahr: 2025, preis: 296000, wohnflaeche: 121, baujahr: 1994, wohnlage: 'mittel', lat: 54.3071, lng: 9.6524, quelle: 'eigener Verkauf' },
  { id: 'k4', titel: 'DHH Westerrönfeld', jahr: 2026, preis: 389000, wohnflaeche: 130, baujahr: 2004, wohnlage: 'gut', lat: 54.2834, lng: 9.6402, quelle: 'Sprengnetter (Muster)' },
  { id: 'k5', titel: 'DHH Fockbek, unsaniert', jahr: 2025, preis: 214000, wohnflaeche: 115, baujahr: 1978, wohnlage: 'einfach', lat: 54.3049, lng: 9.5980, quelle: 'Kaufpreissammlung (Muster)' },
  { id: 'k6', titel: 'DHH Rendsburg-Mastbrook', jahr: 2026, preis: 331000, wohnflaeche: 124, baujahr: 1999, wohnlage: 'mittel', lat: 54.2925, lng: 9.6880, quelle: 'Sprengnetter (Muster)' },
  { id: 'k7', titel: 'DHH Osterrönfeld', jahr: 2024, preis: 305000, wohnflaeche: 122, baujahr: 1997, wohnlage: 'mittel', lat: 54.2899, lng: 9.7063, quelle: 'eigener Verkauf' },
  { id: 'k8', titel: 'REH Schacht-Audorf', jahr: 2025, preis: 279000, wohnflaeche: 112, baujahr: 1992, wohnlage: 'mittel', lat: 54.3150, lng: 9.7200, quelle: 'Kaufpreissammlung (Muster)' }
];

// Bodenrichtwertzonen als Raster (Muster für die Heatmap; im Echtbetrieb BORIS-SH)
export function brwRaster() {
  const zentren = [
    { lat: 54.3044, lng: 9.6631, v: 210 }, { lat: 54.3185, lng: 9.6786, v: 170 }, { lat: 54.2925, lng: 9.6880, v: 135 },
    { lat: 54.2834, lng: 9.6402, v: 150 }, { lat: 54.3049, lng: 9.5980, v: 95 }, { lat: 54.2899, lng: 9.7063, v: 140 }, { lat: 54.3150, lng: 9.7200, v: 120 }
  ];
  const zellen = [];
  for (let i = 0; i < 16; i++) for (let j = 0; j < 22; j++) {
    const lat = 54.272 + i * 0.0035, lng = 9.585 + j * 0.0068;
    let w = 0, s = 0;
    for (const z of zentren) { const d = Math.hypot((lat - z.lat) * 111, (lng - z.lng) * 65) + 0.4; const g = 1 / (d * d); w += g; s += g * z.v; }
    zellen.push({ lat, lng, dlat: 0.0035, dlng: 0.0068, v: Math.round(s / w / 5) * 5 });
  }
  return zellen;
}

// Kaufpreis-Heatmap €/m² Wohnfläche (Muster)
export function preisRaster() {
  return brwRaster().map((z) => ({ ...z, v: Math.round((1500 + z.v * 7.5) / 50) * 50 }));
}

export const INFRA = [
  { typ: 'Schule', name: 'Grundschule (Muster)', lat: 54.2990, lng: 9.6840 }, { typ: 'Kita', name: 'Kita (Muster)', lat: 54.2955, lng: 9.6760 },
  { typ: 'Einkauf', name: 'Supermarkt (Muster)', lat: 54.2995, lng: 9.6740 }, { typ: 'Bahnhof', name: 'Bahnhof Rendsburg', lat: 54.3085, lng: 9.6610 },
  { typ: 'Arzt', name: 'Ärztehaus (Muster)', lat: 54.3020, lng: 9.6690 }
];
