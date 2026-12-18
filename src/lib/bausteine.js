// PropStack-Textbausteine in Sie- und Du-Fassung.
// PropStack verschickt über die Schnittstelle nur mit Textbausteinen (snippet_id). Deshalb gibt es je Anlass
// zwei Bausteine, einen auf Sie und einen auf Du. Beim Entwurf wählt das Portal die Fassung nach der Ansprache
// am Kontakt; Nele kann im Entwurf umschalten. Die IDs sind Platzhalter, bis PropStack angebunden ist.

export const FASSUNGEN = [['sie', 'Sie'], ['du', 'Du']];

const B = (anlass, name, sie, du) => ({ anlass, name, sie: { id: '', text: sie }, du: { id: '', text: du } });

export const STANDARD_BAUSTEINE = [
  B('expose', 'Exposé senden',
    '{anrede}\n\nvielen Dank für Ihr Interesse an {objekt} in {ort}. Im Anhang finden Sie das ausführliche Exposé mit Grundrissen und die Widerrufsbelehrung.\n\nWenn Sie es sich ansehen möchten, schreiben Sie mir einfach, wann es Ihnen passt.\n\n{gruss}',
    '{anrede}\n\ndanke für dein Interesse an {objekt} in {ort}. Im Anhang findest du das ausführliche Exposé mit Grundrissen und die Widerrufsbelehrung.\n\nWenn du es dir ansehen möchtest, schreib mir einfach, wann es dir passt.\n\n{gruss}'),
  B('unterlagen', 'Unterlagen nach dem Termin',
    '{anrede}\n\nschön, dass wir uns heute gesehen haben. Wie versprochen schicke ich Ihnen die Unterlagen zu {objekt}.\n\nWenn beim Lesen Fragen aufkommen, rufen Sie mich gern an.\n\n{gruss}',
    '{anrede}\n\nschön, dass wir uns heute gesehen haben. Wie versprochen schicke ich dir die Unterlagen zu {objekt}.\n\nWenn beim Lesen Fragen aufkommen, ruf mich gern an.\n\n{gruss}'),
  B('terminbestaetigung', 'Terminbestätigung',
    '{anrede}\n\nhiermit bestätige ich unseren Termin {termin}. Ich freue mich auf Sie.\n\nFalls Ihnen etwas dazwischenkommt, geben Sie mir einfach kurz Bescheid.\n\n{gruss}',
    '{anrede}\n\nhiermit bestätige ich unseren Termin {termin}. Ich freue mich auf dich.\n\nFalls dir etwas dazwischenkommt, sag mir einfach kurz Bescheid.\n\n{gruss}'),
  B('erinnerung', 'Terminerinnerung (24 Std. vorher)',
    '{anrede}\n\nich freue mich auf morgen! Wir sehen uns {termin}.\n\nFalls Ihnen etwas dazwischenkommt, geben Sie mir kurz Bescheid.\n\n{gruss}',
    '{anrede}\n\nich freue mich auf morgen! Wir sehen uns {termin}.\n\nFalls dir etwas dazwischenkommt, sag mir kurz Bescheid.\n\n{gruss}'),
  B('absage', 'Absage an Interessenten',
    '{anrede}\n\nich wollte mich persönlich bei Ihnen melden: Für {objekt} hat sich ein Käufer entschieden. Das tut mir leid, ich weiß, dass es Ihnen gefallen hat.\n\nIch behalte Ihre Suche im Blick und melde mich, sobald ich etwas Passendes habe, oft schon bevor es auf den Portalen steht.\n\n{gruss}',
    '{anrede}\n\nich wollte mich persönlich bei dir melden: Für {objekt} hat sich ein Käufer entschieden. Das tut mir leid, ich weiß, dass es dir gefallen hat.\n\nIch behalte deine Suche im Blick und melde mich, sobald ich etwas Passendes habe, oft schon bevor es auf den Portalen steht.\n\n{gruss}'),
  B('feedback', 'Nachfrage nach der Besichtigung',
    '{anrede}\n\nschön, dass Sie zur Besichtigung gekommen sind! Wie ist Ihr Eindruck? Schreiben Sie mir gern ganz ehrlich, was Ihnen gefallen hat und was nicht.\n\n{gruss}',
    '{anrede}\n\nschön, dass du zur Besichtigung gekommen bist! Wie ist dein Eindruck? Schreib mir gern ganz ehrlich, was dir gefallen hat und was nicht.\n\n{gruss}'),
  B('geburtstag', 'Geburtstag',
    '{anrede}\n\nherzlichen Glückwunsch zum Geburtstag! Ich wünsche Ihnen einen richtig schönen Tag mit Ihren Liebsten.\n\n{gruss}',
    '{anrede}\n\nalles Liebe zum Geburtstag! Ich wünsche dir einen richtig schönen Tag. Lass dich feiern!\n\n{gruss}'),
  B('jubilaeum', 'Kauf-Jubiläum',
    '{anrede}\n\nkaum zu glauben, wie schnell die Zeit vergeht: Heute vor einem Jahr haben Sie die Schlüssel bekommen. Ich hoffe, Sie fühlen sich richtig wohl!\n\n{gruss}',
    '{anrede}\n\nkaum zu glauben, wie schnell die Zeit vergeht: Heute vor einem Jahr hast du die Schlüssel bekommen. Ich hoffe, du fühlst dich richtig wohl!\n\n{gruss}'),
  B('wochenbericht', 'Wochenbericht an Verkäufer',
    '{anrede}\n\nhier mein Überblick über die Woche bei Ihrer Immobilie in {ort}.\n\n{bericht}\n\nWenn Sie Fragen haben, rufen Sie mich jederzeit an.\n\n{gruss}',
    '{anrede}\n\nhier mein Überblick über die Woche bei deiner Immobilie in {ort}.\n\n{bericht}\n\nWenn du Fragen hast, ruf mich jederzeit an.\n\n{gruss}'),
  B('bewertung', 'Bitte um Google-Bewertung',
    '{anrede}\n\nnoch einmal herzlichen Glückwunsch zum Notartermin! Darf ich Sie um einen kleinen Gefallen bitten? Wenn Sie zufrieden waren, würden mir ein paar Sätze bei Google sehr helfen: {link}\n\n{gruss}',
    '{anrede}\n\nnoch einmal herzlichen Glückwunsch zum Notartermin! Darf ich dich um einen kleinen Gefallen bitten? Wenn du zufrieden warst, würden mir ein paar Sätze bei Google sehr helfen: {link}\n\n{gruss}'),
  B('angebot', 'Objekt an Suchkunden',
    '{anrede}\n\nich habe etwas, das gut zu Ihrer Suche passt: {objekt} in {ort}. Wenn Sie mögen, zeige ich es Ihnen in den nächsten Tagen.\n\n{gruss}',
    '{anrede}\n\nich habe etwas, das gut zu deiner Suche passt: {objekt} in {ort}. Wenn du magst, zeige ich es dir in den nächsten Tagen.\n\n{gruss}'),
  B('preis', 'Vorschlag zur Vermarktung',
    '{anrede}\n\nich möchte Ihnen eine ehrliche Einschätzung zu {objekt} geben. Hätten Sie in den nächsten Tagen Zeit für ein kurzes Telefonat?\n\n{gruss}',
    '{anrede}\n\nich möchte dir eine ehrliche Einschätzung zu {objekt} geben. Hast du in den nächsten Tagen Zeit für ein kurzes Telefonat?\n\n{gruss}'),
  B('nachhaken', 'Nachhaken bei Fristen',
    '{anrede}\n\nich melde mich wegen {objekt} in {ort}: {frist}. Können Sie mir kurz sagen, wie der Stand ist?\n\nVielen Dank!\n\n{gruss}',
    '{anrede}\n\nich melde mich wegen {objekt} in {ort}: {frist}. Kannst du mir kurz sagen, wie der Stand ist?\n\nDanke dir!\n\n{gruss}'),
  B('wiedervorlage', 'Wiedervorlage Eigentümer',
    '{anrede}\n\nwir hatten uns vor einiger Zeit Ihre Immobilie in {ort} gemeinsam angesehen. Wenn Sie mögen, sage ich Ihnen unverbindlich, wo sie heute ungefähr steht.\n\n{gruss}',
    '{anrede}\n\nwir hatten uns vor einiger Zeit deine Immobilie in {ort} gemeinsam angesehen. Wenn du magst, sage ich dir unverbindlich, wo sie heute ungefähr steht.\n\n{gruss}')
];

