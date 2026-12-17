// KI-Hilfen im Exposé-Studio (Fast, 17.12.2026: „überall wo möglich KI-Unterstützung“).
// Im Prototyp regelbasiert aus Objektdaten, Beschreibung und Notizen. Im Echtbetrieb schreibt Claude
// (Sonnet) mit denselben Eingaben. Jede Hilfe liefert nur einen Vorschlag; Nele übernimmt oder verwirft.

const zahl = (n) => ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'][n] || String(n);
const eur = (v) => Number(v).toLocaleString('de-DE') + ' €';

// Merkmale, die sich aus Beschreibung und Notizen ablesen lassen: [Muster, Stichpunkt, Satz für lebendige Texte]
const MERKMALE = [
  [/südgarten|garten/i, 'Garten mit Terrasse', 'Im Sommer wird der Garten zum zweiten Wohnzimmer.'],
  [/ostsee|meerblick|wasserblick/i, 'Blick auf die Ostsee', 'Morgens geht der erste Blick aufs Wasser.'],
  [/strand/i, 'Strand zu Fuß erreichbar', 'Der Weg zum Strand ist ein kurzer Spaziergang.'],
  [/balkon/i, 'Balkon', 'Der Balkon ist der Platz für den ersten Kaffee.'],
  [/stuck/i, 'Stuck an den Decken', 'Stuck und hohe Decken geben den Räumen Charakter.'],
  [/dielen/i, 'Holzdielen', 'Die Holzdielen machen die Räume warm und wohnlich.'],
  [/kamin|ofen/i, 'Kaminofen', 'An Winterabenden knistert der Kaminofen.'],
  [/garage/i, 'Garage', null], [/stellplatz|carport/i, 'Stellplatz', null], [/keller/i, 'Keller', null],
  [/einbauküche|ebk/i, 'Einbauküche', null], [/gäste-?wc/i, 'Gäste-WC', null], [/kanal/i, 'Lage am Nord-Ostsee-Kanal', 'Vor der Tür ziehen die Schiffe auf dem Kanal vorbei.'],
  [/ruhig/i, 'Ruhige Lage', null], [/vermietet/i, 'Derzeit vermietet', null], [/hell/i, 'Helle Räume', 'Die Räume sind hell, das Licht kommt von mehreren Seiten.']
];

export function merkmale(o) {
  const quelle = `${o.beschreibung || ''} ${o.notizen || ''}`;
  return MERKMALE.filter(([m]) => m.test(quelle)).map(([, stich, satz]) => ({ stich, satz }));
}

export function titelVorschlaege(o) {
  const m = merkmale(o).map((x) => x.stich);
  const plus = m.includes('Blick auf die Ostsee') ? 'mit Ostseeblick' : m.includes('Strand zu Fuß erreichbar') ? 'nah am Strand' : m.includes('Garten mit Terrasse') ? 'mit Garten' : m.includes('Balkon') ? 'mit Balkon' : m.includes('Stuck an den Decken') ? 'mit Altbaucharme' : '';
  const v = [
    `${o.art} in ${o.ort}${o.wf ? `, ${o.wf} m²` : ''}`,
    plus ? `${o.art} ${plus} in ${o.ort}` : `${o.art} in ${o.ort}, bezugsfertig`,
    o.zimmer ? `${zahl(o.zimmer)[0].toUpperCase() + zahl(o.zimmer).slice(1)} Zimmer${plus ? ' ' + plus : ''} in ${o.ort}` : `${o.grund} m² ${o.art} in ${o.ort}`,
    o.art === 'Grundstück' ? `Bauen in ${o.ort}: ${o.grund} m² Grundstück` : `Ankommen in ${o.ort}: ${o.titel}`,
    o.grund > 400 ? `Viel Platz in ${o.ort}: ${o.art} auf ${o.grund} m² Grund` : `${o.titel} in ${o.ort}`
  ];
  return [...new Set(v.map((x) => x.replace(/\s+/g, ' ').trim()))].filter((x) => x.length <= 70);
}

const saetze = (t) => (t.match(/[^.!?]+[.!?]+/g) || [t]).map((x) => x.trim()).filter(Boolean);
const FUELL = /\b(wirklich|absolut|einfach|sehr|ganz|echt|traumhaft(?:e[nrs]?)?|wunderschön(?:e[nrs]?)?|einzigartig(?:e[nrs]?)?)\s+/gi;

