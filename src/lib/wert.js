// Rechenkern Wertermittlung nach ImmoWertV 2021 (Marktwerteinschätzung des Maklers, kein Gutachten nach § 194 BauGB).
// Jede Zahl liefert ihre Herleitung mit: { wert, formel, quelle }.

export const QUELLEN = {
  immowertv: 'ImmoWertV 2021 (BGBl. I 2021, 2805)',
  anlage1: 'ImmoWertV Anlage 1: Gesamtnutzungsdauer Ein-/Zweifamilienhäuser 80 Jahre',
  anlage2: 'ImmoWertV Anlage 2: Modernisierungspunkte und modifizierte Restnutzungsdauer',
  anlage3: 'ImmoWertV Anlage 3: Bewirtschaftungskosten, jährlich nach VPI fortgeschrieben',
  anlage4: 'ImmoWertV Anlage 4: Normalherstellungskosten 2010 (NHK 2010)',
  gmb: 'Grundstücksmarktbericht 2024, Gutachterausschuss Kreis Rendsburg-Eckernförde',
  bpi: 'Destatis, Baupreisindex Neubau Wohngebäude',
  muster: 'Musterwert im Prototyp, vor dem Einsatz durch echte Daten ersetzen'
};

// NHK 2010 in €/m² BGF je Standardstufe 1–5 (Auszug; vor dem Einsatz gegen Anlage 4 prüfen)
export const NHK = {
  '1.01': { label: 'Freistehend, Keller, EG, ausgebautes Dach', k: [655, 725, 835, 1005, 1260] },
  '1.02': { label: 'Freistehend, Keller, EG, nicht ausgebautes Dach', k: [545, 605, 695, 840, 1050] },
  '1.03': { label: 'Freistehend, Keller, EG, Flachdach', k: [705, 785, 900, 1085, 1360] },
  '1.21': { label: 'Freistehend, ohne Keller, EG, ausgebautes Dach', k: [790, 875, 1005, 1215, 1515] },
  '2.01': { label: 'Doppel-/Reihenendhaus, Keller, EG, ausgebautes Dach', k: [615, 685, 785, 945, 1180] },
  '2.21': { label: 'Doppel-/Reihenendhaus, ohne Keller, EG, ausgebautes Dach', k: [740, 825, 945, 1140, 1425] },
  '3.01': { label: 'Reihenmittelhaus, Keller, EG, ausgebautes Dach', k: [575, 640, 735, 885, 1105] }
};

// Wägungsanteile der Gebäudeteile für die Standardstufe (NHK 2010)
export const GEBAEUDETEILE = [
  ['aussenwaende', 'Außenwände', 0.23], ['dach', 'Dach', 0.15], ['fenster', 'Fenster und Außentüren', 0.11],
  ['innenwaende', 'Innenwände und -türen', 0.11], ['decken', 'Decken und Treppen', 0.11], ['fussboden', 'Fußböden', 0.05],
  ['sanitaer', 'Sanitär', 0.09], ['heizung', 'Heizung', 0.09], ['technik', 'Sonstige Technik', 0.06]
];

export const MODERNISIERUNG = [
  ['dach', 'Dach erneuert, mit Dämmung', 4], ['fenster', 'Fenster und Außentüren', 2], ['leitungen', 'Leitungen (Strom, Gas, Wasser, Abwasser)', 2],
  ['heizung', 'Heizung', 2], ['fassade', 'Außenwände gedämmt', 4], ['bad', 'Bäder', 2], ['innenausbau', 'Innenausbau (Decken, Böden, Treppen)', 2], ['grundriss', 'Grundriss wesentlich verbessert', 2]
];