// Platzhalter-IDs, bis die echten aus PropStack eingetragen sind
export function standardBausteine() {
  return STANDARD_BAUSTEINE.map((b, i) => ({ ...b, sie: { ...b.sie, id: `PS-${101 + i * 2}` }, du: { ...b.du, id: `PS-${102 + i * 2}` } }));
}

// Welche Fassung passt zum Kontakt? Du nur, wenn am Kontakt „Du“ steht; Sie mit Vornamen bleibt Sie.
export function fassungFuer(c) { return c?.ansprache === 'du' ? 'du' : 'sie'; }

// Anlass eines Entwurfs aus Automation und Referenz
export function anlassVon(e = {}) {
  const ref = e.ref || '';
  if (e.anlass) return e.anlass;
  if (/^anlass:Geburtstag/.test(ref)) return 'geburtstag';
  if (/^anlass:Kauf/.test(ref)) return 'jubilaeum';
  if (/^bewertung/.test(ref)) return 'bewertung';
  if (/^(wb|bericht|cockpit):/.test(ref)) return 'wochenbericht';
  if (/^fristmail:/.test(ref)) return 'nachhaken';
  if (/^wv:/.test(ref)) return 'wiedervorlage';
  if (/^suchkunde:/.test(ref)) return 'angebot';
  return { anfrage: 'expose', feedback: 'feedback', bericht: 'wochenbericht', preis: 'preis', offmarket: 'angebot', erinnerung: 'erinnerung', fristen: 'nachhaken', bewertung: 'bewertung' }[e.auto] || null;
}