export function umschreiben(text, art, o) {
  const t = (text || '').trim();
  if (!t) return t;
  const liste = t.split('\n').every((z) => /^\s*[•\-]/.test(z) || !z.trim());
  if (art === 'kuerzer') {
    if (liste) return t.split('\n').filter((z) => z.trim()).slice(0, 4).join('\n');
    const s = saetze(t); return s.slice(0, Math.max(1, Math.ceil(s.length / 2))).join(' ');
  }
  if (art === 'sachlicher') return t.replace(FUELL, '').replace(/!/g, '.').replace(/\s{2,}/g, ' ');
  if (art === 'lebendiger') {
    if (liste) return t;
    const neu = merkmale(o).map((x) => x.satz).filter((x) => x && !t.includes(x)).slice(0, 2);
    return [t, ...neu].join(' ') + (neu.length ? '' : ` Ein Zuhause in ${o.ort}, in dem man sich vom ersten Tag an wohlfühlt.`);
  }
  // neu formulieren: Reihenfolge und Satzanfänge ändern, Inhalt bleibt
  if (liste) return t.split('\n').filter((z) => z.trim()).reverse().join('\n');
  const s = saetze(t);
  const tausch = { 'Das Haus': 'Es', 'Die Wohnung': 'Sie', 'Der Strand': 'Bis zum Strand' };
  const umgestellt = s.length > 1 ? [s[s.length - 1], ...s.slice(0, -1)] : s;
  return umgestellt.map((x, i) => (i > 0 ? Object.entries(tausch).reduce((a, [k, v]) => (a.startsWith(k + ' ') && v !== 'Bis zum Strand' ? a.replace(k, v) : a), x) : x)).join(' ');
}

// Wörter, die in Exposés Ärger machen können (UWG: Irreführung) oder hohl klingen
const STIL = [
  [/\btraum\w*/i, 'Werbesprache: „Traum…“ klingt austauschbar. Lieber zeigen, was das Haus besonders macht.'],
  [/\b(top-?lage|bestlage|1a-?lage|toplage)\b/i, '„Toplage“ ist eine Behauptung ohne Beleg. Besser konkret: Entfernung zu Strand, Schule, Bahnhof.'],
  [/\b(einzigartig|einmalig|unvergleichlich)\w*/i, 'Superlativ ohne Beleg kann als irreführend gelten (UWG § 5).'],
  [/\b(provisionsfrei)\b/i, 'Nur schreiben, wenn wirklich keine Käuferprovision anfällt.'],
  [/\b(ruhig)\w*/i, '„Ruhig“ nur, wenn es stimmt (Straße, Bahn, Gewerbe in der Nähe geprüft?).'],
  [/\b(saniert|renoviert|modernisiert)\b/i, 'Bei „saniert“ Jahr und Umfang nennen, sonst entstehen falsche Erwartungen.'],
  [/\b(neuwertig|wie neu)\b/i, '„Neuwertig“ lieber mit Baujahr oder Modernisierungsjahr belegen.'],
  [/!{1,}/, 'Ausrufezeichen wirken im Exposé schnell aufdringlich.']
];

export function stilPruefung(felder) {
  const r = [];
  for (const [feld, text] of Object.entries(felder)) {
    for (const [m, hinweis] of STIL) { const t = (text || '').match(m); if (t) r.push({ feld, wort: t[0], hinweis }); }
    const lange = saetze(text || '').filter((s) => s.split(/\s+/).length > 28);
    if (lange.length) r.push({ feld, wort: lange[0].slice(0, 40) + '…', hinweis: 'Satz mit mehr als 28 Wörtern: teilen, damit er auf dem Handy lesbar bleibt.' });
  }
  return r;
}

export function ausstattungAusDaten(o) {
  const p = [];
  if (o.zimmer) p.push(`${o.zimmer} Zimmer auf ${o.wf} m² Wohnfläche`);
  if (o.grund && o.art !== 'Etagenwohnung') p.push(`${o.grund} m² Grundstück`);
  for (const m of merkmale(o)) if (!p.includes(m.stich)) p.push(m.stich);
  if (o.baujahr) p.push(`Baujahr ${o.baujahr}`);
  if (o.energie) p.push(`Energieausweis: ${o.energie}`);
  return p.map((x) => '• ' + x).join('\n');
}

const ORT = {
  Eckernförde: { meer: 'Ostseestrand und Hafen im Ort', kiel: 'Kiel in etwa 30 Minuten mit Auto oder Bahn', alltag: 'Schulen, Kitas, Ärzte und Einkauf im Ort' },
  Kiel: { meer: 'Kieler Förde und Strände in der Nähe', kiel: 'Universität, Kliniken und Kultur in der Stadt', alltag: 'Bus und Bahn, Einkauf und Ärzte im Viertel' },
  Rendsburg: { meer: 'Nord-Ostsee-Kanal und Obereider vor der Tür', kiel: 'Kiel in etwa 30 Minuten über die A 210', alltag: 'Bahnhof, Schulen, Kliniken und Einkauf in der Stadt' },
  Gettorf: { meer: 'Ostsee in wenigen Autominuten', kiel: 'Kiel und Eckernförde jeweils in rund 20 Minuten', alltag: 'Grundschule, Kitas, Bahnhof und Einkauf im Ort' }
};
export function lageAusDaten(o) {
  const d = ORT[o.ort];
  if (!d) return `${o.ort}: Bitte Lagebeschreibung ergänzen (Entfernungen zu Schule, Einkauf, Bahnhof).`;
  const extra = merkmale(o).find((m) => /Ostsee|Strand|Kanal/.test(m.stich));
  return `${o.ort} bietet ${d.meer}${extra ? `, und vom Objekt aus ist es nicht weit: ${extra.stich.toLowerCase()}` : ''}. ${d.alltag[0].toUpperCase() + d.alltag.slice(1)}. ${d.kiel[0].toUpperCase() + d.kiel.slice(1)}. Die genaue Adresse nennen wir nach Absprache mit den Eigentümern.`;
}

