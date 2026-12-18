// Wiedervorlage Eigentümer: Einwertung ohne Auftrag. Postkarte nach 3, 6 und 12 Monaten, Hinweis auf ein
// verkauftes Objekt in der Nähe, Marktbericht. Rein rechnend und getestet; Texte über texte.js (Anrede, Du/Sie).
import { form, anrede, person, dasObjekt, brief } from './texte.js';
import { km, tageZwischen, addTage, eur } from './extras.js';

export const STUFEN = [3, 6, 12];
export const VORLAUF_TAGE = 14; // so früh erscheint eine Postkarte unter „anstehend“

export function plusMonate(t, m) {
  const d = new Date(t + 'T12:00:00'); const tag = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + m);
  d.setDate(Math.min(tag, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d.toISOString().slice(0, 10);
}

// Nächste offene Postkarten-Stufe eines Eintrags
export function naechstePostkarte(w, h) {
  if (w.status !== 'offen') return null;
  const gesendet = new Set((w.postkarten || []).map((p) => p.stufe));
  for (const stufe of STUFEN) {
    if (gesendet.has(stufe)) continue;
    const faellig = plusMonate(w.einwertung.datum, stufe);
    return { stufe, faellig, tage: tageZwischen(h, faellig), ansteht: tageZwischen(h, faellig) <= VORLAUF_TAGE };
  }
  return null;
}

// Verkaufte oder beurkundete Objekte im Umkreis (für „bei Ihnen in der Nähe verkauft“)
export function verkauftInDerNaehe(s, w, umkreisKm = 8) {
  if (!w.lat) return [];
  return s.objects.filter((o) => ['Verkauft', 'Notar'].includes(o.status) && o.lat)
    .map((o) => ({ o, km: Math.round(km(w, o) * 10) / 10 })).filter((x) => x.km <= umkreisKm).sort((a, b) => a.km - b.km);
}

// Anlass-Vorschläge je Eintrag, das Dringendste zuerst
export function anlassVorschlaege(s, w, h) {
  if (w.status !== 'offen') return [];
  const out = [];
  const pk = naechstePostkarte(w, h);
  if (pk) out.push({ art: 'postkarte', stufe: pk.stufe, faellig: pk.faellig, tage: pk.tage, titel: `Postkarte nach ${pk.stufe} Monaten`, ansteht: pk.ansteht });
  const nah = verkauftInDerNaehe(s, w)[0];
  if (nah && !(w.erledigt || []).includes('nah:' + nah.o.id)) out.push({ art: 'nah', objektId: nah.o.id, km: nah.km, titel: `${nah.o.status === 'Notar' ? 'Gerade beurkundet' : 'Verkauft'} in der Nähe: ${nah.o.titel}, ${nah.o.ort} (${String(nah.km).replace('.', ',')} km)`, ansteht: true });
  const quartal = `${h.slice(0, 4)}-Q${Math.floor((Number(h.slice(5, 7)) - 1) / 3) + 1}`;
  if (tageZwischen(w.einwertung.datum, h) >= 60 && !(w.erledigt || []).includes('markt:' + quartal)) out.push({ art: 'markt', quartal, titel: `Marktbericht ${quartal.replace('-', ' ')} für ${w.ort}`, ansteht: false });
  return out.sort((a, b) => (b.ansteht - a.ansteht) || ((a.tage ?? 99) - (b.tage ?? 99)));
}

// Übersicht „anstehende Postkarten“
export function anstehendePostkarten(s, h) {
  return (s.wiedervorlage || []).map((w) => ({ w, c: s.contacts.find((c) => c.id === w.contactId), pk: naechstePostkarte(w, h) }))
    .filter((x) => x.c && x.pk && x.pk.ansteht && x.c.werbung !== false).sort((a, b) => a.pk.faellig.localeCompare(b.pk.faellig));
}

// Liste unter Wachstum: alle offenen Einträge mit Monaten seit der Einwertung
export function wiedervorlageListe(s, h) {
  return (s.wiedervorlage || []).map((w) => ({ w, c: s.contacts.find((c) => c.id === w.contactId), monate: Math.floor(tageZwischen(w.einwertung.datum, h) / 30.4), vorschlaege: anlassVorschlaege(s, w, h) }))
    .filter((x) => x.c).sort((a, b) => (a.w.status === 'offen' ? 0 : 1) - (b.w.status === 'offen' ? 0 : 1) || (b.vorschlaege.filter((v) => v.ansteht).length - a.vorschlaege.filter((v) => v.ansteht).length));
}

// Rückseite der Postkarte: kurz, persönlich, handschriftlich gedacht
export function postkartenText({ c, w, stufe }) {
  const f = form(c);
  const sein = /wohnung/i.test(w.objektArt) ? f.v('Ihre Wohnung', 'deine Wohnung', 'eure Wohnung') : f.v('Ihr Haus', 'dein Haus', 'euer Haus');
  const zeit = stufe === 3 ? 'vor ein paar Monaten' : stufe === 6 ? 'vor einem halben Jahr' : 'vor gut einem Jahr';
  const mitte = stufe === 3
    ? `${zeit} durfte ich mir ${sein} in ${w.ort} ansehen. Ich hoffe, ${f.v('es geht Ihnen gut', 'es geht dir gut', 'es geht euch gut')}!`
    : stufe === 6 ? `${zeit} haben wir über ${sein} in ${w.ort} gesprochen. Seitdem hat sich am Markt einiges getan, gerade in ${w.ort} werden gute Häuser schnell gesucht.`
    : `${zeit} war ich bei ${f.v('Ihnen', 'dir', 'euch')} in ${w.ort}. Ein Jahr ist eine gute Gelegenheit, den Wert einmal neu einzuordnen, ganz unverbindlich.`;
  const schluss = f.v('Wenn Sie Fragen haben oder Pläne sich ändern: Ich bin gern für Sie da.', 'Wenn du Fragen hast oder sich Pläne ändern: Ich bin gern für dich da.', 'Wenn ihr Fragen habt oder sich Pläne ändern: Ich bin gern für euch da.');
  return `${anrede(c)}\n${mitte}\n${schluss}\n\nHerzliche Grüße\nNele König`;
}

// Anschrift für die Postkarte
export function anschrift(c, w) {
  const p = person(c);
  const name = ['Ehepaar', 'Familie'].includes(p.anrede) ? `${p.anrede} ${p.nachname}` : p.anrede === 'ohne' || p.anrede === 'Firma' ? c.name : `${p.anrede} ${p.titel ? p.titel + ' ' : ''}${p.vorname ? p.vorname + ' ' : ''}${p.nachname}`;
  return [name, w.strasse, `${w.plz} ${w.ort}`];
}

// Mail-Text für „verkauft in der Nähe“ und Marktbericht
export function wiedervorlageText({ c, w, art, o }) {
  const f = form(c);
  const sein = /wohnung/i.test(w.objektArt) ? f.v('Ihre Wohnung', 'deine Wohnung', 'eure Wohnung') : f.v('Ihr Haus', 'dein Haus', 'euer Haus');
  const zeilen = art === 'nah'
    ? [`ich musste an ${sein} denken: Ganz in der Nähe, in ${o.ort}, habe ich gerade ${dasObjekt(o).replace(/^das /, 'ein ').replace(/^die /, 'eine ')} ${o.status === 'Notar' ? 'zum Notar gebracht' : 'verkauft'}${o.preis ? `, für rund ${eur(Math.round(o.preis / 5000) * 5000)}` : ''}.`,
      `Das zeigt ganz gut, wie gefragt die Lage gerade ist. Wenn ${f.v('Sie mögen', 'du magst', 'ihr mögt')}, sage ich ${f.v('Ihnen', 'dir', 'euch')}, was das für ${sein} bedeutet. Ganz unverbindlich.`]
    : [`zum Quartalswechsel habe ich mir den Markt in ${w.ort} und Umgebung wieder genau angesehen. Eine kurze Zusammenfassung schicke ich ${f.v('Ihnen', 'dir', 'euch')} gern mit, weil wir uns ${sein} damals gemeinsam angesehen haben.`,
      `Wenn ${f.v('Sie', 'du', 'ihr')} wissen ${f.v('möchten', 'möchtest', 'möchtet')}, wo ${sein} heute ungefähr steht, rechne ich das gern neu. Ganz ohne Verpflichtung.`];
  return brief(c, zeilen);
}

export const naechsteStufeText = (pk) => (pk ? `${pk.stufe}-Monats-Karte ${pk.tage < 0 ? `seit ${-pk.tage} T. fällig` : pk.tage === 0 ? 'heute' : `in ${pk.tage} T.`}` : 'alle Karten verschickt');
export { addTage };
