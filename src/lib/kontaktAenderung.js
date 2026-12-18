// Die Assistentin versteht Kontaktänderungen aus dem Chat („wir sind jetzt per Du“, „er ist Arzt“),
// speichert aber nie sofort: Sie fragt zurück „Ich habe verstanden … Soll ich das ändern?“ und ändert erst nach Ja.
// Die Rückfrage ist reine Daten (kein Code), damit sie im Chat-Verlauf gespeichert werden kann.

const BERUFE = 'Arzt|Ärztin|Zahnarzt|Zahnärztin|Lehrer|Lehrerin|Anwalt|Anwältin|Rechtsanwalt|Rechtsanwältin|Steuerberater|Steuerberaterin|Architekt|Architektin|Ingenieur|Ingenieurin|Polizist|Polizistin|Pilot|Pilotin|Kapitän|Kapitänin|Professor|Professorin|Handwerker|Handwerkerin|Unternehmer|Unternehmerin|Rentner|Rentnerin|Pensionär|Pensionärin|Beamter|Beamtin|Krankenschwester|Pfleger|Pflegerin|Bankkaufmann|Bankkauffrau|Selbstständig|selbstständig|Tierarzt|Tierärztin|Apotheker|Apothekerin';

function kontaktAus(s, text) {
  const t = text.toLowerCase();
  return s.contacts.filter((c) => !c.anonymisiert).find((c) => {
    const teile = c.name.replace(/^(Dr\.|Prof\.|Familie|Ehepaar|Herr|Frau)\s*/, '').split(/\s+/);
    const nach = teile.at(-1).toLowerCase();
    return nach.length > 2 && new RegExp(`\\b${nach.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(t);
  }) || null;
}

const FELD_NAME = { ansprache: 'Ansprache', beruf: 'Beruf', naehe: 'Nähe', geburtstag: 'Geburtstag', 'persoenlich.partner': 'Partner/in', 'persoenlich.interessen': 'Interessen', 'persoenlich.kinder': 'Kinder', glueckwunsch: 'Glückwünsche und Erinnerungen' };
const WERT_NAME = { du: '„Du“', sie: '„Sie“', vertraut: 'vertraut', anruf: 'Anruf-Erinnerung', automatisch: 'automatisch senden', entwurf: 'nur Entwurf' };

// Erkennt eine Änderung; null, wenn der Satz keine Kontaktänderung ist
export function erkenneAenderung(text, s) {
  const t = text.trim();
  const tl = t.toLowerCase();
  const c = kontaktAus(s, t);
  let feld = null, wert = null;
  if (/\b(per du|duzen uns|sind jetzt beim du|beim du)\b/.test(tl)) { feld = 'ansprache'; wert = 'du'; }
  else if (/\b(per sie|siezen uns|wieder beim sie)\b/.test(tl)) { feld = 'ansprache'; wert = 'sie'; }
  else {
    const b = t.match(new RegExp(`\\b(?:er|sie|ist|arbeitet als)\\s+(?:ist\\s+)?(?:von beruf\\s+)?(?:jetzt\\s+)?(?:ein(?:e)?\\s+)?(${BERUFE})\\b`, 'i'));
    const g = tl.match(/geburtstag (?:am|ist am)?\s*(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}))?/);
    const p = t.match(/(?:frau|mann|partner|partnerin) (?:heißt|heisst) ([A-ZÄÖÜ][a-zäöüß]+)/);
    const k = t.match(/(?:hat|haben) (zwei|drei|vier|ein|eine|\d) (?:kind|kinder)/i);
    const h = t.match(/(?:hobby|hobbys|interessiert sich für|liebt) (?:ist |sind )?([^.!?]+)/i);
    if (b) { feld = 'beruf'; wert = b[1].charAt(0).toUpperCase() + b[1].slice(1); }
    else if (g) { feld = 'geburtstag'; wert = `${g[3] || '1900'}-${g[2].padStart(2, '0')}-${g[1].padStart(2, '0')}`; }
    else if (p) { feld = 'persoenlich.partner'; wert = p[1]; }
    else if (k) { feld = 'persoenlich.kinder'; wert = k[1].replace(/^eine?$/, 'ein Kind'); }
    else if (h && c) { feld = 'persoenlich.interessen'; wert = h[1].replace(/\s+$/, '').replace(new RegExp(c.name.split(' ').at(-1), 'i'), '').trim(); }
    else if (/(anrufen statt schreiben|lieber anrufen|sehr guter kunde|sehr gute kundin)/.test(tl)) { feld = 'glueckwunsch'; wert = 'anruf'; }
  }
  if (!feld) return null;
  if (!c) return { frage: null, antwort: `Das klingt nach einer Änderung (${FELD_NAME[feld]}), aber ich weiß nicht, bei wem. Nenne bitte den Namen, zum Beispiel: „Mit Lund sind wir jetzt per Du“.` };
  const alt = feld.startsWith('persoenlich.') ? c.persoenlich?.[feld.split('.')[1]] : c[feld];
  if (alt === wert) return { frage: null, antwort: `Bei ${c.name} steht schon ${FELD_NAME[feld]}: ${WERT_NAME[wert] || wert}. Da muss ich nichts ändern.` };
  const zeigeWert = feld === 'geburtstag' ? new Date(wert + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', ...(wert.startsWith('1900') ? {} : { year: 'numeric' }) }) : WERT_NAME[wert] || wert;
  const frage = { contactId: c.id, feld, wert, alt: alt ?? null };
  return { frage, antwort: `Ich habe verstanden: Bei ${c.name} soll ${FELD_NAME[feld]} ${alt ? `von ${WERT_NAME[alt] || alt} ` : ''}auf ${zeigeWert} geändert werden.${feld === 'ansprache' ? ' Offene Entwürfe an den Kontakt formuliere ich dann neu.' : ''} Soll ich das ändern?` };
}

// Erst nach „Ja“: die Änderung am Kontakt speichern
export function aenderungAnwenden(n, frage) {
  const c = n.contacts.find((x) => x.id === frage.contactId);
  if (!c) return false;
  if (frage.feld.startsWith('persoenlich.')) c.persoenlich = { ...(c.persoenlich || {}), [frage.feld.split('.')[1]]: frage.wert };
  else c[frage.feld] = frage.wert;
  if (frage.feld === 'ansprache' && frage.wert === 'du' && (c.naehe || 'neu') === 'neu') c.naehe = 'bekannt';
  return true;
}
