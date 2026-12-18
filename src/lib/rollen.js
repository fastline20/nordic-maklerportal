// Ansichten und Rollen: welche Seite in welcher Ansicht erscheint.
// ja = im Menü, mehr = eingeklappt unter „Mehr“, nein = ausgeblendet und gesperrt.
// Unbekannte Seiten (neue Seiten anderer Bereiche) sind für Nele und Vollständig sichtbar, für die Mitarbeiterin nicht.

export const ANSICHTEN = [
  ['nele', 'Nele (aufgeräumt)', 'Das Wichtigste im Menü, Selteneres unter „Mehr“, technische Hinweise ausgeblendet.'],
  ['voll', 'Vollständig', 'Alle Bereiche und alle technischen Anzeigen, wie bisher.'],
  ['mitarbeiterin', 'Mitarbeiterin (Muster)', 'Muster-Rolle: keine Rechnungen, kein Erfolg und keine Pipeline, kein Datenschutz-Cockpit, keine Einstellungen; nur zugewiesene Objekte.']
];
export const STANDARD_ANSICHT = 'nele';
export const ansichtLabel = (a) => ANSICHTEN.find((x) => x[0] === a)?.[1] || a;

const J = 'ja', M = 'mehr', N = 'nein';
// [nele, voll, mitarbeiterin]
const TABELLE = {
  uebersicht: [J, J, J],
  aufgaben: [J, J, J],
  kommunikation: [J, J, J],
  kalender: [J, J, J],
  freigaben: [J, J, J],
  anfragen: [J, J, J],
  wiedervorlage: [J, J, J],
  besichtigung: [J, J, J],
  aufnahme: [J, J, J],
  unterlagen: [J, J, J],
  uebergabe: [J, J, J],
  abschluss: [J, J, J],
  unterschriften: [M, J, J],
  kontakte: [J, J, J],
  suchkunden: [J, J, J],
  objekte: [J, J, J],
  vorgaenge: [J, J, J],
  dateien: [J, J, J],
  radar: [M, J, N],
  empfehlungen: [M, J, N],
  mitbewerber: [M, J, N],
  pipeline: [J, J, N],
  erfolg: [J, J, N],
  rechnungen: [J, J, N],
  fahrtenbuch: [M, J, N],
  datenschutz: [M, J, N],
  vertretung: [M, J, N],
  wertermittlung: [J, J, N],
  expose: [J, J, J],
  finanzierung: [M, J, J],
  wissen: [J, J, J],
  ki: [M, J, N],
  einstellungen: [J, J, N],
  cockpit: [J, J, J],
  preisgespraech: [J, J, N]
};
const SPALTE = { nele: 0, voll: 1, mitarbeiterin: 2 };

export function sichtbarkeit(seite, ansicht = STANDARD_ANSICHT) {
  const a = ansicht in SPALTE ? ansicht : STANDARD_ANSICHT;
  const zeile = TABELLE[seite];
  if (!zeile) return a === 'mitarbeiterin' ? N : J;
  return zeile[SPALTE[a]];
}
export const darf = (seite, ansicht) => sichtbarkeit(seite, ansicht) !== N;
export const zeigeTechnik = (ansicht) => ansicht === 'voll';

// NAV filtern. Einträge wie in App.jsx: [abschnitt] oder [id, label, icon, Komponente, versteckt?, leuchtet?]
// Ergebnis: haupt (mit Abschnitten, leere Abschnitte entfallen), mehr (nur Seiten), erlaubt (alle erreichbaren IDs)
export function navFuerAnsicht(nav, ansicht) {
  const haupt = [], mehr = [], erlaubt = [];
  let abschnitt = null, abschnittDrin = false;
  for (const n of nav) {
    if (n.length === 1) { abschnitt = n; abschnittDrin = false; continue; }
    const v = sichtbarkeit(n[0], ansicht);
    if (v === N) continue;
    erlaubt.push(n[0]);
    if (n[4]) continue; // ohne eigenen Menüpunkt
    if (v === M) { mehr.push(n); continue; }
    if (abschnitt && !abschnittDrin) { haupt.push(abschnitt); abschnittDrin = true; }
    haupt.push(n);
  }
  return { haupt, mehr, erlaubt };
}

// Muster-Mitarbeiterin: nur zugewiesene Objekte. Alles mit objektId eines fremden Objekts wird ausgeblendet.
export const STANDARD_ZUWEISUNG = ['NI-1042', 'NI-1038'];
export function zugewieseneObjekte(s) {
  return s?.settings?.mitarbeiterin?.objekte || STANDARD_ZUWEISUNG;
}
export function sichtFuerRolle(s, ansicht) {
  if (ansicht !== 'mitarbeiterin' || !s) return s;
  const ok = new Set(zugewieseneObjekte(s));
  const passt = (x) => !x || typeof x !== 'object' || !x.objektId || ok.has(x.objektId);
  const n = { ...s, objects: (s.objects || []).filter((o) => ok.has(o.id)) };
  for (const [k, v] of Object.entries(s)) {
    if (k === 'objects' || !Array.isArray(v)) continue;
    if (v.some((x) => x && typeof x === 'object' && 'objektId' in x)) n[k] = v.filter(passt);
  }
  n.rechnungen = [];
  return n;
}
