// Texte nach außen: Anrede und Ton je Kontakt, Bezug auf Objekt, Termin und Gespräch.
// Wunsch Fast (17.12.2026): persönlich, mit Inhalt, wie ein Mensch schreibt; keine Antwort-Codes,
// keine "Liebe(r)"-Platzhalter. Am Kontakt steht, wie nah Nele dem Kunden ist (Anrede, Du/Sie, Vorname).
// Alles rein rechnend; die Seiten und Automationen rufen nur auf.

const tag = (t) => new Date(t + 'T12:00:00');
const tage = (a, b) => Math.round((tag(b) - tag(a)) / 864e5);
const WOCHENTAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const ZAHLWORT = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const eur = (v) => Math.round(v).toLocaleString('de-DE') + ' €';

export const ANREDEN = ['Frau', 'Herr', 'Ehepaar', 'Familie', 'Firma', 'ohne'];
export const ANSPRACHEN = [['sie', 'Sie, mit Nachnamen'], ['sie-vorname', 'Sie, mit Vornamen'], ['du', 'Du, mit Vornamen']];
export const NAEHE = [['neu', 'Neu, noch nicht persönlich kennengelernt'], ['bekannt', 'Bekannt, freundlich'], ['vertraut', 'Vertraut, eng']];

// Name zerlegen, wenn Anrede, Vor- oder Nachname am Kontakt noch fehlen
export function person(c) {
  if (!c) return { anrede: 'ohne', vorname: '', nachname: '', titel: '', ansprache: 'sie', naehe: 'neu', partner: '', partnerRolle: '', kinder: '', interessen: '' };
  let rest = (c.name || '').trim();
  let anrede = c.anrede || '';
  let titel = c.titel ?? '';
  const m = rest.match(/^(Ehepaar|Familie|Herr|Frau)\s+(.+)$/);
  if (m) { anrede ||= m[1]; rest = m[2]; }
  const t = rest.match(/^(Dr\.|Prof\.)\s+(.+)$/);
  if (t) { titel ||= t[1]; rest = t[2]; }
  const teile = rest.split(/\s+/);
  const nachname = c.nachname || teile.at(-1) || '';
  const vorname = c.vorname ?? (teile.length > 1 && !/^[A-ZÄÖÜ]\.$/.test(teile[0]) ? teile[0] : '');
  if (!anrede) anrede = c.typ === 'Partner' ? 'Firma' : 'ohne';
  const p = c.persoenlich || {};
  return { anrede, vorname, nachname, titel, ansprache: c.ansprache || 'sie', naehe: c.naehe || 'neu', partner: p.partner || '', partnerRolle: p.partnerRolle || '', kinder: p.kinder || '', interessen: p.interessen || '' };
}

// Form der Ansprache: v('Sie', 'du', 'ihr') liefert die passende Variante
export function form(c) {
  const p = person(c);
  const paar = ['Ehepaar', 'Familie'].includes(p.anrede);
  const modus = p.ansprache === 'du' ? (paar ? 'ihr' : 'du') : 'sie';
  return { ...p, modus, paar, v: (sie, du, ihr = du) => (modus === 'sie' ? sie : modus === 'du' ? du : ihr) };
}

// Erste Zeile: "Liebe Frau Möller," / "Lieber Henrik," / "Liebe Frau Brandt, lieber Herr Brandt,"
export function anrede(c, { kanal = 'Mail', herzlich = false } = {}) {
  if (herzlich) kanal = 'Mail';
  const p = form(c);
  if (p.anrede === 'Firma') return 'Guten Tag,';
  const name = (p.titel ? p.titel + ' ' : '') + p.nachname;
  const duName = p.vorname || p.nachname;
  if (p.ansprache !== 'sie') {
    // Vorname, ob mit Du oder Sie
    if (p.anrede === 'Ehepaar' && p.partner) return `${p.naehe === 'neu' ? 'Hallo' : 'Liebe'} ${p.partner}, ${p.naehe === 'neu' ? '' : 'lieber '}${duName},`.replace(', ,', ',');
    if (p.anrede === 'Familie' || p.anrede === 'Ehepaar') return `${p.naehe === 'neu' ? 'Hallo' : 'Liebe'} Familie ${p.nachname},`;
    if (p.naehe === 'neu' || kanal === 'WhatsApp' && p.naehe === 'bekannt') return `Hallo ${duName},`;
    return `${p.anrede === 'Frau' ? 'Liebe' : p.anrede === 'Herr' ? 'Lieber' : 'Hallo'} ${duName},`;
  }
  if (p.anrede === 'Ehepaar') return p.naehe === 'neu' ? `Guten Tag Frau ${p.nachname}, guten Tag Herr ${p.nachname},` : `Liebe Frau ${p.nachname}, lieber Herr ${p.nachname},`;
  if (p.anrede === 'Familie') return p.naehe === 'neu' ? `Guten Tag Familie ${p.nachname},` : `Liebe Familie ${p.nachname},`;
  if (p.anrede === 'ohne') {
    const voll = p.vorname && !/^[A-ZÄÖÜ]\.?$/.test(p.vorname) ? `${p.vorname} ${p.nachname}` : '';
    return voll ? `Guten Tag ${voll},` : 'Guten Tag,';
  }
  if (p.naehe === 'neu') return `Guten Tag ${p.anrede} ${name},`;
  if (kanal === 'WhatsApp' && p.naehe === 'bekannt') return `Hallo ${p.anrede} ${name},`;
  return `${p.anrede === 'Frau' ? 'Liebe' : 'Lieber'} ${p.anrede} ${name},`;
}