// Anlage 2, Tabelle 3: a, b, c und relatives Alter, ab dem modifiziert wird
const RND_KOEFF = [
  [1.25, 2.625, 1.525, 60], [1.25, 2.625, 1.525, 60], [1.0767, 2.2757, 1.3878, 55], [0.9033, 1.9263, 1.2505, 55], [0.73, 1.577, 1.1133, 40],
  [0.6725, 1.4578, 1.085, 35], [0.615, 1.3385, 1.0567, 30], [0.5575, 1.2193, 1.0283, 25], [0.5, 1.1, 1.0, 20], [0.466, 1.027, 0.9906, 19],
  [0.432, 0.954, 0.9811, 18], [0.398, 0.881, 0.9717, 17], [0.364, 0.808, 0.9622, 16], [0.33, 0.735, 0.9528, 15], [0.304, 0.676, 0.9506, 14],
  [0.278, 0.617, 0.9485, 13], [0.252, 0.558, 0.9463, 12], [0.226, 0.499, 0.9442, 11], [0.2, 0.44, 0.942, 10], [0.2, 0.44, 0.942, 10], [0.2, 0.44, 0.942, 10]
];

// Sachwertfaktor-Regression GMB 2024 Kreis RD-ECK (Niveau Nord/Ost), vorSW in €
const SWF_REG = {
  efh: [1.6109, -0.0000029, 4.47796e-12, -2.4638e-18],
  dhh: [1.4616, -0.00000186, 2.19332e-12, -9.8013e-19],
  rmh: [2.2662, -0.00000435, -1.072e-12, 9.93036e-18]
};

export const modGrad = (p) => (p <= 1 ? 'nicht modernisiert' : p <= 5 ? 'kleine Modernisierungen' : p <= 10 ? 'mittlerer Grad' : p <= 17 ? 'überwiegend modernisiert' : 'umfassend modernisiert');

export function restnutzungsdauer(alter, gnd, punkte) {
  const p = Math.max(0, Math.min(20, Math.round(punkte)));
  const [a, b, c, schwelle] = RND_KOEFF[p];
  const rel = (alter / gnd) * 100;
  if (rel < schwelle) return { wert: Math.max(gnd - alter, 0), formel: `GND ${gnd} − Alter ${alter} (relatives Alter ${rel.toFixed(0)} % unter ${schwelle} %)`, quelle: QUELLEN.anlage2 };
  const rnd = a * (alter * alter) / gnd - b * alter + c * gnd;
  const max = gnd * 0.7;
  const wert = Math.max(0, Math.min(rnd, Math.max(max, gnd - alter)));
  return { wert, formel: `${a} × ${alter}² / ${gnd} − ${b} × ${alter} + ${c} × ${gnd} = ${rnd.toFixed(1)} Jahre (${p} Modernisierungspunkte)`, quelle: QUELLEN.anlage2 };
}

export function kostenkennwert(typ, stufen) {
  const n = NHK[typ];
  let kkw = 0, stufe = 0;
  for (const [key, , w] of GEBAEUDETEILE) {
    const s = Math.max(1, Math.min(5, Number(stufen[key] || 3)));
    kkw += w * n.k[Math.floor(s) - 1] + w * (s % 1) * ((n.k[Math.min(4, Math.floor(s))] || n.k[4]) - n.k[Math.floor(s) - 1]);
    stufe += w * s;
  }
  return { wert: kkw, stufe, formel: `Σ Wägungsanteil × NHK-Wert je Gebäudeteil, Typ ${typ}, Standardstufe Ø ${stufe.toFixed(2)}`, quelle: QUELLEN.anlage4 };
}

export const barwertfaktor = (p, n) => { const q = 1 + p; if (n <= 0) return 0; if (p === 0) return n; return (Math.pow(q, n) - 1) / (Math.pow(q, n) * (q - 1)); };
export const abzinsung = (p, n) => 1 / Math.pow(1 + p, n);

