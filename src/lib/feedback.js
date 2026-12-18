// Durchsicht über Weihnachten: Rundgang mit Stationen und Rückmeldungen je Seite.
// Reine Logik, ohne React. Seiten-IDs kommen aus NAV (App.jsx); unbekannte oder neue Seiten sind erlaubt.

export const BEWERTUNGEN = [
  ['gefaellt', 'Gefällt mir', '👍'],
  ['brauche-nicht', 'Brauche ich nicht', '✕'],
  ['unklar', 'Unklar', '?']
];
export const bewertungLabel = (k) => BEWERTUNGEN.find((b) => b[0] === k)?.[1] || '';

// Zehn Stationen. seite = Seiten-ID aus NAV, objekt = true: die Seite braucht ein Objekt (erstes aus dem Bestand)
export const STATIONEN = [
  { id: 'uebersicht', seite: 'uebersicht', titel: 'Übersicht', text: 'Schau dir an, was heute ansteht: Termine, wer auf eine Antwort wartet und was dringend ist. Passt die Reihenfolge zu deinem Morgen?' },
  { id: 'aufgaben', seite: 'aufgaben', titel: 'Aufgaben', text: 'Dringende Aufgaben stehen rot und oben. Leg eine Aufgabe an, hake einen Schritt ab und öffne eine Aufgabe aus dem Fristenwächter.' },
  { id: 'kommunikation', seite: 'kommunikation', titel: 'Kommunikation mit Du und Sie', text: 'Öffne eine Unterhaltung und schalte bei einem Entwurf zwischen Du und Sie um. Klingt der Text nach dir?' },
  { id: 'freigaben', seite: 'freigaben', titel: 'Freigaben', text: 'Hier landet alles, was nach außen ginge. Ändere einen Entwurf, gib ihn frei oder verwirf ihn. Versendet wird im Prototyp nichts.' },
  { id: 'objekt', seite: 'objekte', objekt: true, titel: 'Objekt mit Titelbild', text: 'Öffne ein Objekt und lade ein eigenes Titelbild hoch. Stimmen die Angaben und Knöpfe im Kopf?' },
  { id: 'besichtigung', seite: 'besichtigung', titel: 'Besichtigung', text: 'Geh eine Besichtigung durch wie mit dem Tablet vor Ort: Teilnehmer, Notizen, Rückmeldung der Interessenten.' },
  { id: 'wertermittlung', seite: 'wertermittlung', titel: 'Wertermittlung', text: 'Rechne einen Marktwert durch und ändere eine Annahme. Ist die Rechnung für Verkäufer nachvollziehbar?' },
  { id: 'expose', seite: 'expose', titel: 'Exposé-Studio', text: 'Lass dir einen Text vorschlagen, kürze ihn oder ändere den Ton. Würdest du so ein Exposé herausgeben?' },
  { id: 'cockpit', seite: 'cockpit', objekt: true, titel: 'Verkäufer-Cockpit', text: 'So sehen Verkäufer den Stand ihres Objekts. Ist das zu viel, zu wenig oder genau richtig transparent?' },
  { id: 'pipeline', seite: 'pipeline', titel: 'Ziele und Pipeline', text: 'Prüfe Ziel-Zähler und Provisionsprognose. Sind die Zahlen so, wie du dein Jahr planst?' }
];

// Stationen gegen die tatsächlich vorhandenen Seiten abgleichen.
// navIds: alle Seiten-IDs aus NAV; sichtbar: in der aktuellen Ansicht erreichbare IDs (optional)
export function stationenFuer(navIds, sichtbar) {
  const alle = new Set(navIds || []);
  const ok = sichtbar ? new Set(sichtbar) : alle;
  return STATIONEN.map((st) => ({ ...st, vorhanden: alle.has(st.seite), erreichbar: alle.has(st.seite) && ok.has(st.seite) }));
}

export function fortschritt(stationen, angesehen = {}) {
  const zaehlbar = stationen.filter((st) => st.erreichbar !== false);
  const fertig = zaehlbar.filter((st) => angesehen[st.id]).length;
  return { fertig, gesamt: zaehlbar.length, prozent: zaehlbar.length ? Math.round((fertig / zaehlbar.length) * 100) : 0 };
}