// Gruß am Ende, nach Nähe und Kanal
export function gruss(c, { kanal = 'Mail', zusatz } = {}) {
  const p = person(c);
  const formel = zusatz || (p.naehe === 'vertraut' ? 'Liebe Grüße' : p.naehe === 'bekannt' ? 'Herzliche Grüße' : 'Viele Grüße');
  return kanal === 'Mail' && p.naehe === 'neu' ? `${formel}\nNele\n\nNordic Immobilien GmbH` : `${formel}\nNele`;
}

// Ein Brief: Anrede, Absätze, Gruß. Leere Absätze fallen weg.
export function brief(c, absaetze, opt = {}) {
  const rumpf = absaetze.filter(Boolean).map((a, i) => (i === 0 ? a.charAt(0).toLowerCase() + a.slice(1) : a));
  return [anrede(c, opt), '', rumpf.join('\n\n'), '', gruss(c, { ...opt, kanal: opt.herzlich ? 'WhatsApp' : opt.kanal })].join('\n');
}

// Zeit und Tag so, wie man es sagt
export const uhr = (t = '') => (t.endsWith(':00') ? String(Number(t.slice(0, 2))) + ' Uhr' : t.replace(/^0/, '') + ' Uhr');
export function wann(t, h) {
  const d = tage(h, t);
  if (d === 0) return 'heute';
  if (d === 1) return 'morgen';
  if (d === 2) return 'übermorgen';
  const wt = WOCHENTAG[tag(t).getDay()];
  if (d > 0 && d < 7) return `am ${wt}`;
  return `am ${wt}, ${tag(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`;
}
export const datumLang = (t) => tag(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });

// Das Objekt mit Artikel: "das Einfamilienhaus mit Ostseeblick", "die Altbauwohnung am Düsternbrooker Weg"
export function dasObjekt(o, { kurz = false } = {}) {
  if (!o) return 'die Immobilie';
  const weiblich = /wohnung|hälfte|villa|etage|kate/i.test(o.titel || o.art || '');
  if (kurz) return /grundstück/i.test(o.art || o.titel) ? 'das Grundstück' : /wohnung/i.test(o.art || o.titel) ? 'die Wohnung' : weiblich ? 'die Doppelhaushälfte' : 'das Haus';
  return `${weiblich ? 'die' : 'das'} ${o.titel}`;
}
const art = (o) => dasObjekt(o, { kurz: true });
const es = (o) => (art(o).startsWith('die') ? 'sie' : 'es');
const am = (o) => dasObjekt(o).replace(/^das /, 'am ').replace(/^die /, 'an der ');
const dem = (o) => dasObjekt(o).replace(/^das /, 'dem ').replace(/^die /, 'der ');
const umgebung = (ort = '') => (/Eckernförde/.test(ort) ? 'am Strand' : /Kiel/.test(ort) ? 'an der Förde' : /Rendsburg|Büdelsdorf/.test(ort) ? 'am Kanal' : 'an der frischen Luft');
const ersterSatz = (t = '') => (t.match(/^[^.!?]+[.!?]/) || [t])[0];
const gross = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const zahlwort = (n) => (n >= 0 && n <= 12 ? ZAHLWORT[n] : String(n));
const wahl = (c, liste) => liste[[...(c?.id || 'x')].reduce((a, z) => a + z.charCodeAt(0), 0) % liste.length];

// ---- Automationen ----

// A1 · Erste Antwort auf eine Anfrage
export function anfrageText({ c, o, frage = '', slots = [], h, urlaubBis, kanal = 'Mail' }) {
  const f = form(c);
  const zeiten = slots.slice(0, 2).map((x) => `${wann(x.tag, h)} ab ${uhr(x.von)}`);
  const vorschlag = zeiten.length ? `Wie wäre es ${zeiten.join(' oder ')}? ${f.v('Sagen Sie mir einfach, was Ihnen passt, dann trage ich Sie ein. Wenn beides nicht geht, finden wir sicher einen anderen Termin, gern auch am frühen Abend.', 'Sag mir einfach, was dir passt. Wenn beides nicht geht, finden wir einen anderen Termin, gern auch am frühen Abend.', 'Sagt mir einfach, was euch passt. Wenn beides nicht geht, finden wir einen anderen Termin, gern auch am frühen Abend.')}` : f.v('Schreiben Sie mir gern, wann es Ihnen passt.', 'Schreib mir gern, wann es dir passt.', 'Schreibt mir gern, wann es euch passt.');
  const fragtFrei = /noch (zu haben|frei|verfügbar)|verfügbar/i.test(frage);
  return brief(c, [
    `${f.v('vielen Dank für Ihr Interesse', 'danke für dein Interesse', 'danke für euer Interesse')} an ${dem(o)} in ${o.ort}.${fragtFrei ? ` Ja, ${art(o)} ist noch zu haben.` : ''} Ich zeige ${es(o)} ${f.v('Ihnen', 'dir', 'euch')} sehr gern.`,
    o.beschreibung ? `Kurz vorab, was ${art(o)} ausmacht: ${o.beschreibung}` : '',
    urlaubBis ? `Ich bin gerade im Urlaub und ab dem ${datumLang(urlaubBis)} wieder da. ${vorschlag}` : vorschlag,
    kanal === 'Mail' ? `Im Anhang ${f.v('finden Sie', 'findest du', 'findet ihr')} das ausführliche Exposé mit Grundrissen und, wie vorgeschrieben, die Widerrufsbelehrung.` : `Das Exposé mit Grundrissen schicke ich ${f.v('Ihnen', 'dir', 'euch')} gleich per Mail, zusammen mit der Widerrufsbelehrung.`
  ], { kanal });
}

