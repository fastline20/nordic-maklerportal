// Steuerberater-Export: Buchungen im DATEV-nahen Buchungsstapel-Format (CSV, Semikolon, Komma als Dezimalzeichen).
// Kein vollständiger DATEV-Import (ohne EXTF-Kopfsatz). Kontenrahmen und Konten mit dem Steuerberater abstimmen.
import { rechnungsBetraege } from './runde6.js';

// Platzhalter-Konten SKR03 (Vorschlag, nicht verbindlich)
export const KONTEN_SKR03 = {
  kontenrahmen: 'SKR03',
  erloese: '8400', // Erlöse 19 % USt (Automatikkonto)
  forderung: '10000', // Sammeldebitor
  bank: '1200', // Bank
  buErloese: '' // BU-Schlüssel leer, weil 8400 die USt automatisch rechnet
};
export const DATEV_HINWEIS = 'Kontenrahmen und Konten mit dem Steuerberater abstimmen. Die Konten sind Platzhalter (SKR03).';
export const DATEV_SPALTEN = ['Umsatz (ohne Soll/Haben-Kz)', 'Soll/Haben-Kennzeichen', 'WKZ Umsatz', 'Konto', 'Gegenkonto (ohne BU-Schlüssel)', 'BU-Schlüssel', 'Belegdatum', 'Belegfeld 1', 'Buchungstext'];

const betrag = (v) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
// DATEV erwartet das Belegdatum als TTMM (Jahr aus dem Stapel)
export const belegdatum = (iso) => (iso ? iso.slice(8, 10) + iso.slice(5, 7) : '');
const text60 = (t) => String(t || '').replace(/[\r\n;"]+/g, ' ').trim().slice(0, 60);
const beleg36 = (t) => String(t || '').replace(/[^A-Za-z0-9$&%*+\-/._]/g, '').slice(0, 36);

// Eine Zeile je Rechnung (Forderung an Erlös) und, falls gewünscht, je Zahlung (Bank an Forderung).
export function datevBuchungen(rechnungen, { konten = KONTEN_SKR03, von = '', bis = '9999', zahlungen = true, name = () => '' } = {}) {
  const k = { ...KONTEN_SKR03, ...konten };
  const imZeitraum = (d) => d && d >= von && d <= bis;
  const out = [];
  for (const r of rechnungen || []) {
    const b = rechnungsBetraege(r.netto);
    const wer = name(r);
    if (imZeitraum(r.datum)) out.push({ datum: r.datum, umsatz: b.brutto, sh: 'S', wkz: 'EUR', konto: k.forderung, gegenkonto: k.erloese, bu: k.buErloese || '', beleg: r.nr, text: `Provision ${r.seite || ''} ${r.objektId || ''}${wer ? ' ' + wer : ''}` });
    if (zahlungen && r.status === 'bezahlt' && imZeitraum(r.bezahlt)) out.push({ datum: r.bezahlt, umsatz: b.brutto, sh: 'S', wkz: 'EUR', konto: k.bank, gegenkonto: k.forderung, bu: '', beleg: r.nr, text: `Zahlung ${r.nr}${wer ? ' ' + wer : ''}` });
  }
  return out.sort((a, b) => a.datum.localeCompare(b.datum) || a.beleg.localeCompare(b.beleg));
}

export function datevCsv(buchungen) {
  const q = (x) => `"${String(x).replace(/"/g, '""')}"`;
  const zeilen = buchungen.map((x) => [betrag(x.umsatz), x.sh, x.wkz, x.konto, x.gegenkonto, x.bu, belegdatum(x.datum), beleg36(x.beleg), text60(x.text)]);
  return [DATEV_SPALTEN, ...zeilen].map((z) => z.map(q).join(';')).join('\r\n');
}

export function datevSumme(buchungen) {
  return Math.round(buchungen.reduce((a, x) => a + x.umsatz, 0) * 100) / 100;
}