export function bodenwert(o, m) {
  const flaecheMax = m.grundMax[o.gebaeudeart] || 800;
  const normal = Math.min(o.grundstueck, flaecheMax);
  const mehr = Math.max(0, o.grundstueck - flaecheMax);
  const lage = 1 + (o.brwZuschlag || 0) / 100;
  const bw = normal * o.brw * lage + mehr * o.brw * 0.2;
  const schritte = [
    { label: 'Bodenrichtwert', wert: o.brw, einheit: '€/m²', quelle: o.brwQuelle || QUELLEN.muster },
    { label: `Fläche bis ${flaecheMax} m² × BRW${lage !== 1 ? ' × ' + lage.toFixed(2) + ' (Lage)' : ''}`, wert: normal * o.brw * lage, einheit: '€' }
  ];
  if (mehr > 0) schritte.push({ label: `Mehrfläche ${mehr} m² mit 20 % des BRW (GMB-Modell)`, wert: mehr * o.brw * 0.2, einheit: '€', quelle: QUELLEN.gmb });
  return { wert: bw, schritte };
}

export function sachwert(o, m) {
  const alter = m.jahr - o.baujahr;
  const rnd = restnutzungsdauer(alter, m.gnd, o.modPunkte);
  const kkw = kostenkennwert(o.nhkTyp, o.stufen);
  const hk = kkw.wert * o.bgf * (m.bpi / 100) * m.regionalfaktor;
  const awm = rnd.wert / m.gnd;
  const gebaeude = hk * awm;
  const aussen = gebaeude * (m.aussenanlagen / 100);
  const bw = bodenwert(o, m);
  const vor = gebaeude + aussen + (o.garage || 0) + bw.wert;
  const reg = SWF_REG[o.gebaeudeart === 'efh' || o.gebaeudeart === 'zfh' ? 'efh' : o.gebaeudeart] || SWF_REG.efh;
  const swfReg = reg[0] + reg[1] * vor + reg[2] * vor * vor + reg[3] * vor * vor * vor;
  const swf = o.swfManuell ? Number(o.swfManuell) : swfReg * (o.swfLage || 1) * (o.gebaeudeart === 'zfh' ? 1.05 : 1);
  const markt = vor * swf;
  return {
    wert: markt, vor, swf, swfReg, rnd: rnd.wert, alter, awm, hk, kkw: kkw.wert, stufe: kkw.stufe, gebaeude, aussen, bw: bw.wert,
    schritte: [
      { label: `Kostenkennwert NHK 2010 (Typ ${o.nhkTyp}, Stufe ${kkw.stufe.toFixed(2)})`, wert: kkw.wert, einheit: '€/m² BGF', quelle: QUELLEN.anlage4, formel: kkw.formel },
      { label: `× BGF ${o.bgf} m² × Baupreisindex ${m.bpi}/100 × Regionalfaktor ${m.regionalfaktor}`, wert: hk, einheit: '€', quelle: QUELLEN.bpi },
      { label: `Restnutzungsdauer ${rnd.wert.toFixed(0)} von ${m.gnd} Jahren (Alter ${alter})`, wert: rnd.wert, einheit: 'Jahre', quelle: rnd.quelle, formel: rnd.formel },
      { label: `× Alterswertminderungsfaktor ${awm.toFixed(3)} (linear, RND/GND)`, wert: gebaeude, einheit: '€', quelle: QUELLEN.immowertv + ' § 38' },
      { label: `+ Außenanlagen ${m.aussenanlagen} %`, wert: aussen, einheit: '€', quelle: QUELLEN.gmb },
      ...(o.garage ? [{ label: '+ Garage (Zeitwert)', wert: o.garage, einheit: '€' }] : []),
      { label: '+ Bodenwert', wert: bw.wert, einheit: '€' },
      { label: '= vorläufiger Sachwert', wert: vor, einheit: '€', summe: true },
      { label: o.swfManuell ? `× Sachwertfaktor ${swf.toFixed(3)} (von Hand)` : `× Sachwertfaktor ${swf.toFixed(3)} (Regression ${swfReg.toFixed(3)} × Lage ${o.swfLage || 1})`, wert: swf, einheit: '', quelle: QUELLEN.gmb },
      { label: '= marktangepasster Sachwert', wert: markt, einheit: '€', summe: true }
    ]
  };
}