// A2 · Nachfassen nach der Besichtigung, offene Frage statt Skala
export function feedbackText({ c, o, e, notiz = '', h }) {
  const f = form(c);
  const tags = c?.tags || [];
  const wannWar = e.tag === h ? 'heute' : tage(e.tag, h) === 1 ? 'gestern' : `am ${WOCHENTAG[tag(e.tag).getDay()]}`;
  const naechster = tags.includes('Kapitalanleger')
    ? f.v(`Wenn es für Sie als Kapitalanlage interessant ist, schicke ich Ihnen gern die Unterlagen der Hausverwaltung und eine Aufstellung der laufenden Kosten.`, `Wenn es für dich als Kapitalanlage interessant ist, schicke ich dir gern die Unterlagen der Hausverwaltung und eine Aufstellung der laufenden Kosten.`)
    : f.v(`Wenn Sie ${art(o).startsWith('die') ? 'sie' : 'es'} noch einmal in Ruhe ansehen möchten${tags.includes('Familie') || f.kinder ? ', gern auch mit der ganzen Familie' : ''}, mache ich gern einen zweiten Termin.`, `Wenn du ${art(o).startsWith('die') ? 'sie' : 'es'} noch einmal in Ruhe ansehen möchtest, mache ich gern einen zweiten Termin.`, `Wenn ihr ${art(o).startsWith('die') ? 'sie' : 'es'} noch einmal in Ruhe ansehen möchtet, mache ich gern einen zweiten Termin.`);
  return brief(c, [
    `${f.v('schön, dass Sie', 'schön, dass du', 'schön, dass ihr')} ${wannWar} zur Besichtigung ${f.v('gekommen sind', 'gekommen bist', 'gekommen seid')}!${notiz ? f.v(' Ihre Fragen habe ich mir notiert und kümmere mich darum.', ' Deine Fragen habe ich mir notiert und kümmere mich darum.', ' Eure Fragen habe ich mir notiert und kümmere mich darum.') : ''}`,
    `${f.v('Wie ist Ihr Eindruck', 'Wie ist dein Eindruck', 'Wie ist euer Eindruck')} von ${art(o).replace(/^das /, 'dem ').replace(/^die /, 'der ')}? ${f.v('Schreiben Sie mir gern ganz ehrlich, was Ihnen gefallen hat und was nicht.', 'Schreib mir gern ganz ehrlich, was dir gefallen hat und was nicht.', 'Schreibt mir gern ganz ehrlich, was euch gefallen hat und was nicht.')} Das hilft mir sehr, auch für die Eigentümer.`,
    naechster
  ], { kanal: 'WhatsApp' });
}

// A6 · Erinnerung am Vortag: freundlich, ohne Antwortcodes
export function erinnerungText({ c, o, e, h, wiederholung = false }) {
  const f = form(c);
  return brief(c, [
    `ich freue mich auf ${wann(e.tag, h)}! Wir sehen uns um ${uhr(e.start)} in ${e.ort || o?.ort}${o ? `, ${am(o)}` : ''}.${wiederholung ? f.v(' Schön, dass Sie noch einmal kommen.', ' Schön, dass du noch einmal kommst.', ' Schön, dass ihr noch einmal kommt.') : ''}`,
    `Ich bin ein paar Minuten früher da und schließe schon auf. ${f.v('Bringen Sie gern alle Fragen mit, auch die zu Finanzierung und Nebenkosten.', 'Bring gern alle Fragen mit, auch die zu Finanzierung und Nebenkosten.', 'Bringt gern alle Fragen mit, auch die zu Finanzierung und Nebenkosten.')}`,
    f.v('Falls Ihnen etwas dazwischenkommt, geben Sie mir einfach kurz Bescheid.', 'Falls dir etwas dazwischenkommt, sag mir einfach kurz Bescheid.', 'Falls euch etwas dazwischenkommt, sagt mir einfach kurz Bescheid.')
  ], { kanal: 'WhatsApp', zusatz: 'Bis dann und herzliche Grüße' });
}

