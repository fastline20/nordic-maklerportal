// Besichtigungsmodus: Während eines Kalendertermins vom Typ Besichtigung gehen Anrufe an Mailbox oder Vertretung
// (im Prototyp simuliert). Schaltet sich über den Kalender an und aus; Nele kann ihn von Hand übersteuern.
// Übersteuerung: { wert: 'an' | 'aus', bis: 'YYYY-MM-DDTHH:MM' } gilt bis zum Ende des laufenden Termins.

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const beginn = (e) => `${e.tag}T${e.start}`;
const ende = (e) => { const d = new Date(`${e.tag}T${e.start}:00`); d.setMinutes(d.getMinutes() + (e.dauer || 45)); return iso(d); };

export function laufendeBesichtigung(events, jetzt) {
  const t = iso(jetzt);
  return (events || []).filter((e) => e.typ === 'Besichtigung' && e.status !== 'abgesagt' && beginn(e) <= t && t < ende(e)).sort((a, b) => beginn(a).localeCompare(beginn(b)))[0] || null;
}
export function naechsteBesichtigung(events, jetzt) {
  const t = iso(jetzt);
  return (events || []).filter((e) => e.typ === 'Besichtigung' && e.status !== 'abgesagt' && beginn(e) > t).sort((a, b) => beginn(a).localeCompare(beginn(b)))[0] || null;
}

export function modus(events, jetzt, override) {
  const lauf = laufendeBesichtigung(events, jetzt);
  const t = iso(jetzt);
  if (override && override.bis > t) return { an: override.wert === 'an', quelle: 'manuell', event: lauf, bis: override.bis };
  if (lauf) return { an: true, quelle: 'kalender', event: lauf, bis: ende(lauf) };
  return { an: false, quelle: 'kalender', event: null, naechste: naechsteBesichtigung(events, jetzt) };
}

// Übersteuern: bis zum Ende des laufenden Termins, sonst eine Stunde
export function uebersteuern(events, jetzt, wert) {
  const lauf = laufendeBesichtigung(events, jetzt);
  const bis = lauf ? ende(lauf) : iso(new Date(jetzt.getTime() + 60 * 60000));
  return { wert, bis };
}

export function kopfText(m, vertretung) {
  if (!m.an) return 'Besichtigungsmodus aus';
  const ziel = vertretung ? `Vertretung (${vertretung})` : 'Mailbox';
  return `Besichtigungsmodus: Anrufe gehen an ${ziel} (Simulation)`;
}
export { ende as terminEnde };