export function highlights(o) {
  const h = merkmale(o).map((m) => m.stich).filter((x) => !/Derzeit vermietet|Keller/.test(x));
  if (o.grund > 500 && o.art !== 'Etagenwohnung') h.push(`großes Grundstück mit ${o.grund} m²`);
  if (o.zimmer >= 5) h.push(`Platz für die Familie mit ${zahl(o.zimmer)} Zimmern`);
  if (!h.length) h.push(`${o.art} in ${o.ort}`);
  return h.slice(0, 3);
}

const ART_EN = { Einfamilienhaus: 'Detached house', Etagenwohnung: 'Apartment', Reihenmittelhaus: 'Terraced house', Reihenendhaus: 'End-of-terrace house', Grundstück: 'Building plot', Doppelhaushälfte: 'Semi-detached house' };
const ART_DA = { Einfamilienhaus: 'Parcelhus', Etagenwohnung: 'Lejlighed', Reihenmittelhaus: 'Rækkehus', Reihenendhaus: 'Rækkehus (endehus)', Grundstück: 'Byggegrund', Doppelhaushälfte: 'Dobbelthus' };
// Kurzfassung in Englisch oder Dänisch aus den Eckdaten (Käufer aus Skandinavien und Hamburg)
export function kurzfassung(o, sprache) {
  const p = o.preis ? Number(o.preis).toLocaleString(sprache === 'da' ? 'da-DK' : 'en-GB') : '';
  if (sprache === 'da') return [`${ART_DA[o.art] || o.art} i ${o.ort}`, o.wf ? `Boligareal ${o.wf} m², ${o.zimmer} værelser` : '', o.grund ? `Grund ${o.grund} m²` : '', o.baujahr ? `Opført ${o.baujahr}` : '', p ? `Pris ${p} €` : '', `Købers provision: ${(o.provision || 'se eksposé').replace('inkl. USt', 'inkl. moms')}`, 'Kontakt: Nele, Nordic Immobilien'].filter(Boolean).join('\n');
  return [`${ART_EN[o.art] || o.art} in ${o.ort}`, o.wf ? `Living space ${o.wf} m², ${o.zimmer} rooms` : '', o.grund ? `Plot ${o.grund} m²` : '', o.baujahr ? `Built ${o.baujahr}` : '', p ? `Price €${p}` : '', `Buyer's commission: ${(o.provision || 'see exposé').replace('inkl. USt', 'incl. VAT')}`, 'Contact: Nele, Nordic Immobilien'].filter(Boolean).join('\n');
}

export function socialPost(o, e) {
  const h = highlights(o);
  return [
    `Neu bei uns: ${e?.titel || o.titel}`,
    '',
    `${h.map((x) => '✔ ' + x[0].toUpperCase() + x.slice(1)).join('\n')}`,
    '',
    `${o.wf ? o.wf + ' m² · ' : ''}${o.zimmer ? o.zimmer + ' Zimmer · ' : ''}${o.preis ? eur(o.preis) : ''}`.replace(/ · $/, ''),
    '',
    'Besichtigung? Schreib mir eine Nachricht, ich zeige es dir gern.',
    '',
    `#${o.ort.replace(/[^\p{L}\p{N}]/gu, '')} #Immobilien #Zuhause #NordicImmobilien`
  ].join('\n');
}

// Bilder: Reihenfolge und Bildunterschrift aus dem Dateinamen (im Echtbetrieb erkennt Claude die Motive im Bild)
const MOTIV = [[/aussen|außen|front|fassade|haus/i, 'Außenansicht'], [/wohn/i, 'Wohnzimmer'], [/k(ü|ue)che/i, 'Küche'], [/ess/i, 'Essbereich'], [/schlaf/i, 'Schlafzimmer'], [/kind/i, 'Kinderzimmer'], [/bad|dusch/i, 'Bad'], [/garten|terrass/i, 'Garten und Terrasse'], [/balkon/i, 'Balkon'], [/blick|aussicht|meer|ostsee/i, 'Ausblick'], [/grundriss|plan/i, 'Grundriss']];
export function bildMotiv(name) { const m = MOTIV.find(([r]) => r.test(name || '')); return m ? m[1] : 'Ansicht'; }
export function bildReihenfolge(namen) {
  const rang = (n) => { const i = MOTIV.findIndex(([r]) => r.test(n || '')); return i < 0 ? MOTIV.length - 1.5 : i; };
  return namen.map((n, i) => ({ n, i })).sort((a, b) => rang(a.n) - rang(b.n) || a.i - b.i).map((x) => x.i);
}