// A8 · Geburtstag: je nachdem, woher Nele den Kunden kennt
export function geburtstagText({ c, o, rolle }) {
  const f = form(c);
  const mitWem = f.partner ? f.v(`mit ${f.partnerRolle === 'Mann' ? 'Ihrem Mann' : f.partnerRolle === 'Frau' ? 'Ihrer Frau' : f.partner}`, `mit ${f.partner}`) : f.kinder ? f.v('mit Ihrer Familie', 'mit deiner Familie', 'mit der ganzen Familie') : f.v('mit Ihren Liebsten', 'mit deinen Liebsten', 'zusammen');
  const hobby = /segel/i.test(f.interessen) ? ' und vielleicht ja eine Runde auf dem Wasser' : /garten/i.test(f.interessen) ? ' und vielleicht ein paar ruhige Stunden im Garten' : /hund/i.test(f.interessen) ? ` und einen schönen Spaziergang ${umgebung(c?.ort)}` : '';
  const bezug = rolle === 'Eigentümer' && o && !['Verkauft'].includes(o.status)
    ? f.v(`Um ${dasObjekt(o, { kurz: true }).replace(/^das /, 'das ')} in ${o.ort} kümmere ich mich, heute soll es nur um Sie gehen.`, `Um ${art(o)} in ${o.ort} kümmere ich mich, heute soll es nur um dich gehen.`, `Um ${art(o)} in ${o.ort} kümmere ich mich, heute soll es nur um euch gehen.`)
    : rolle === 'Käufer' && o ? f.v(`Ich hoffe, Sie feiern schön in ${dasObjekt(o, { kurz: true }).replace(/^das /, 'Ihrem ').replace(/^die /, 'Ihrer ')} in ${o.ort}.`, `Ich hoffe, du feierst schön zu Hause in ${o.ort}.`, `Ich hoffe, ihr feiert schön zu Hause in ${o.ort}.`)
    : ['Interessent', 'Suchkunde'].includes(c?.typ) ? f.v('Und ich drücke weiter die Daumen, dass wir bald das passende Zuhause für Sie finden.', 'Und ich drücke weiter die Daumen, dass wir bald das passende Zuhause für dich finden.', 'Und ich drücke weiter die Daumen, dass wir bald das passende Zuhause für euch finden.') : '';
  return brief(c, [
    `${f.v('herzlichen Glückwunsch zum Geburtstag!', 'alles Liebe zum Geburtstag!')} Ich ${f.v('wünsche Ihnen', 'wünsche dir', 'wünsche euch')} einen richtig schönen Tag ${mitWem}${hobby}.`,
    bezug,
    f.v('Bleiben Sie gesund, und auf ein gutes neues Lebensjahr!', 'Lass dich feiern!', 'Lasst euch feiern!')
  ], { kanal: 'WhatsApp', herzlich: true });
}

// A8 · Kauf-Jubiläum
export function jubilaeumText({ c, o, jahre }) {
  const f = form(c);
  const zeit = jahre === 1 ? 'ein Jahr' : `${zahlwort(jahre)} Jahre`;
  const blick = /hafen|ostsee|strand|förde|wasser|kanal/i.test(o.titel + ' ' + (o.beschreibung || '')) ? f.v(' und genießen den Blick aufs Wasser', ' und genießt den Blick aufs Wasser', ' und genießt den Blick aufs Wasser') : '';
  return brief(c, [
    `kaum zu glauben: Heute vor ${zeit === 'ein Jahr' ? 'einem Jahr' : zeit.replace('Jahre', 'Jahren')} ${f.v('haben Sie', 'hast du', 'habt ihr')} die Schlüssel für ${dasObjekt(o)} in ${o.ort} bekommen. Ich denke gern an den Tag zurück.`,
    `Ich hoffe, ${f.v('Sie haben sich gut eingelebt', 'du hast dich gut eingelebt', 'ihr habt euch gut eingelebt')}${blick}. Wenn ${f.v('Sie', 'du', 'ihr')} mal etwas ${f.v('brauchen', 'brauchst', 'braucht')}, eine Handwerkerempfehlung oder eine Einschätzung zum Wert, ${f.v('melden Sie sich', 'melde dich', 'meldet euch')} jederzeit.`,
    `Und falls jemand in ${f.v('Ihrem', 'deinem', 'eurem')} Umfeld ans Verkaufen denkt, freue ich mich, wenn ${f.v('Sie', 'du', 'ihr')} an mich ${f.v('denken', 'denkst', 'denkt')}.`
  ], { kanal: 'WhatsApp' });
}

// A3 · Wochenbericht: als Brief, mit Einschätzung und Bitte
export function berichtText({ c, o, h, besuche = 0, termineAnz = 0, stimmen = [], naechste = [], offen = [] }) {
  const f = form(c);
  const quote = o.views ? o.anfragen / o.views : 0;
  const einschaetzung = o.views >= 500 && quote < 0.008
    ? `Mein ehrlicher Eindruck: ${gross(art(o))} wird online oft angesehen, aber noch zu selten angefragt. Das Interesse an der Lage ist also da, irgendetwas lässt die Leute aber zögern. Darüber würde ich gern diese Woche mit ${f.v('Ihnen', 'dir', 'euch')} sprechen.`
    : o.besichtigungen >= 5 ? `Mein Eindruck: Die Nachfrage ist gut, und wer vor Ort war, hat sich ernsthaft interessiert. Ich bleibe dran.` : `Wir sind noch am Anfang. In den nächsten Tagen kümmere ich mich vor allem darum, mehr Interessenten zur Besichtigung zu bringen.`;
  return brief(c, [
    `hier mein Überblick über die Woche bei ${dasObjekt(o).replace(/^das /, 'Ihrem ').replace(/^die /, 'Ihrer ')} in ${o.ort}.`.replace('Ihrem', f.v('Ihrem', 'deinem', 'eurem')).replace('Ihrer', f.v('Ihrer', 'deiner', 'eurer')),
    besuche ? `Diese Woche ${termineAnz === 1 ? 'hatten wir eine Besichtigung' : `hatten wir ${zahlwort(termineAnz)} Besichtigungen`} mit ${besuche === 1 ? 'einem Besucher' : `${zahlwort(besuche)} Besuchern`}.${stimmen.length ? ` Einige Stimmen, ohne Namen: ${stimmen.join(' ')}` : ''}` : 'Diese Woche gab es keine Besichtigung.',
    `Seit dem Start haben sich ${o.anfragen} Interessenten gemeldet, ${o.besichtigungen} waren schon vor Ort, und die Anzeige hatte rund ${(Math.round(o.views / 100) * 100).toLocaleString('de-DE')} Aufrufe.`,
    einschaetzung,
    naechste.length ? `Als Nächstes: ${naechste.map((e) => `${wann(e.tag, h)} um ${uhr(e.start)} ${/Sammel/.test(e.titel) ? 'eine Sammelbesichtigung' : 'eine Besichtigung'}`).join(', ')}.` : '',
    offen.length ? `Eine Bitte habe ich noch. Auf meiner Liste ${offen.length === 1 ? 'fehlt' : 'fehlen'} noch ${(offen = offen.map(mitArtikel)).length === 1 ? 'eine Unterlage: ' + offen[0] : 'diese Unterlagen: ' + offen.slice(0, -1).join(', ') + ' und ' + offen.at(-1)}. Ein Foto oder Scan reicht völlig.` : '',
    f.v('Wenn Sie Fragen haben, rufen Sie mich jederzeit an.', 'Wenn du Fragen hast, ruf mich jederzeit an.', 'Wenn ihr Fragen habt, ruft mich jederzeit an.')
  ]);
}