export function ertragswert(o, m) {
  const alter = m.jahr - o.baujahr;
  const rnd = restnutzungsdauer(alter, m.gnd, o.modPunkte).wert;
  const rohertrag = o.miete * o.wohnflaeche * 12 + (o.garageMiete || 0) * 12;
  const verwaltung = m.bwk.verwaltung;
  const instand = m.bwk.instandhaltung * o.wohnflaeche;
  const ausfall = rohertrag * m.bwk.mietausfall / 100;
  const bwk = verwaltung + instand + ausfall;
  const reinertrag = rohertrag - bwk;
  const bw = bodenwert(o, m).wert;
  const p = o.liegenschaftszins / 100;
  const verzinsung = bw * p;
  const gebRE = reinertrag - verzinsung;
  const v = barwertfaktor(p, rnd);
  const geb = Math.max(gebRE, 0) * v;
  const wert = geb + bw;
  return {
    wert, rohertrag, bwk, reinertrag, v, rnd, rohertragsfaktor: wert / rohertrag,
    schritte: [
      { label: `Rohertrag: ${o.miete.toFixed(2)} €/m² × ${o.wohnflaeche} m² × 12`, wert: rohertrag, einheit: '€/Jahr', quelle: o.mieteQuelle || 'Angebotsmieten 2024 laut GMB, Mietspiegel' },
      { label: `− Verwaltung ${verwaltung} € + Instandhaltung ${m.bwk.instandhaltung} €/m² + Mietausfall ${m.bwk.mietausfall} %`, wert: -bwk, einheit: '€/Jahr', quelle: QUELLEN.anlage3 },
      { label: '= Reinertrag', wert: reinertrag, einheit: '€/Jahr', summe: true },
      { label: `− Bodenwertverzinsung ${o.liegenschaftszins} % × ${Math.round(bw).toLocaleString('de-DE')} €`, wert: -verzinsung, einheit: '€/Jahr' },
      { label: `× Barwertfaktor ${v.toFixed(2)} (${o.liegenschaftszins} %, RND ${rnd.toFixed(0)} Jahre)`, wert: geb, einheit: '€', formel: '(qⁿ − 1) / (qⁿ × (q − 1)), q = 1 + Liegenschaftszins', quelle: QUELLEN.immowertv + ' § 34' },
      { label: '+ Bodenwert', wert: bw, einheit: '€' },
      { label: '= Ertragswert', wert, einheit: '€', summe: true }
    ]
  };
}

// Vergleichswert über Immobilienrichtwert (Vergleichsfaktor) mit Umrechnungskoeffizienten
export function vergleichsfaktor(o, m) {
  const irw = m.irw[o.region] || m.irw.Rendsburg;
  const k = [];
  const art = { efh: 1, zfh: 0.95, dhh: 0.95, rmh: 0.9 }[o.gebaeudeart] || 1;
  k.push(['Gebäudeart', art, QUELLEN.gmb]);
  const wf = o.wohnflaeche < 100 ? 1.05 : o.wohnflaeche <= 150 ? 1 : o.wohnflaeche <= 200 ? 0.92 : 0.85;
  k.push([`Wohnfläche ${o.wohnflaeche} m²`, wf, QUELLEN.gmb + ' (Spanne), Stufen ' + QUELLEN.muster]);
  const lage = { einfach: 0.9, mittel: 1, gut: 1.15, 'sehr gut': 1.35 }[o.wohnlage] || 1;
  k.push([`Wohnlage ${o.wohnlage}`, lage, QUELLEN.gmb]);
  const keller = { voll: 1, teil: 0.95, ohne: 0.9 }[o.keller] || 1;
  k.push([`Keller ${o.keller}`, keller, QUELLEN.gmb]);
  const bj = Math.max(0.7, Math.min(1.3, 1 + 0.006 * (o.baujahr - irw.baujahr)));
  k.push([`Baujahr ${o.baujahr} statt ${irw.baujahr}`, bj, QUELLEN.muster]);
  const mod = 0.95 + 0.006 * o.modPunkte;
  k.push([`Modernisierung ${o.modPunkte} Punkte`, mod, QUELLEN.muster]);
  const idx = m.indexStichtag / irw.index;
  k.push(['Preisentwicklung seit Stichtag des Richtwerts', idx, 'Preisindex GMB, fortgeschrieben']);
  const faktor = k.reduce((a, [, f]) => a * f, 1);
  const ppm = irw.wert * faktor;
  return { wert: ppm * o.wohnflaeche, ppm, irw, koeff: k,
    schritte: [{ label: `Immobilienrichtwert ${o.region} (Normobjekt Baujahr ${irw.baujahr})`, wert: irw.wert, einheit: '€/m²', quelle: QUELLEN.gmb + ', Stichtag 01.01.2025' },
      ...k.map(([l, f, q]) => ({ label: '× ' + l, wert: f, einheit: 'Faktor', quelle: q })),
      { label: `= ${Math.round(ppm).toLocaleString('de-DE')} €/m² × ${o.wohnflaeche} m²`, wert: ppm * o.wohnflaeche, einheit: '€', summe: true }] };
}

