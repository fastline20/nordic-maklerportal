// Wochenbericht an Verkäufer: je Objekt einstellbar (aus, Link zum Verkäufer-Cockpit, PDF, WhatsApp-Text),
// Tag und Uhrzeit (Standard Freitag 12 Uhr) und ob Nele ihn vor dem Versand kurz sieht.
// Inhalt kommt automatisch aus dem Objekt; Ton und Anrede über texte.js. Rein rechnend und getestet.
import { form, brief, dasObjekt, wann, uhr, mitArtikel } from './texte.js';
import { unterlagenAmpel, fristenStatus, tageZwischen, addTage, eur } from './extras.js';

export const MODI = [['aus', 'aus'], ['link', 'Link zum Verkäufer-Cockpit'], ['pdf', 'PDF im Anhang'], ['whatsapp', 'WhatsApp-Text']];
export const WOCHENTAGE = [[1, 'Montag'], [2, 'Dienstag'], [3, 'Mittwoch'], [4, 'Donnerstag'], [5, 'Freitag'], [6, 'Samstag'], [0, 'Sonntag']];
export const STANDARD = { modus: 'link', tag: 5, zeit: '12:00', vorschau: true };
export const AKTIV = ['Aufbereitung', 'Vermarktung', 'Besichtigung', 'Reserviert', 'Notar'];

export function einstellung(s, oid) { return { ...STANDARD, ...(s.wochenbericht?.[oid] || {}) }; }