export function bausteinFuer(liste, anlass) { return (liste || []).find((b) => b.anlass === anlass) || null; }

// Felder, die ein neuer Entwurf mitbekommt: Anlass, gewählte Fassung, PropStack-Baustein-ID
export function bausteinFelder(s, e) {
  if (e.typ === 'aufgabe' || e.kanal === 'Social') return {};
  const anlass = anlassVon(e);
  if (!anlass) return {};
  const c = (s.contacts || []).find((x) => x.id === e.an);
  const fassung = e.fassung || fassungFuer(c);
  const b = bausteinFuer(s.bausteine, anlass);
  return { anlass, fassung, bausteinId: b?.[fassung]?.id || '' };
}

// Anzeige im Entwurf: „Fassung: Du · PropStack-Baustein PS-102“
export function fassungsZeile(e, liste) {
  const f = e.fassung || 'sie';
  const b = bausteinFuer(liste, e.anlass);
  const id = b?.[f]?.id || e.bausteinId || '';
  return `Fassung: ${f === 'du' ? 'Du' : 'Sie'} · PropStack-Baustein ${id || 'noch ohne ID'}`;
}

// Prüft die Verwaltung: fehlende IDs, Du-Fassung mit Sie-Formen und umgekehrt
const SIE_FORMEN = /(?<![.!?]\s|^|\n)\b(Sie|Ihnen|Ihre|Ihrer|Ihrem|Ihren)\b|\bIhnen\b/;
const DU_FORMEN = /\b(du|dir|dich|dein|deine|deiner|deinem|deinen)\b/i;
export function pruefeBaustein(b) {
  const hinweise = [];
  for (const f of ['sie', 'du']) if (!b[f]?.id) hinweise.push(`${f === 'du' ? 'Du' : 'Sie'}-Fassung ohne PropStack-ID`);
  const ohne = (t = '') => t.replace(/\{[^}]+\}/g, '');
  if (SIE_FORMEN.test(ohne(b.du?.text))) hinweise.push('Du-Fassung enthält Sie-Formen');
  if (DU_FORMEN.test(ohne(b.sie?.text))) hinweise.push('Sie-Fassung enthält Du-Formen');
  return hinweise;
}