// A4 · Preisgespräch vorschlagen
export function preisText({ c, o, neuPreis }) {
  const f = form(c);
  return brief(c, [
    `ich möchte ${f.v('Ihnen', 'dir', 'euch')} eine ehrliche Einschätzung geben, bevor wir weitere Wochen verlieren.`,
    `${dasObjekt(o, { kurz: true }).replace(/^d/, 'D')} wird online sehr oft angesehen, seit dem Start rund ${(Math.round(o.views / 100) * 100).toLocaleString('de-DE')} Mal, aber nur wenige melden sich daraufhin. Das Interesse an ${o.ort} und der Lage ist also da, aber etwas lässt die Leute zögern. Meistens ist es der erste Eindruck oder der Preis.`,
    `Mein Vorschlag: Diese Woche tauschen wir das Titelbild und schärfen den Text. Wenn sich in zwei Wochen nichts tut, sollten wir über einen Angebotspreis um ${eur(neuPreis)} sprechen. Die vergleichbaren Angebote im Umfeld habe ich schon herausgesucht.`,
    f.v('Hätten Sie in den nächsten Tagen Zeit für ein kurzes Telefonat?', 'Hast du in den nächsten Tagen Zeit für ein kurzes Telefonat?', 'Habt ihr in den nächsten Tagen Zeit für ein kurzes Telefonat?')
  ]);
}

// A5 · Vorab an Suchkunden
export function offmarketText({ c, o, profil }) {
  const f = form(c);
  const passt = profil ? `${f.v('Sie suchen', 'Du suchst', 'Ihr sucht')} ja in ${profil.orte.join(' oder ')}${profil.zimmerMin ? ` mit mindestens ${zahlwort(profil.zimmerMin)} Zimmern` : ''}, und mit ${eur(o.preis)} liegt es in ${f.v('Ihrem', 'deinem', 'eurem')} Rahmen.` : '';
  return brief(c, [
    `ich habe etwas, das ${f.v('Sie', 'du', 'ihr')} sehen ${f.v('sollten', 'solltest', 'solltet')}, bevor es auf die Portale geht: ${dasObjekt(o).replace(/^das /, 'ein ').replace(/^die /, 'eine ')} in ${o.ort}, ${o.wf} m² und ${zahlwort(o.zimmer)} Zimmer.`,
    o.beschreibung || '',
    passt,
    `Bevor es öffentlich wird, zeige ich es zuerst meinen Suchkunden. Wenn ${f.v('Sie mögen', 'du magst', 'ihr mögt')}, ${f.v('kommen Sie', 'komm', 'kommt')} gern schon in den nächsten Tagen vorbei.`
  ]);
}

