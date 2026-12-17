// Titelbild eines Objekts: eigenes Foto, sonst das erste Exposé-Bild, sonst ein Musterbild,
// das Objektart, Lage am Wasser und Farbe zeigt, damit man Objekte auch ohne Foto unterscheidet.

export function titelbildQuelle(o, exposes = {}) {
  if (!o) return null;
  if (o.titelbild) return { art: 'foto', id: o.titelbild, herkunft: 'Titelbild' };
  const erstes = exposes[o.id]?.bilder?.[0];
  if (erstes) return { art: 'foto', id: erstes, herkunft: 'Exposé' };
  return { art: 'muster' };
}

const WAENDE = ['#E9DCC9', '#B5543C', '#F1EFE8', '#9DBBC6', '#D8C07C', '#C9A98B'];
const DAECHER = ['#3A3A38', '#7C3426', '#4F5B5E'];

function streuwert(text) {
  let h = 0;
  for (const z of String(text || '')) h = (h * 31 + z.codePointAt(0)) >>> 0;
  return h;
}

export function motiv(o) {
  const art = o?.art || '';
  if (/Grundstück/.test(art)) return 'grundstueck';
  if (/wohnung/i.test(art)) return 'wohnung';
  if (/Doppelhaus/.test(art)) return 'doppelhaus';
  if (/Reihenend/.test(art)) return 'reihenende';
  if (/Reihen/.test(art)) return 'reihenmitte';
  return 'haus';
}

const amWasser = (o) => /ostsee|kanal|förde|hafen|strand|see\b/i.test(`${o?.titel || ''} ${o?.beschreibung || ''}`);

function haus(x, breite, hoehe, wand, dach, { hell = true, tuer = true } = {}) {
  const boden = 168;
  const oben = boden - hoehe;
  const giebel = oben - breite * 0.42;
  const fenster = [];
  const f = Math.max(12, breite * 0.2);
  fenster.push(`<rect x="${x + breite * 0.14}" y="${oben + hoehe * 0.2}" width="${f}" height="${f * 0.9}" fill="#DDEFF1" stroke="#1D1D1B" stroke-opacity=".25"/>`);
  fenster.push(`<rect x="${x + breite - breite * 0.14 - f}" y="${oben + hoehe * 0.2}" width="${f}" height="${f * 0.9}" fill="#DDEFF1" stroke="#1D1D1B" stroke-opacity=".25"/>`);
  if (tuer) fenster.push(`<rect x="${x + breite / 2 - f * 0.38}" y="${boden - f * 1.35}" width="${f * 0.76}" height="${f * 1.35}" fill="#1D1D1B" fill-opacity=".7"/>`);
  return `<g opacity="${hell ? 1 : 0.45}"><polygon points="${x - 5},${oben + 1} ${x + breite / 2},${giebel} ${x + breite + 5},${oben + 1}" fill="${dach}"/>` +
    `<rect x="${x}" y="${oben}" width="${breite}" height="${hoehe}" fill="${wand}"/>${fenster.join('')}</g>`;
}

function wohnhaus(wand, dach) {
  const fenster = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const markiert = r === 1;
    fenster.push(`<rect x="${104 + c * 23}" y="${62 + r * 25}" width="13" height="16" fill="${markiert ? '#3FABB5' : '#DDEFF1'}" stroke="#1D1D1B" stroke-opacity=".25"/>`);
  }
  return `<rect x="94" y="48" width="132" height="120" fill="${wand}"/><rect x="90" y="42" width="140" height="8" fill="${dach}"/>` +
    `<rect x="94" y="84" width="132" height="2" fill="#1D1D1B" fill-opacity=".12"/>${fenster.join('')}` +
    `<rect x="151" y="150" width="18" height="18" fill="#1D1D1B" fill-opacity=".7"/>`;
}

function grundstueck() {
  return `<polygon points="70,170 250,170 222,128 98,128" fill="#CFE3B4" stroke="#14555C" stroke-width="2" stroke-dasharray="6 5"/>` +
    `<circle cx="236" cy="104" r="20" fill="#5E8C4A"/><rect x="233" y="118" width="6" height="22" fill="#6B4E32"/>` +
    `<rect x="110" y="104" width="4" height="34" fill="#6B4E32"/><rect x="96" y="96" width="34" height="16" fill="#fff" stroke="#14555C"/>` +
    `<rect x="101" y="102" width="24" height="3" fill="#3FABB5"/>`;
}

export function musterSvg(o) {
  const h = streuwert(o?.id);
  const wand = WAENDE[h % WAENDE.length];
  const dach = DAECHER[(h >> 3) % DAECHER.length];
  const m = motiv(o);
  const wasser = amWasser(o);
  let bau = '';
  if (m === 'haus') bau = haus(110, 100, 66, wand, dach);
  else if (m === 'doppelhaus') bau = haus(84, 76, 62, '#D9D6CE', '#6E6E6A', { hell: false }) + haus(160, 76, 62, wand, dach);
  else if (m === 'reihenende' || m === 'reihenmitte') {
    const markiert = m === 'reihenende' ? 3 : 1;
    bau = [0, 1, 2, 3].map((i) => haus(56 + i * 54, 54, 56, i === markiert ? wand : '#D9D6CE', i === markiert ? dach : '#6E6E6A', { hell: i === markiert })).join('');
  } else if (m === 'wohnung') bau = wohnhaus(wand, dach);
  else bau = grundstueck();
  const hinten = wasser
    ? '<rect x="0" y="118" width="320" height="26" fill="#7CC4CB"/><path d="M20 128h18M80 134h22M200 126h16M260 136h20" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>'
    : '<path d="M0 132 Q80 112 160 128 T320 122 V144 H0Z" fill="#B9D7A6"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3E6"/><stop offset="1" stop-color="#F4FAFA"/></linearGradient></defs>` +
    `<rect width="320" height="200" fill="url(#himmel)"/><circle cx="266" cy="40" r="14" fill="#F6D78B"/>${hinten}` +
    `<rect x="0" y="144" width="320" height="56" fill="#9CC48A"/><rect x="0" y="166" width="320" height="34" fill="#86B276"/>${bau}</svg>`;
}

export const musterUrl = (o) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(musterSvg(o));
