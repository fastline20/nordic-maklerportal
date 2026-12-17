// Dringlichkeit einer Aufgabe: überfällig, von Nele markiert oder aus dem Fristenwächter
const FRIST = /^Frist (dringend|überfällig)/;

export function dringlichkeit(t, h) {
  if (!t || t.erledigt) return null;
  if (t.faellig && t.faellig < h) return 'überfällig';
  if (t.dringend || FRIST.test(t.titel || '')) return 'dringend';
  return null;
}

export const istDringend = (t, h) => dringlichkeit(t, h) !== null;

const RANG = { 'überfällig': 0, dringend: 1 };
export function sortiereAufgaben(liste, h) {
  return [...liste].sort((a, b) => (RANG[dringlichkeit(a, h)] ?? 2) - (RANG[dringlichkeit(b, h)] ?? 2) || (a.faellig || '').localeCompare(b.faellig || ''));
}