export const LEER = { aktiv: false, wer: 'Nele', angesehen: {}, eintraege: {} };
export function normalisiere(fb) {
  const x = fb && typeof fb === 'object' ? fb : {};
  return { ...LEER, ...x, angesehen: { ...(x.angesehen || {}) }, eintraege: { ...(x.eintraege || {}) } };
}

// Rückmeldung je Seite und Person speichern; leere Rückmeldung entfernt den Eintrag
export function setzeFeedback(fb, seite, wer, { bewertung = '', text = '' }, zeit = new Date().toISOString()) {
  const n = normalisiere(fb);
  const name = (wer || 'Nele').trim() || 'Nele';
  const seiteAlt = { ...(n.eintraege[seite] || {}) };
  if (!bewertung && !text.trim()) delete seiteAlt[name];
  else seiteAlt[name] = { bewertung, text: text.trim(), t: zeit };
  if (Object.keys(seiteAlt).length) n.eintraege[seite] = seiteAlt; else delete n.eintraege[seite];
  return n;
}
export const feedbackVon = (fb, seite, wer) => normalisiere(fb).eintraege[seite]?.[wer] || null;

export function setzeAngesehen(fb, stationId, an, zeit = new Date().toISOString()) {
  const n = normalisiere(fb);
  if (an) n.angesehen[stationId] = zeit; else delete n.angesehen[stationId];
  return n;
}

export function anzahlRueckmeldungen(fb) {
  return Object.values(normalisiere(fb).eintraege).reduce((a, p) => a + Object.keys(p).length, 0);
}

// Export als Text. labels: { seitenId: 'Anzeigename' } (aus NAV); unbekannte Seiten mit ihrer ID
export function exportText(fb, { labels = {}, stationen = STATIONEN, datum = new Date().toISOString().slice(0, 10) } = {}) {
  const n = normalisiere(fb);
  const name = (id) => labels[id] || id;
  const z = [`Rückmeldungen zum Nordic Maklerportal (Arbeitsversion), Stand ${datum.split('-').reverse().join('.')}`, ''];
  const st = stationen.filter((x) => x.erreichbar !== false);
  z.push(`Rundgang: ${st.filter((x) => n.angesehen[x.id]).length} von ${st.length} Stationen angesehen`);
  for (const x of st) z.push(`  [${n.angesehen[x.id] ? 'x' : ' '}] ${x.titel}`);
  z.push('');
  const seiten = Object.keys(n.eintraege);
  // Reihenfolge: zuerst wie in den Labels (NAV), danach unbekannte Seiten alphabetisch
  const reihe = Object.keys(labels);
  seiten.sort((a, b) => { const ia = reihe.indexOf(a), ib = reihe.indexOf(b); return (ia < 0 ? 1e6 : ia) - (ib < 0 ? 1e6 : ib) || a.localeCompare(b); });
  if (!seiten.length) z.push('Noch keine Rückmeldungen zu einzelnen Seiten.');
  for (const s of seiten) {
    z.push(`## ${name(s)}`);
    for (const [wer, e] of Object.entries(n.eintraege[s])) {
      z.push(`- ${wer}: ${bewertungLabel(e.bewertung) || 'ohne Bewertung'}${e.text ? ` · ${e.text}` : ''}`);
    }
    z.push('');
  }
  const zaehl = { gefaellt: 0, 'brauche-nicht': 0, unklar: 0 };
  for (const p of Object.values(n.eintraege)) for (const e of Object.values(p)) if (e.bewertung in zaehl) zaehl[e.bewertung]++;
  z.push(`Zusammen: ${zaehl.gefaellt}× gefällt, ${zaehl['brauche-nicht']}× brauche ich nicht, ${zaehl.unklar}× unklar`);
  return z.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export const FEEDBACK_AN = 'rueckmeldung@[platzhalter].example';
// mailto-Entwurf. Mailprogramme schneiden lange Links ab: dann gekürzt mit Hinweis
export function mailtoLink(text, { an = FEEDBACK_AN, max = 1800 } = {}) {
  const betreff = 'Rückmeldungen zum Maklerportal';
  let body = text;
  if (encodeURIComponent(body).length > max) {
    const hinweis = '\n\n[Gekürzt. Den vollständigen Text bitte aus dem Portal kopieren und einfügen.]';
    while (body.length > 0 && encodeURIComponent(body + hinweis).length > max) body = body.slice(0, Math.floor(body.length * 0.9));
    body += hinweis;
  }
  return `mailto:${an}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(body)}`;
}