// Vergleichswert über einzelne Kaufpreise: zeitlich und nach Merkmalen angepasst, Ausreißer raus
export function vergleichspreise(o, comps, m) {
  const used = comps.filter((c) => c.aktiv !== false);
  const angepasst = used.map((c) => {
    const zeit = m.indexStichtag / (m.indexJahr[c.jahr] || m.indexStichtag);
    const wf = (o.wohnflaeche < 100 ? 1.05 : o.wohnflaeche <= 150 ? 1 : 0.92) / (c.wohnflaeche < 100 ? 1.05 : c.wohnflaeche <= 150 ? 1 : 0.92);
    const bj = (1 + 0.006 * (o.baujahr - 1975)) / (1 + 0.006 * (c.baujahr - 1975));
    const lage = ({ einfach: 0.9, mittel: 1, gut: 1.15, 'sehr gut': 1.35 }[o.wohnlage] || 1) / ({ einfach: 0.9, mittel: 1, gut: 1.15, 'sehr gut': 1.35 }[c.wohnlage] || 1);
    const ppm = (c.preis / c.wohnflaeche) * zeit * wf * bj * lage;
    return { ...c, roh: c.preis / c.wohnflaeche, zeit, wf, bj, lage, ppm };
  });
  if (!angepasst.length) return { wert: 0, ppm: 0, angepasst: [], ausreisser: [], std: 0 };
  const sorted = [...angepasst].map((c) => c.ppm).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const drin = angepasst.filter((c) => Math.abs(c.ppm / median - 1) <= 0.3);
  const raus = angepasst.filter((c) => Math.abs(c.ppm / median - 1) > 0.3);
  const mittel = drin.reduce((a, c) => a + c.ppm, 0) / drin.length;
  const std = Math.sqrt(drin.reduce((a, c) => a + (c.ppm - mittel) ** 2, 0) / Math.max(1, drin.length - 1));
  return { wert: mittel * o.wohnflaeche, ppm: mittel, angepasst, drin, ausreisser: raus, std, median };
}