// Antwortentwurf im Postfach, aus der letzten Nachricht und dem echten Kalender
export function antwortText({ c, o, letzte = '', slots = [], h, kanal = 'WhatsApp', suchprofil }) {
  const f = form(c);
  const t = letzte.toLowerCase();
  const zeiten = slots.slice(0, 2).map((x) => `${wann(x.tag, h)} ab ${uhr(x.von)}`);
  if (/noch zu haben|verfügbar|noch frei/.test(t)) {
    const heuteFrei = slots.find((x) => x.tag === h);
    return brief(c, [
      `ja, ${art(o)}${o ? ' in ' + o.ort : ''} ist noch zu haben.`,
      heuteFrei ? `Heute ab ${uhr(heuteFrei.von)} könnte ich ${art(o).startsWith('die') ? 'sie' : 'es'} ${f.v('Ihnen', 'dir', 'euch')} noch einmal zeigen. Passt das?` : zeiten.length ? `Heute ist es bei mir leider voll, aber ${zeiten.join(' oder ')} ginge. Passt ${f.v('Ihnen', 'dir', 'euch')} davon etwas?` : `Wann würde es ${f.v('Ihnen', 'dir', 'euch')} passen?`
    ], { kanal });
  }
  const eigentuemer = /eigentümer/i.test(c?.typ || '');
  if (/preis/.test(t) || (eigentuemer && /besichtigung/.test(t))) {
    return brief(c, [
      `gern, das machen wir. Ich sammle bis dahin alle Rückmeldungen aus den Besichtigungen, dann ${f.v('haben Sie', 'hast du', 'habt ihr')} ein klares Bild, bevor wir über den Preis sprechen.`,
      zeiten.length ? `Ich rufe ${f.v('Sie', 'dich', 'euch')} ${zeiten[0].replace(' ab ', ' gegen ')} an, wenn das passt.${f.partner ? ` Gern auch zusammen mit ${f.partner}.` : ''}` : f.v('Wann erreiche ich Sie am besten?', 'Wann erreiche ich dich am besten?', 'Wann erreiche ich euch am besten?')
    ], { kanal });
  }
  if (!eigentuemer && /besichtigung|ansehen|anschauen/.test(t)) {
    return anfrageText({ c, o, frage: letzte, slots, h, kanal });
  }
  if (!eigentuemer && /wohnung|zimmer|haus|suche/.test(t)) {
    return brief(c, [
      `danke für ${f.v('Ihre', 'deine', 'eure')} Nachricht!${o ? ` Gerade habe ich ${dasObjekt(o).replace(/^das /, 'ein ').replace(/^die /, 'eine ')} in ${o.ort} im Angebot, das passen könnte.` : ''}`,
      `Damit ich ${f.v('Ihnen', 'dir', 'euch')} nichts Unpassendes schicke: Wie viele Zimmer ${f.v('brauchen Sie', 'brauchst du', 'braucht ihr')} mindestens, und ist ein Balkon oder Garten wichtig? Dann nehme ich ${f.v('Sie', 'dich', 'euch')} in meine Suchkartei auf und ${f.v('Sie hören', 'du hörst', 'ihr hört')} von mir, oft schon bevor etwas auf den Portalen steht.`
    ], { kanal });
  }
  return brief(c, [`danke für ${f.v('Ihre', 'deine', 'eure')} Nachricht! Ich schaue mir das in Ruhe an und melde mich heute noch.`], { kanal });
}

// ---- Seiten ----

export function rundgangText({ c, o, link }) {
  const f = form(c);
  return brief(c, [
    `wie versprochen hier der Rundgang durch ${dasObjekt(o)}. ${f.v('Sie können', 'Du kannst', 'Ihr könnt')} damit in Ruhe durch alle Räume gehen, so oft ${f.v('Sie möchten', 'du möchtest', 'ihr möchtet')}:`,
    link,
    `Der Link ist nur für ${f.v('Sie', 'dich', 'euch')}. Wenn danach noch Fragen offen sind oder ${f.v('Sie', 'du', 'ihr')} ${art(o).startsWith('die') ? 'sie' : 'es'} live sehen ${f.v('möchten', 'möchtest', 'möchtet')}, ${f.v('melden Sie sich', 'meld dich', 'meldet euch')} gern.`
  ], { kanal: 'WhatsApp' });
}

const UNTERLAGE = {
  'Energieausweis': 'der Energieausweis', 'Grundbuchauszug': 'ein aktueller Grundbuchauszug', 'Flurkarte': 'die Flurkarte', 'Grundrisse': 'die Grundrisse',
  'Wohnflächenberechnung': 'die Wohnflächenberechnung', 'Teilungserklärung': 'die Teilungserklärung', 'Mietvertrag': 'der Mietvertrag',
  'Protokolle Eigentümerversammlung (3 Jahre)': 'die Protokolle der Eigentümerversammlungen der letzten drei Jahre', 'Wirtschaftsplan und Hausgeld': 'der Wirtschaftsplan mit der Hausgeldabrechnung',
  'Baugenehmigung und Bauzeichnungen': 'die Baugenehmigung mit den Bauzeichnungen', 'Baulastenauskunft': 'die Baulastenauskunft', 'Bebauungsplan-Auszug': 'ein Auszug aus dem Bebauungsplan', 'Erschließungsbescheinigung': 'die Erschließungsbescheinigung'
};
export const mitArtikel = (name) => UNTERLAGE[name] || name;

export function unterlageText({ c, o, was }) {
  const f = form(c);
  was = mitArtikel(was);
  const sein = dasObjekt(o).replace(/^das /, f.v('Ihr ', 'dein ', 'euer ')).replace(/^die /, f.v('Ihre ', 'deine ', 'eure '));
  return brief(c, [
    `eine kleine Bitte für ${sein}: Auf meiner Liste fehlt noch eine Unterlage, und zwar ${was}.`,
    `Ein Foto mit dem Handy oder ein Scan reicht völlig, gern per WhatsApp. ${f.v('Falls Sie es gerade nicht finden, sagen Sie Bescheid', 'Falls du es gerade nicht findest, sag Bescheid', 'Falls ihr es gerade nicht findet, sagt Bescheid')}, dann besorge ich es beim Amt oder bei der Hausverwaltung.`,
    'Vielen Dank!'
  ]);
}