const d = (t) => new Date(t + 'T12:00:00');
export function kalenderwoche(h) {
  const x = d(h); x.setDate(x.getDate() + 3 - ((x.getDay() + 6) % 7));
  const w1 = new Date(x.getFullYear(), 0, 4);
  return { jahr: x.getFullYear(), kw: 1 + Math.round(((x - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7) };
}

// Ist der Bericht jetzt dran? Tag stimmt und die Uhrzeit ist erreicht.
export function istFaellig(e, h, zeit = '00:00') { return e.modus !== 'aus' && d(h).getDay() === Number(e.tag) && zeit >= e.zeit; }

// Nächster Versandtermin ab heute (inklusive heute, wenn die Uhrzeit noch kommt)
export function naechsterTermin(e, h, zeit = '00:00') {
  if (e.modus === 'aus') return null;
  for (let i = 0; i < 8; i++) {
    const t = addTage(h, i);
    if (d(t).getDay() === Number(e.tag) && (i > 0 || zeit < e.zeit)) return { tag: t, zeit: e.zeit };
  }
  return null;
}

const eigentuemer = (s, o) => (o.beteiligte || []).filter((b) => b.rolle === 'Eigentümer')
  .flatMap((b) => (b.ref.startsWith('p') ? (s.parties.find((p) => p.id === b.ref)?.members || []).map((m) => m.contactId) : [b.ref]));

// Was in den Bericht gehört, aus dem Stand des Objekts
export function berichtsInhalt(s, o, h) {
  const vor7 = addTage(h, -7);
  const termine = s.events.filter((e) => e.objektId === o.id && e.typ === 'Besichtigung' && e.status !== 'abgesagt' && e.tag > vor7 && e.tag <= h);
  const protos = (s.besichtigungsProtokolle || []).filter((p) => p.objektId === o.id && p.datum > vor7 && p.datum <= h);
  const besucher = protos.reduce((a, p) => a + p.personen.filter((x) => x.da).length, 0) || termine.reduce((a, e) => a + (e.teilnehmer || []).length, 0);
  const stimmen = [
    ...protos.flatMap((p) => p.personen.filter((x) => x.da && x.notiz).map((x) => x.notiz)),
    ...(o.feedback || []).filter((f) => f.datum > vor7 && f.text).map((f) => f.text)
  ].slice(0, 4);
  const amp = unterlagenAmpel(o, h);
  const offenVonIhnen = amp.zeilen.filter((z) => z.farbe !== 'gruen' && z.quelle === 'Eigentümer').map((z) => z.name);
  const offenSonst = amp.zeilen.filter((z) => z.farbe !== 'gruen' && z.quelle !== 'Eigentümer').map((z) => ({ name: z.name, quelle: z.quelle }));
  const naechste = s.events.filter((e) => e.objektId === o.id && e.tag > h && e.tag <= addTage(h, 10) && e.status !== 'abgesagt').sort((a, b) => (a.tag + a.start).localeCompare(b.tag + b.start));
  const fristen = fristenStatus(o, h).filter((f) => !f.erledigt && f.tage >= 0 && f.tage <= 21);
  return {
    anfragen: o.anfragen || 0, aufrufe: o.views || 0, besichtigungenGesamt: o.besichtigungen || 0,
    termineWoche: termine.length, besucher, stimmen, preis: o.preis || null, preisVorher: o.preisVorher || null,
    tageAmMarkt: o.seit ? tageZwischen(o.seit, h) : null, offenVonIhnen, offenSonst, naechste, fristen, status: o.status
  };
}

const zahl = (n) => (['keine', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'][n] ?? String(n));
const akk = (t) => t.replace(/^der /, 'den ').replace(/^ein aktueller /, 'einen aktuellen ');
const liste = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a.at(-1));

// Fristen ohne Namen von Interessenten oder Käufern („ohne Namen“ gilt auch im Bericht)
export function fristOhneNamen(t = '') {
  if (/notar/i.test(t)) return 'der Notartermin';
  if (/finanzierung/i.test(t)) return 'die Finanzierungsbestätigung der Kaufinteressenten';
  if (/löschung/i.test(t)) return 'die Löschungsbewilligung der Bank';
  if (/kaufpreis/i.test(t)) return 'die Kaufpreiszahlung';
  if (/übergabe/i.test(t)) return 'die Übergabe';
  if (/reservierung/i.test(t)) return 'das Ende der Reservierung';
  return t.replace(/\s*\(.*?\)/g, '');
}

// Die Sätze des Berichts, je nach Kanal knapp oder ausführlich
function saetze(f, o, i, h, kurz) {
  const sein = dasObjekt(o, { kurz: true }).replace(/^das /, f.v('Ihrem ', 'deinem ', 'eurem ')).replace(/^die /, f.v('Ihrer ', 'deiner ', 'eurer ')); // Dativ: „bei deinem Haus“
  const out = [];
  const verkauft = ['Reserviert', 'Notar'].includes(i.status);
  if (verkauft) out.push(i.status === 'Notar' ? 'Wir sind auf der Zielgeraden: Der Kaufvertrag ist auf dem Weg, jetzt geht es um die letzten Unterlagen und Termine.' : 'Die Reservierung steht, jetzt bereiten wir den Notartermin vor.');
  else out.push(i.termineWoche
    ? `Diese Woche ${i.termineWoche === 1 ? 'hatten wir eine Besichtigung' : `hatten wir ${zahl(i.termineWoche)} Besichtigungen`}${i.besucher ? ` mit ${i.besucher === 1 ? 'einer Partei' : `${zahl(i.besucher)} Parteien`}` : ''}.`
    : 'Diese Woche gab es keine Besichtigung.');
  if (i.stimmen.length) out.push(kurz ? `Was die Leute sagen: ${i.stimmen.slice(0, 2).map((x) => `„${x}“`).join(', ')}.` : `Was ich aus den Gesprächen mitgenommen habe, ohne Namen: ${i.stimmen.map((x) => `„${x}“`).join(', ')}.`);
  if (!verkauft) out.push(`Insgesamt haben sich bisher ${i.anfragen} Interessenten gemeldet${kurz ? '' : `, ${i.besichtigungenGesamt} waren schon vor Ort, und die Anzeige wurde rund ${(Math.round(i.aufrufe / 100) * 100).toLocaleString('de-DE')} Mal angesehen`}.`);
  if (i.preis && !verkauft) out.push(i.preisVorher && i.preisVorher !== i.preis ? `Der Angebotspreis steht jetzt bei ${eur(i.preis)} (vorher ${eur(i.preisVorher)}).` : `Der Angebotspreis steht unverändert bei ${eur(i.preis)}.`);
  if (i.offenVonIhnen.length) out.push(`Von ${f.v('Ihnen', 'dir', 'euch')} brauche ich noch ${liste(i.offenVonIhnen.map((x) => akk(mitArtikel(x))))}. Ein Foto oder Scan reicht völlig.`);
  if (!kurz && i.offenSonst.length) out.push(`Bei den Ämtern und der Hausverwaltung habe ich ${liste(i.offenSonst.map((x) => akk(mitArtikel(x.name))))} angefordert, darum kümmere ich mich.`);
  const schritte = [
    ...i.naechste.slice(0, 3).map((e) => `${wann(e.tag, h)} um ${uhr(e.start)} ${e.typ === 'Besichtigung' ? (/Sammel/.test(e.titel) ? 'eine Sammelbesichtigung' : 'eine Besichtigung') : e.typ === 'Notar' ? 'der Notartermin' : 'ein Termin'}`),
    ...i.fristen.filter((x) => !i.naechste.some((e) => e.typ === 'Notar' && /notar/i.test(x.titel))).slice(0, 2).map((x) => `${wann(x.datum, h)} ${fristOhneNamen(x.titel)}`)
  ];
  out.push(schritte.length ? `Als Nächstes: ${liste(schritte)}.` : `Als Nächstes kümmere ich mich darum, mehr Interessenten zur Besichtigung zu bringen.`);
  return { sein, out };
}

export function wochenberichtText({ c, o, inhalt: i, modus = 'link', link = '', h }) {
  const f = form(c);
  if (modus === 'whatsapp') {
    const { sein, out } = saetze(f, o, i, h, true);
    return brief(c, [`kurz der Wochenstand zu ${sein} in ${o.ort}:`, out.join(' '), f.v('Wenn Sie Fragen haben, rufen Sie mich gern an.', 'Wenn du Fragen hast, ruf mich gern an.', 'Wenn ihr Fragen habt, ruft mich gern an.')], { kanal: 'WhatsApp' });
  }
  const { sein, out } = saetze(f, o, i, h, modus === 'link');
  return brief(c, [
    `hier wie versprochen mein Überblick über die Woche bei ${sein} in ${o.ort}.`,
    ...out,
    modus === 'link' ? `Alles im Detail, mit den Rückmeldungen der Interessenten und dem Stand der Unterlagen, ${f.v('sehen Sie', 'siehst du', 'seht ihr')} jederzeit in ${f.v('Ihrem', 'deinem', 'eurem')} Verkaufsstand:\n${link}` : `Den ausführlichen Bericht mit allen Zahlen hänge ich ${f.v('Ihnen', 'dir', 'euch')} als PDF an.`,
    f.v('Wenn Sie Fragen haben, rufen Sie mich jederzeit an.', 'Wenn du Fragen hast, ruf mich jederzeit an.', 'Wenn ihr Fragen habt, ruft mich jederzeit an.')
  ]);
}

export const cockpitLink = (o) => `https://[portal-adresse]/cockpit/${o.id}`;

// Ein Bericht je Eigentümer der Verkäufer-Partei
export function berichtFuer(s, o, cid, h) {
  const e = einstellung(s, o.id);
  const c = s.contacts.find((x) => x.id === cid);
  const modus = e.modus === 'aus' ? 'link' : e.modus;
  const whatsapp = modus === 'whatsapp' && c?.phones?.length;
  const { jahr, kw } = kalenderwoche(h);
  return {
    ref: `wb:${o.id}:${cid}:${jahr}-${kw}`, auto: 'bericht', anlass: 'wochenbericht', kanal: whatsapp ? 'WhatsApp' : 'Mail', an: cid, objektId: o.id,
    betreff: `Wochenbericht ${o.titel}, KW ${kw}`, text: wochenberichtText({ c, o, inhalt: berichtsInhalt(s, o, h), modus: modus === 'whatsapp' && !whatsapp ? 'link' : modus, link: cockpitLink(o), h }),
    anhang: modus === 'pdf' ? `Wochenbericht-${o.id}-KW${kw}.pdf` : null, autoVersand: !e.vorschau, sendeAb: `${h}T${e.zeit}`
  };
}

// Automation: zum eingestellten Termin je Objekt und Eigentümer einen Entwurf (oder „geht automatisch“)
export function wochenberichtVorschlaege(s, h, { zeit = '23:59', erzwingen = false } = {}) {
  return s.objects.filter((o) => AKTIV.includes(o.status)).flatMap((o) => {
    const e = einstellung(s, o.id);
    if (e.modus === 'aus' || (!erzwingen && !istFaellig(e, h, zeit))) return [];
    return [...new Set(eigentuemer(s, o))].filter((cid) => s.contacts.some((c) => c.id === cid)).map((cid) => berichtFuer(s, o, cid, h));
  });
}