export function residualwert(r) {
  // Geschossfläche nach GFZ (Vollgeschosse); ausgebautes Dachgeschoss zählt in SH nicht zur GFZ, daher Wohnfläche = GF × Faktor
  const gf = r.grundstueck * r.gfz;
  const wf = gf * (r.wfFaktor ?? 1.1);
  const erloes = wf * r.verkaufspreis;
  const baukosten = wf * r.baukosten;
  const neben = baukosten * r.nebenkosten / 100;
  const gewinn = erloes * r.gewinn / 100;
  const finanz = (baukosten + neben) * r.finanzierung / 100;
  const tragbar = erloes - baukosten - neben - gewinn - finanz;
  const boden = tragbar / (1 + r.erwerbsneben / 100);
  return { wert: boden, ppm: boden / r.grundstueck, wf, erloes, schritte: [
    { label: `Geschossfläche ${r.grundstueck} m² × GFZ ${r.gfz} = ${Math.round(gf)} m²; Wohnfläche × ${r.wfFaktor ?? 1.1} (inkl. Dachgeschoss)`, wert: wf, einheit: 'm² WF', formel: 'GF = Grundstück × GFZ; WF = GF × Faktor', quelle: 'B-Plan, BauNVO § 20' },
    { label: `Erlös bei ${r.verkaufspreis} €/m² Wohnfläche (Neubau mit Grundstück)`, wert: erloes, einheit: '€', quelle: 'Vergleichspreise Neubau, GMB' },
    { label: `− Baukosten ${r.baukosten} €/m² Wohnfläche (KG 300–500)`, wert: -baukosten, einheit: '€', quelle: 'BKI / Bauträgerangebote (Muster)' },
    { label: `− Baunebenkosten ${r.nebenkosten} % (Planung, Genehmigung, Anschlüsse)`, wert: -neben, einheit: '€' },
    { label: `− Finanzierung ${r.finanzierung} % der Kosten`, wert: -finanz, einheit: '€' },
    { label: `− Wagnis und Gewinn ${r.gewinn} % vom Erlös`, wert: -gewinn, einheit: '€' },
    { label: `= tragbarer Bodenwert, ÷ (1 + ${r.erwerbsneben} % Erwerbsnebenkosten)`, wert: boden, einheit: '€', summe: true, formel: 'Residuum = Erlös − Kosten − Gewinn; ÷ Erwerbsnebenkosten' }
  ] };
}

export const RESIDUAL_1045 = { grundstueck: 780, gfz: 0.4, wfFaktor: 1.1, verkaufspreis: 4300, baukosten: 2750, nebenkosten: 15, finanzierung: 3, gewinn: 10, erwerbsneben: 7, brw: 235 };

// Lebenserwartung nach Sterbetafel 2021/23 (gerundet, Auszug) für Wohnrecht und Nießbrauch
const LEBEN = { m: { 55: 26.1, 60: 22.0, 65: 18.1, 70: 14.6, 75: 11.3, 80: 8.3, 85: 5.9, 90: 4.1 }, w: { 55: 29.8, 60: 25.3, 65: 21.1, 70: 17.4, 75: 13.6, 80: 10.0, 85: 7.0, 90: 4.7 } };
export function lebenserwartung(alter, g) {
  const t = LEBEN[g] || LEBEN.w; const ks = Object.keys(t).map(Number);
  const lo = Math.max(...ks.filter((k) => k <= alter), 55); const hi = Math.min(...ks.filter((k) => k >= alter), 90);
  if (lo === hi) return t[lo];
  return t[lo] + (t[hi] - t[lo]) * (alter - lo) / (hi - lo);
}

export function besondereMerkmale(o, m, lz) {
  const p = lz / 100;
  return (o.bog || []).map((b) => {
    if (b.art === 'wohnrecht') { const n = lebenserwartung(b.alter, b.geschlecht); const v = barwertfaktor(p, n); return { ...b, wert: -b.jahreswert * v, formel: `Jahreswert ${b.jahreswert} € × Leibrenten-Barwertfaktor ${v.toFixed(2)} (Lebenserwartung ${n.toFixed(1)} Jahre, ${lz} %)` }; }
    if (b.art === 'mindermiete') { const v = barwertfaktor(p, b.jahre); return { ...b, wert: -b.differenz * 12 * v, formel: `${b.differenz} €/Monat × 12 × Barwertfaktor ${v.toFixed(2)} (${b.jahre} Jahre)` }; }
    if (b.art === 'instandhaltung') return { ...b, wert: -b.kosten * (b.faktor || 1), formel: `Kosten ${b.kosten} € × Marktanpassung ${b.faktor || 1}` };
    return { ...b, wert: -(b.betrag || 0), formel: 'pauschal' };
  });
}