export function rechnungText({ c, o, nr, betrag, ueberfaellig, faellig }) {
  const f = form(c);
  return brief(c, ueberfaellig ? [
    `ich hoffe, ${f.v('Sie haben sich', 'du hast dich', 'ihr habt euch')} gut eingelebt! Beim Durchsehen meiner Unterlagen ist mir aufgefallen, dass die Rechnung ${nr} über ${betrag} für ${dasObjekt(o)} noch offen ist. Sie war am ${datumLang(faellig)} fällig.`,
    `Sicher ist sie im Trubel nur untergegangen. Ich hänge sie ${f.v('Ihnen', 'dir', 'euch')} noch einmal an. Falls die Zahlung schon unterwegs ist, ${f.v('betrachten Sie', 'betrachte', 'betrachtet')} diese Mail bitte als erledigt.`
  ] : [
    `herzlichen Glückwunsch noch einmal zum ${o?.status === 'Verkauft' ? 'erfolgreichen Abschluss' : 'Notartermin'}! Es war schön, ${f.v('Sie', 'dich', 'euch')} dabei zu begleiten.`,
    `Wie besprochen ${f.v('erhalten Sie', 'bekommst du', 'bekommt ihr')} anbei meine Rechnung ${nr} über ${betrag}, fällig am ${datumLang(faellig)}.`,
    `Wenn ${f.v('Sie', 'du', 'ihr')} rund um ${art(o)} noch etwas ${f.v('brauchen', 'brauchst', 'braucht')}, bin ich weiter für ${f.v('Sie', 'dich', 'euch')} da.`
  ]);
}

export function uebergabeText({ c, o, datum, kaeufer }) {
  const f = form(c);
  return brief(c, [
    kaeufer ? `jetzt ist es offiziell: ${dasObjekt(o, { kurz: true }).replace(/^d/, 'D')} gehört ${f.v('Ihnen', 'dir', 'euch')}. Herzlichen Glückwunsch, und ein schönes Ankommen!` : `danke für die gute Zusammenarbeit bis zur Übergabe. Ich weiß, dass das kein ganz leichter Schritt ist.`,
    `Anbei das Übergabeprotokoll vom ${datumLang(datum)} mit allen Zählerständen, Schlüsseln und Fotos.`,
    kaeufer
      ? f.v('Denken Sie bitte daran, die Zählerstände bei Strom, Wasser und Gas anzumelden.', 'Denk bitte daran, die Zählerstände bei Strom, Wasser und Gas anzumelden.', 'Denkt bitte daran, die Zählerstände bei Strom, Wasser und Gas anzumelden.')
      : f.v('Bitte melden Sie die Zählerstände bei Ihren Versorgern ab.', 'Bitte melde die Zählerstände bei deinen Versorgern ab.', 'Bitte meldet die Zählerstände bei euren Versorgern ab.'),
    f.v('Wenn noch etwas ist, rufen Sie mich jederzeit an.', 'Wenn noch etwas ist, ruf mich jederzeit an.', 'Wenn noch etwas ist, ruft mich jederzeit an.')
  ]);
}

export function cockpitText({ c, o, link }) {
  const f = form(c);
  return brief(c, [
    `damit ${f.v('Sie', 'du', 'ihr')} nicht auf meinen Wochenbericht warten ${f.v('müssen', 'musst', 'müsst')}: Ab sofort ${f.v('sehen Sie', 'siehst du', 'seht ihr')} den Stand rund um ${dasObjekt(o).replace(/^das /, f.v('Ihr ', 'dein ', 'euer ')).replace(/^die /, f.v('Ihre ', 'deine ', 'eure '))} jederzeit online, mit Anfragen, Besichtigungen und den Rückmeldungen der Interessenten.`,
    `${f.v('Ihr', 'Dein', 'Euer')} persönlicher Zugang: ${link}\nBeim Öffnen kommt ein Code per SMS, mehr braucht es nicht.`,
    f.v('Ich bin gespannt, wie es Ihnen gefällt.', 'Ich bin gespannt, wie es dir gefällt.', 'Ich bin gespannt, wie es euch gefällt.')
  ]);
}

export function vertretungText({ c, e, h, bis }) {
  const f = form(c);
  return brief(c, [
    `leider muss ich unseren Termin ${wann(e.tag, h)} um ${uhr(e.start)} verschieben, ich bin bis zum ${datumLang(bis)} nicht erreichbar. Das tut mir leid.`,
    `${f.v('Hätten Sie', 'Hättest du', 'Hättet ihr')} in der Woche danach Zeit? Ich richte mich gern nach ${f.v('Ihnen', 'dir', 'euch')}.`
  ], { kanal: 'WhatsApp' });
}

export function empfehlungText({ c, o, rolle, link }) {
  const f = form(c);
  return brief(c, [
    `ich denke immer noch gern an ${rolle === 'Käufer' ? f.v('Ihren Einzug', 'deinen Einzug', 'euren Einzug') : f.v('unseren gemeinsamen Verkauf', 'unseren gemeinsamen Verkauf', 'unseren gemeinsamen Verkauf')}${o ? ` in ${o.ort}` : ''} zurück. ${rolle === 'Käufer' ? f.v('Ich hoffe, Sie fühlen sich richtig wohl!', 'Ich hoffe, du fühlst dich richtig wohl!', 'Ich hoffe, ihr fühlt euch richtig wohl!') : ''}`,
    `Darf ich ${f.v('Sie', 'dich', 'euch')} um einen kleinen Gefallen bitten? Als Maklerin allein lebe ich von Empfehlungen. Wenn ${f.v('Sie', 'du', 'ihr')} zufrieden ${f.v('waren', 'warst', 'wart')}, würden mir ein paar Sätze bei Google sehr helfen:`,
    link,
    `Und wenn jemand in ${f.v('Ihrem', 'deinem', 'eurem')} Umfeld ans Verkaufen denkt, freue ich mich über jeden Tipp. Danke!`
  ], { kanal: 'WhatsApp' });
}

export function radarText({ c, grund = '' }) {
  const f = form(c);
  return brief(c, [
    `wir hatten vor einiger Zeit über ${f.v('Ihre', 'deine', 'eure')} Immobilie gesprochen${grund ? ` (${grund})` : ''}, und ich musste neulich wieder daran denken.`,
    `In ${c?.ort || 'der Region'} hat sich der Markt seitdem spürbar bewegt. Wenn ${f.v('Sie mögen', 'du magst', 'ihr mögt')}, sage ich ${f.v('Ihnen', 'dir', 'euch')} unverbindlich, wo ${f.v('Ihr', 'dein', 'euer')} Haus heute ungefähr steht. Ganz ohne Verpflichtung, das ist mir wichtig.`,
    f.v('Passt Ihnen in den nächsten Tagen ein kurzes Telefonat?', 'Passt dir in den nächsten Tagen ein kurzes Telefonat?', 'Passt euch in den nächsten Tagen ein kurzes Telefonat?')
  ]);
}

export function signaturText({ c, o, dokument }) {
  const f = form(c);
  return brief(c, [
    `wie besprochen schicke ich ${f.v('Ihnen', 'dir', 'euch')} den ${dokument} für ${dasObjekt(o)} zur Unterschrift. Das geht ganz einfach am Handy oder Computer, ohne Ausdrucken:`,
    `https://sign.[nordic-domain]/s/•••• (persönlich, 14 Tage gültig)`,
    `${f.v('Sie bestätigen', 'Du bestätigst', 'Ihr bestätigt')} kurz ${f.v('Ihre', 'deine', 'eure')} Mailadresse mit einem Code, ${f.v('lesen', 'liest', 'lest')} alles in Ruhe und ${f.v('unterschreiben', 'unterschreibst', 'unterschreibt')} mit dem Finger oder der Maus. Danach ${f.v('bekommen Sie', 'bekommst du', 'bekommt ihr')} sofort eine Kopie.`,
    `Ich frage nie nach Passwörtern. Wenn beim Lesen Fragen aufkommen, ${f.v('rufen Sie mich', 'ruf mich', 'ruft mich')} gern vorher an.`
  ]);
}

export function besichtigungsBericht({ c, o, e, h, stimmen = [], besucher = 0 }) {
  const f = form(c);
  return brief(c, [
    `kurz zur Besichtigung ${wann(e.tag, h) === 'heute' ? 'heute' : wann(e.tag, h)} bei ${dasObjekt(o).replace(/^das /, f.v('Ihrem ', 'deinem ', 'eurem ')).replace(/^die /, f.v('Ihrer ', 'deiner ', 'eurer '))}: ${besucher === 1 ? 'Eine Partei war da' : `${zahlwort(besucher).replace(/^ein$/, 'eine')} Parteien waren da`}.`,
    stimmen.length ? `Was ich mitgenommen habe, ohne Namen:\n${stimmen.map((x) => '• ' + x).join('\n')}` : '',
    `Ich bleibe an allen dran und melde mich, sobald sich etwas Konkretes ergibt.`
  ]);
}

export function suchkundenText({ c, o, profil }) {
  return offmarketText({ c, o, profil }).replace('bevor es auf die Portale geht', 'und das sehr gut zu Ihrer Suche passt').replace(/\n\nBevor es öffentlich wird, zeige ich es zuerst meinen Suchkunden\. /, '\n\n');
}

export function finanzierungText({ c, o, kaufpreis, nebenkosten, ek, darlehen, jahre, tilgung }) {
  return brief(c, [
    `ich habe einen Interessenten für ${dasObjekt(o)} in ${o.ort}, der eine Finanzierung braucht. Könnten Sie ein Angebot vorbereiten?`,
    `Die Eckdaten: Kaufpreis ${eur(kaufpreis)}, Nebenkosten rund ${eur(nebenkosten)}, Eigenkapital ${eur(ek)}. Damit läge das Darlehen bei etwa ${eur(darlehen)}. Gewünscht sind ${jahre} Jahre Zinsbindung und ${String(tilgung).replace('.', ',')} % Tilgung.`,
    'Den Kontakt stelle ich her, sobald der Interessent eingewilligt hat. Danke Ihnen!'
  ]);
}

// ---- PropStack-Textbausteine (Du/Sie-Fassung) ----
// Kontakt in einer bestimmten Fassung ansprechen, ohne den Kontakt selbst zu ändern
export function mitFassung(c, fassung) {
  if (!c || !fassung) return c;
  if (fassung === 'du') return { ...c, ansprache: 'du' };
  return { ...c, ansprache: c.ansprache === 'du' ? (c.naehe === 'neu' ? 'sie' : 'sie-vorname') : c.ansprache || 'sie' };
}
// Platzhalter eines Textbausteins füllen: {anrede} {gruss} {vorname} {nachname} {objekt} {ort} und eigene Werte
export function fuelleBaustein(text = '', { c, o, kanal = 'Mail', werte = {} } = {}) {
  const p = person(c);
  const w = { anrede: anrede(c, { kanal }), gruss: gruss(c, { kanal }), vorname: p.vorname || p.nachname, nachname: p.nachname, objekt: o ? dasObjekt(o) : 'die Immobilie', ort: o?.ort || '', ...werte };
  return text.replace(/\{(\w+)\}/g, (m, k) => (w[k] != null ? String(w[k]) : m));
}