export function bewerten(o, comps, m) {
  const s = sachwert(o, m);
  const e = ertragswert(o, m);
  const vf = vergleichsfaktor(o, m);
  const vp = vergleichspreise(o, comps, m);
  const vglWert = vp.drin && vp.drin.length >= 3 ? (vf.wert + vp.wert) / 2 : vf.wert;
  const g = o.gewichtung || { vgl: 60, sach: 30, ertrag: 10 };
  const sum = g.vgl + g.sach + g.ertrag || 1;
  const vorlaeufig = (vglWert * g.vgl + s.wert * g.sach + e.wert * g.ertrag) / sum;
  const bog = besondereMerkmale(o, m, o.liegenschaftszins);
  const bogSumme = bog.reduce((a, b) => a + b.wert, 0);
  const verkehrswert = vorlaeufig + bogSumme;
  const werte = [vglWert, s.wert, e.wert];
  const mw = werte.reduce((a, b) => a + b, 0) / 3;
  const streuung = Math.max(...werte.map((w) => Math.abs(w / mw - 1)));
  const spanne = Math.max(0.05, Math.min(0.15, streuung));
  const rund = (v) => Math.round(v / 1000) * 1000;
  const hinweise = [];
  if (streuung > 0.15) hinweise.push({ stufe: 'warn', text: `Die Verfahren liegen bis ${(streuung * 100).toFixed(0)} % auseinander. Daten prüfen: Sachwertfaktor, Miete, Vergleichsobjekte.` });
  if (vp.ausreisser && vp.ausreisser.length) hinweise.push({ stufe: 'info', text: `${vp.ausreisser.length} Vergleichsobjekt(e) weichen mehr als 30 % vom Median ab und sind nicht im Mittel.` });
  if ((vp.drin || []).length < 3) hinweise.push({ stufe: 'warn', text: 'Weniger als 3 brauchbare Vergleichspreise; der Vergleichswert stützt sich auf den Immobilienrichtwert.' });
  if (e.rohertragsfaktor > 35) hinweise.push({ stufe: 'info', text: `Rohertragsfaktor ${e.rohertragsfaktor.toFixed(1)}: für Eigennutzer typisch, als Kapitalanlage teuer.` });
  if (s.rnd < 20) hinweise.push({ stufe: 'warn', text: 'Restnutzungsdauer unter 20 Jahren: Modernisierungsbedarf im Gespräch ansprechen.' });
  const ppmVw = verkehrswert / o.wohnflaeche;
  const irwPpm = vf.irw.wert;
  if (Math.abs(ppmVw / irwPpm - 1) > 0.35) hinweise.push({ stufe: 'warn', text: `${Math.round(ppmVw).toLocaleString('de-DE')} €/m² weicht mehr als 35 % vom Immobilienrichtwert (${irwPpm} €/m²) ab.` });
  return { sach: s, ertrag: e, vf, vp, vglWert, vorlaeufig, bog, bogSumme, verkehrswert: rund(verkehrswert), von: rund(verkehrswert * (1 - spanne)), bis: rund(verkehrswert * (1 + spanne)), spanne, streuung, hinweise, ppm: ppmVw };
}

// Sensitivität: Wert bei ±10 % je Eingangsgröße
export function sensitivitaet(o, comps, m) {
  const basis = bewerten(o, comps, m).verkehrswert;
  const tests = [
    ['Bodenrichtwert', (x, f) => ({ ...x, brw: x.brw * f })],
    ['Miete', (x, f) => ({ ...x, miete: x.miete * f })],
    ['Liegenschaftszins', (x, f) => ({ ...x, liegenschaftszins: x.liegenschaftszins * f })],
    ['Wohnfläche', (x, f) => ({ ...x, wohnflaeche: x.wohnflaeche * f, bgf: x.bgf * f })],
    ['Sachwertfaktor', (x, f) => ({ ...x, swfLage: (x.swfLage || 1) * f })],
    ['Modernisierung (±3 Punkte)', (x, f) => ({ ...x, modPunkte: Math.max(0, Math.min(20, x.modPunkte + (f > 1 ? 3 : -3))) })]
  ];
  return tests.map(([l, fn]) => ({ label: l, minus: bewerten(fn(o, 0.9), comps, m).verkehrswert - basis, plus: bewerten(fn(o, 1.1), comps, m).verkehrswert - basis })).sort((a, b) => Math.abs(b.plus - b.minus) - Math.abs(a.plus - a.minus));
}
