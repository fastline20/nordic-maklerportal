// P6 · Vorausgefüllte Unterlagen: Maklerauftrag (Alleinauftrag), Vollmacht zur Einholung von Unterlagen,
// Übergabeprotokoll. Daten kommen aus Objekt, Eigentümer-Partei(en) und Neles Firmendaten; was fehlt,
// wird markiert und vor dem Erzeugen abgefragt. Rein rechnend; die Seite rendert nur.
//
// ACHTUNG: Alle Vertragstexte in dieser Datei sind MUSTERTEXTE, vor Einsatz rechtlich prüfen.
// Sie sind nicht anwaltlich geprüft. Provisionssätze werden nie erfunden: steht am Objekt keine
// Provision, bleibt der Platzhalter [Provision] stehen und die Angabe gilt als fehlend.
import { form, brief, dasObjekt } from './texte.js';

export const MUSTER_HINWEIS = 'Mustertext, vor Einsatz rechtlich prüfen.';

// Neles Firmendaten. Echte Anschrift und Festnetznummer kommen später aus den Einstellungen
// (s.settings.firma); bis dahin stehen Platzhalter, die gelb markiert, aber nicht blockierend sind.
export const FIRMA = {
  name: 'Nordic Immobilien GmbH',
  maklerin: 'Nele König',
  zusatz: 'Immobilienmaklerin, IHK-zertifizierte Wertermittlerin',
  anschrift: '[Büroanschrift]',
  telefon: '[Festnetznummer]',
  mail: 'nele@nordic-immobilien.example',
  ort: 'Kiel'
};
export const firma = (s) => ({ ...FIRMA, ...(s?.settings?.firma || {}) });

export const STELLEN = [
  ['grundbuchamt', 'Grundbuchamt', 'Einsicht in das Grundbuch und Abschriften (§ 12 GBO), auch der Grundakten'],
  ['bauamt', 'Bauamt / untere Bauaufsicht', 'Einsicht in die Bauakte, Kopien von Genehmigungen und Plänen, Baulastenauskunft'],
  ['hausverwaltung', 'Hausverwaltung', 'Teilungserklärung, Protokolle, Wirtschaftsplan, Hausgeldabrechnungen, Beschlusssammlung'],
  ['schornsteinfeger', 'Bezirksschornsteinfeger', 'Feuerstättenbescheid und Messprotokolle'],
  ['energieberater', 'Energieberater', 'Erstellung oder Kopie des Energieausweises, Verbrauchsdaten']
];

export const VORLAGEN = {
  maklerauftrag: { key: 'maklerauftrag', titel: 'Maklerauftrag (Alleinauftrag)', kurz: 'Maklerauftrag', signatur: 'Maklervertrag', datei: 'Maklerauftrag' },
  vollmacht: { key: 'vollmacht', titel: 'Vollmacht zur Einholung von Unterlagen', kurz: 'Vollmacht', signatur: 'Vollmacht', datei: 'Vollmacht' },
  uebergabe: { key: 'uebergabe', titel: 'Übergabeprotokoll', kurz: 'Übergabeprotokoll', signatur: 'Übergabeprotokoll', datei: 'Uebergabeprotokoll' }
};

const EIGEN_ROLLEN = ['Eigentümer', 'Miteigentümer', 'Erbe'];
const VERTRETER_ROLLEN = ['Bevollmächtigte', 'Bevollmächtigter', 'Betreuer', 'Betreuerin'];
const eur = (v) => Math.round(v).toLocaleString('de-DE') + ' €';
const dDatum = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : iso || '');

// Leer oder noch ein Platzhalter in eckigen Klammern: gilt als fehlend
export const istLeer = (v) => v == null || String(v).trim() === '' || /\[[^\]]*\]/.test(String(v));

// Wer gibt den Auftrag? Einzelperson, Miteigentümer, Ehepaar, Erbengemeinschaft oder Vertretung.
export function auftraggeber(s, o) {
  const kontakt = (id) => (s.contacts || []).find((c) => c.id === id);
  const personen = [];
  const parteien = [];
  let vertretung = null;
  for (const b of o?.beteiligte || []) {
    if (!EIGEN_ROLLEN.includes(b.rolle)) continue;
    if (b.ref.startsWith('p')) {
      const p = (s.parties || []).find((x) => x.id === b.ref);
      if (!p) continue;
      parteien.push({ id: p.id, name: p.name, typ: p.typ, regel: p.regel });
      for (const m of p.members) {
        const c = kontakt(m.contactId);
        if (c && !personen.some((x) => x.contactId === c.id)) personen.push({ contactId: c.id, c, name: c.name, anteil: m.anteil || '', sprecher: !!m.sprecher, unterschrift: m.unterschrift !== false, partei: p.name, parteiTyp: p.typ });
      }
    } else {
      const c = kontakt(b.ref);
      if (c && !personen.some((x) => x.contactId === c.id)) personen.push({ contactId: c.id, c, name: c.name, anteil: b.rechte || '', sprecher: false, unterschrift: true, partei: '', parteiTyp: '' });
    }
  }
  if (!personen.length) {
    // Kein Eigentümer erfasst, aber eine Vertretung (Vorsorgevollmacht, Betreuung)
    const b = (o?.beteiligte || []).find((x) => VERTRETER_ROLLEN.includes(x.rolle) && !x.ref.startsWith('p'));
    const c = b && kontakt(b.ref);
    if (c) {
      const fuer = (b.rechte || '').match(/für\s+(.+)$/i)?.[1]?.trim() || '';
      vertretung = { art: b.rechte || b.rolle, fuer };
      personen.push({ contactId: c.id, c, name: c.name, anteil: '', sprecher: true, unterschrift: true, partei: '', parteiTyp: '', vertreter: true });
    }
  }
  let art = 'keiner';
  if (vertretung) art = 'Vertretung';
  else if (parteien.some((p) => p.typ === 'Erbengemeinschaft')) art = 'Erbengemeinschaft';
  else if (parteien.some((p) => p.typ === 'Ehepaar')) art = 'Ehepaar';
  else if (personen.length > 1) art = 'Miteigentümer';
  else if (personen.length === 1) art = 'Einzelperson';
  const hinweise = [];
  if (art === 'Erbengemeinschaft') hinweise.push(`Erbengemeinschaft: Alle ${personen.length} Miterben müssen unterschreiben; verkauft wird nur gemeinsam. Erbschein und Grundbuchberichtigung im Blick behalten.`);
  if (art === 'Ehepaar') hinweise.push('Ehepaar: Beide Eheleute unterschreiben, auch wenn nur einer im Grundbuch steht (Zustimmung nach § 1365 BGB vorsorglich mitnehmen).');
  if (art === 'Miteigentümer') hinweise.push(`${personen.length} Miteigentümer: Alle unterschreiben.`);
  if (art === 'Vertretung') hinweise.push(`Vertretung: ${personen[0].name} unterschreibt für ${vertretung.fuer || 'die Eigentümerin oder den Eigentümer'} (${vertretung.art}). Vollmacht im Original zeigen lassen und Kopie zur Akte nehmen.`);
  if (art === 'keiner') hinweise.push('Am Objekt ist noch kein Eigentümer erfasst. Bitte erst unter „Beteiligte“ eintragen.');
  for (const p of parteien) if (p.regel) hinweise.push(`${p.name}: ${p.regel}`);
  return { art, personen, parteien, vertretung, mehrere: personen.length > 1, hinweise };
}

// Wer steht beim Übergabeprotokoll auf welcher Seite?
function uebergabeSeiten(s, o) {
  const kontakt = (id) => (s.contacts || []).find((c) => c.id === id);
  const ids = (rollen) => (o?.beteiligte || []).filter((b) => rollen.includes(b.rolle)).flatMap((b) => (b.ref.startsWith('p') ? ((s.parties || []).find((p) => p.id === b.ref)?.members || []).map((m) => m.contactId) : [b.ref]));
  const verk = [...new Set(ids(EIGEN_ROLLEN))].map(kontakt).filter(Boolean);
  const kaeu = [...new Set(ids(['Käufer']))].map(kontakt).filter(Boolean);
  return { verk, kaeu };
}

// Felder je Vorlage: [key, label, gruppe, pflicht, auto(s, o, kontext)]
function felderFuer(vorlage, s, o, ag, h) {
  const F = firma(s);
  const u = s.uebergaben?.[o?.id];
  const kv = o?.kaufvertrag || {};
  const objekt = [
    ['objekt.titel', 'Objekt', 'Objekt', true, o?.titel],
    ['objekt.art', 'Objektart', 'Objekt', false, o?.art],
    ['objekt.adresse', 'Anschrift des Objekts', 'Objekt', true, o?.adresse]
  ];
  const firmaF = [
    ['firma.anschrift', 'Büroanschrift Nordic Immobilien', 'Makler', 'hinweis', F.anschrift],
    ['firma.telefon', 'Festnetznummer', 'Makler', 'hinweis', F.telefon]
  ];
  const personF = (pflichtGeb) => ag.personen.flatMap((p) => [
    [`person.${p.contactId}.name`, 'Vor- und Nachname', p.name, true, p.c.name],
    [`person.${p.contactId}.anschrift`, 'Anschrift', p.name, true, p.c.anschrift || ''],
    [`person.${p.contactId}.geburtsdatum`, 'Geburtsdatum', p.name, pflichtGeb, p.c.geburtsdatum || (/^\d{4}-\d{2}-\d{2}$/.test(p.c.geburtstag || '') ? dDatum(p.c.geburtstag) : '')]
  ]);
  const ort = [
    ['ort', 'Ort der Unterschrift', 'Abschluss', true, o?.ort || F.ort],
    ['datum', 'Datum', 'Abschluss', true, dDatum(h)]
  ];
  if (vorlage === 'maklerauftrag') return [
    ...objekt,
    ['objekt.wf', 'Wohnfläche', 'Objekt', false, o?.wf ? `ca. ${o.wf} m²` : ''],
    ['objekt.grund', 'Grundstück', 'Objekt', false, o?.grund ? `ca. ${o.grund} m²` : ''],
    ['preis', 'Angebotspreis', 'Konditionen', true, o?.preis ? eur(o.preis) : ''],
    ['provision', 'Provision (aus dem Objekt)', 'Konditionen', true, o?.provision || ''],
    ['laufzeit', 'Laufzeit des Alleinauftrags', 'Konditionen', true, '6 Monate'],
    ...(ag.vertretung ? [['vertretung.fuer', 'Vertretene Eigentümerin / vertretener Eigentümer', 'Vertretung', true, ag.vertretung.fuer]] : []),
    ...personF(false),
    ...firmaF,
    ...ort
  ];
  if (vorlage === 'vollmacht') return [
    ...objekt,
    ['grundbuch', 'Grundbuch (Amtsgericht, Grundbuch von, Blatt)', 'Grundbuch', true, o?.grundbuch || ''],
    ['flurstueck', 'Gemarkung, Flur, Flurstück', 'Grundbuch', true, o?.flurstueck || ''],
    ...(ag.vertretung ? [['vertretung.fuer', 'Vertretene Eigentümerin / vertretener Eigentümer', 'Vertretung', true, ag.vertretung.fuer]] : []),
    ...personF(true),
    ...firmaF,
    ...ort
  ];
  // Übergabeprotokoll
  const { verk, kaeu } = uebergabeSeiten(s, o);
  return [
    ...objekt,
    ['verkaeufer', 'Verkäufer', 'Parteien', true, verk.map((c) => c.name).join(', ') || (kv.verkaeufer && !/laut Grundbuch/.test(kv.verkaeufer) ? kv.verkaeufer : '')],
    ['kaeufer', 'Käufer', 'Parteien', true, kaeu.map((c) => c.name).join(', ') || kv.kaeufer || ''],
    ['uebergabedatum', 'Übergabe am', 'Übergabe', true, dDatum(u?.datum || kv.uebergabe || '')],
    ['uhrzeit', 'Uhrzeit', 'Übergabe', false, ''],
    ...firmaF,
    ...ort
  ];
}

// Alles zusammen: Werte, Quellen, was fehlt. eingaben überschreibt die automatischen Werte.
export function unterlagenDaten(s, o, vorlage, eingaben = {}, { heute: h } = {}) {
  const ag = auftraggeber(s, o);
  const roh = felderFuer(vorlage, s, o, ag, h || new Date().toISOString().slice(0, 10));
  const felder = roh.map(([key, label, gruppe, pflicht, auto]) => {
    const eigen = eingaben[key];
    const wert = eigen != null && String(eigen).trim() !== '' ? String(eigen) : auto == null ? '' : String(auto);
    const leer = istLeer(wert);
    return { key, label, gruppe, pflicht: pflicht === true, hinweis: pflicht === 'hinweis', wert, auto: auto ?? '', quelle: eigen != null && String(eigen).trim() !== '' ? 'Eingabe' : leer ? '' : quelleVon(key), fehlt: leer };
  });
  const werte = Object.fromEntries(felder.map((f) => [f.key, f.wert]));
  const fehlend = felder.filter((f) => f.pflicht && f.fehlt);
  const warnungen = felder.filter((f) => f.hinweis && f.fehlt);
  if (vorlage !== 'uebergabe' && !ag.personen.length) fehlend.unshift({ key: 'auftraggeber', label: 'Eigentümer am Objekt', gruppe: 'Auftraggeber', pflicht: true, fehlt: true, wert: '', nurHinweis: true });
  const stellen = eingaben.stellen || STELLEN.filter(([k]) => k !== 'hausverwaltung' || o?.art === 'Etagenwohnung').map(([k]) => k);
  return { vorlage: VORLAGEN[vorlage], key: vorlage, o, ag, felder, werte, fehlend, warnungen, bereit: fehlend.length === 0, stellen, firma: firma(s), uebergabe: s.uebergaben?.[o?.id] || null };
}
const quelleVon = (key) => (key.startsWith('person.') ? 'Kontakt' : key.startsWith('firma.') ? 'Firma' : ['ort', 'datum', 'laufzeit'].includes(key) ? 'Vorschlag' : 'Objekt');

// Was am Kontakt bzw. Objekt dauerhaft gespeichert werden kann (damit es beim nächsten Mal da ist)
export function zumSpeichern(key, wert) {
  const m = key.match(/^person\.([^.]+)\.(anschrift|geburtsdatum)$/);
  if (m) return { ziel: 'kontakt', id: m[1], feld: m[2], wert };
  if (['grundbuch', 'flurstueck'].includes(key)) return { ziel: 'objekt', feld: key, wert };
  return null;
}

// ---- Dokument (Mustertexte) ----
// Ergebnis: { titel, kopf: [[label, wert]], bloecke: [{ h, text | liste | tabelle }], unterschriften: [{ rolle, name }], fuss }
export function dokument(d, { variante = 'papier' } = {}) {
  const w = d.werte, ag = d.ag, F = d.firma;
  const wir = ag.mehrere;
  const P = (sie, wirF) => (wir ? wirF : sie);
  const personZeile = (p) => [w[`person.${p.contactId}.name`], w[`person.${p.contactId}.anschrift`], w[`person.${p.contactId}.geburtsdatum`] ? 'geb. ' + w[`person.${p.contactId}.geburtsdatum`] : ''].filter((x) => x && !istLeer(x)).join(', ') || p.name;
  const auftraggeberText = ag.personen.map((p) => '• ' + personZeile(p) + (p.anteil && ag.mehrere ? ` (Anteil ${p.anteil})` : '')).join('\n') + (ag.vertretung ? `\nhandelnd für ${w['vertretung.fuer'] || '[Name]'} aufgrund ${ag.vertretung.art}` : '');
  const makler = `${F.name}, vertreten durch ${F.maklerin}, ${F.anschrift}, Tel. ${F.telefon}, ${F.mail}`;
  const sig = [...ag.personen.filter((p) => p.unterschrift).map((p) => ({ rolle: ag.vertretung ? 'Auftraggeber (in Vertretung)' : ag.mehrere ? (ag.art === 'Erbengemeinschaft' ? 'Miterbe/Miterbin' : 'Auftraggeber') : 'Auftraggeber', name: w[`person.${p.contactId}.name`] || p.name }))];
  const fuss = `${F.name} · ${F.anschrift} · Tel. ${F.telefon} · ${F.mail} · ${MUSTER_HINWEIS}`;
  const ortDatum = `${w.ort || '[Ort]'}, ${w.datum || '[Datum]'}`;

  if (d.key === 'maklerauftrag') {
    // MUSTERTEXT, vor Einsatz rechtlich prüfen.
    return {
      titel: 'Maklerauftrag (Alleinauftrag)', variante,
      kopf: [['Auftraggeber', auftraggeberText], ['Makler', makler], ['Objekt', `${w['objekt.titel']}, ${w['objekt.adresse']}${w['objekt.wf'] ? ', Wohnfläche ' + w['objekt.wf'] : ''}${w['objekt.grund'] ? ', Grundstück ' + w['objekt.grund'] : ''}`]],
      bloecke: [
        { h: '1. Auftrag', text: `${P('Der Auftraggeber beauftragt', 'Die Auftraggeber beauftragen')} den Makler mit dem Nachweis und der Vermittlung eines Kaufvertrags über das oben genannte Objekt.` },
        { h: '2. Alleinauftrag', text: `Für die Laufzeit dieses Auftrags ${P('beauftragt der Auftraggeber', 'beauftragen die Auftraggeber')} keinen weiteren Makler. Eigene Verkaufsbemühungen bleiben möglich; Interessenten, die sich direkt melden, werden an den Makler verwiesen.` },
        { h: '3. Leistungen des Maklers', text: 'Der Makler bewertet das Objekt, erstellt das Exposé, vermarktet auf Portalen und im eigenen Netzwerk, führt Besichtigungen durch, prüft die Bonität der Interessenten, begleitet die Verhandlungen und die Vorbereitung des Notartermins bis zur Übergabe. Über den Stand berichtet er regelmäßig.' },
        { h: '4. Angebotspreis', text: `Das Objekt wird zu einem Angebotspreis von ${w.preis || '[Angebotspreis]'} angeboten. Änderungen stimmen die Parteien ab.` },
        { h: '5. Provision', text: `Bei Abschluss eines Kaufvertrags erhält der Makler eine Provision von ${w.provision || '[Provision]'} vom Kaufpreis. Käufer und Verkäufer tragen die Provision zu gleichen Teilen (§ 656c BGB). Sie ist verdient und fällig mit Beurkundung eines wirksamen Kaufvertrags.` },
        { h: '6. Laufzeit', text: `Der Auftrag läuft ${w.laufzeit || '[Laufzeit]'} ab Unterzeichnung und ist danach monatlich kündbar.` },
        { h: '7. Mitwirkung', text: `${P('Der Auftraggeber stellt', 'Die Auftraggeber stellen')} die für den Verkauf nötigen Unterlagen bereit oder ${P('erteilt', 'erteilen')} dem Makler dafür eine gesonderte Vollmacht. Bekannte Mängel und Belastungen ${P('teilt er', 'teilen sie')} offen mit.` },
        { h: '8. Form und Widerruf', text: 'Der Vertrag bedarf der Textform (§ 656a BGB). Verbraucher erhalten eine Widerrufsbelehrung als Anlage; auf ausdrücklichen Wunsch beginnt der Makler vor Ablauf der Widerrufsfrist.' },
        ...(ag.hinweise.length && ag.art !== 'Einzelperson' ? [{ h: 'Hinweis zu den Auftraggebern', text: ag.hinweise.filter((x) => !/Bitte erst/.test(x))[0] || '' }] : [])
      ],
      ortDatum, unterschriften: [...sig, { rolle: 'Makler', name: `${F.maklerin}, ${F.name}` }], fuss
    };
  }
  if (d.key === 'vollmacht') {
    // MUSTERTEXT, vor Einsatz rechtlich prüfen.
    const stellen = STELLEN.filter(([k]) => d.stellen.includes(k));
    return {
      titel: 'Vollmacht zur Einholung von Unterlagen', variante,
      kopf: [[P('Vollmachtgeber', 'Vollmachtgeber'), auftraggeberText], ['Bevollmächtigte', makler], ['Grundbesitz', `${w['objekt.adresse']}\n${w.grundbuch || '[Grundbuch]'}\n${w.flurstueck || '[Gemarkung, Flur, Flurstück]'}`]],
      bloecke: [
        { h: 'Vollmacht', text: `${P('Ich bevollmächtige', 'Wir bevollmächtigen')} Frau ${F.maklerin}, ${F.name}, für ${P('mich', 'uns')} Auskünfte und Unterlagen zu dem oben genannten Grundbesitz einzuholen, Einsicht zu nehmen und Kopien entgegenzunehmen, und zwar bei:` },
        { liste: stellen.map(([, l, was]) => `${l}: ${was}`) },
        { h: 'Umfang', text: `Die Vollmacht berechtigt nur zur Einholung von Auskünften und Unterlagen. Sie berechtigt nicht zu Verfügungen über den Grundbesitz und nicht zu Anträgen, die die Rechtslage ändern. Anfallende Gebühren der Stellen werden wie vereinbart abgerechnet.` },
        { h: 'Dauer', text: `Die Vollmacht gilt bis auf Widerruf, längstens bis zum Ende des Maklerauftrags. Eine Kopie oder ein Scan dieser Vollmacht genügt zur Vorlage.` }
      ],
      ortDatum, unterschriften: sig, fuss
    };
  }
  // Übergabeprotokoll (MUSTERTEXT, vor Einsatz rechtlich prüfen)
  const u = d.uebergabe;
  const zaehler = u?.zaehler?.length ? u.zaehler.map((z) => [z.art, z.nummer || '', z.stand || '']) : ['Strom', 'Wasser', d.o?.art === 'Etagenwohnung' ? 'Wärmemengenzähler' : 'Gas'].map((a) => [a, '', '']);
  const schluessel = u?.schluessel?.length ? u.schluessel.map((k) => [k.art, String(k.anzahl)]) : ['Haustür', 'Wohnungstür', 'Briefkasten', 'Keller'].map((a) => [a, '']);
  const maengel = (u?.maengel || []).map((m) => m.text).filter(Boolean);
  return {
    titel: 'Übergabeprotokoll', variante,
    kopf: [['Objekt', `${w['objekt.titel']}, ${w['objekt.adresse']}`], ['Verkäufer', w.verkaeufer || '[Verkäufer]'], ['Käufer', w.kaeufer || '[Käufer]'], ['Übergabe', `${w.uebergabedatum || '[Datum]'}${w.uhrzeit ? ', ' + w.uhrzeit + ' Uhr' : ''}`], ['Begleitet von', `${F.maklerin}, ${F.name}`]],
    bloecke: [
      { h: 'Zählerstände', tabelle: { kopf: ['Zähler', 'Zählernummer', 'Stand'], zeilen: zaehler } },
      { h: 'Schlüssel', tabelle: { kopf: ['Schlüssel', 'Anzahl'], zeilen: schluessel } },
      { h: 'Mängel und Hinweise', liste: maengel.length ? maengel : null, leer: maengel.length ? 0 : 4, text: maengel.length ? '' : (u?.abgeschlossen ? 'Keine Mängel festgestellt.' : '') },
      ...(u?.bemerkung ? [{ h: 'Sonstiges', text: u.bemerkung }] : [{ h: 'Sonstiges (übergebene Unterlagen, Absprachen)', leer: 3 }]),
      { h: 'Bestätigung', text: 'Käufer und Verkäufer bestätigen die Übergabe wie oben beschrieben. Besitz, Nutzen und Lasten gehen nach den Regeln des Kaufvertrags über. Die Zählerstände melden beide Seiten selbst bei den Versorgern.' }
    ],
    ortDatum, unterschriften: [{ rolle: 'Verkäufer', name: w.verkaeufer || '' }, { rolle: 'Käufer', name: w.kaeufer || '' }], fuss
  };
}

// Klartext (für das Unterschriften-Modul und die Vorschau in Mails)
export function dokumentAlsText(doc) {
  const teile = [doc.titel, '', ...doc.kopf.map(([l, v]) => `${l}:\n${v}`), ''];
  for (const b of doc.bloecke) {
    if (b.h) teile.push(b.h);
    if (b.text) teile.push(b.text);
    if (b.liste) teile.push(b.liste.map((x) => '• ' + x).join('\n'));
    if (b.tabelle) teile.push(b.tabelle.zeilen.map((z) => z.map((x) => x || '____').join(' · ')).join('\n'));
    teile.push('');
  }
  teile.push(doc.ortDatum, '', MUSTER_HINWEIS);
  return teile.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export const dateiName = (vorlage, o) => `${VORLAGEN[vorlage].datei}_${o.id}.pdf`;

// ---- Texte nach außen (über texte.js: Anrede, Du/Sie, Gruß) ----
// ansprache: 'kontakt' (wie am Kontakt), 'sie' oder 'du'
export function mitAnsprache(c, ansprache) {
  if (!c || !ansprache || ansprache === 'kontakt') return c;
  return { ...c, ansprache: ansprache === 'du' ? 'du' : c.ansprache === 'sie-vorname' ? 'sie-vorname' : 'sie' };
}

export function unterlagenMailText({ c, o, vorlage, mehrere = false }) {
  const f = form(c);
  const was = { maklerauftrag: 'den Maklerauftrag', vollmacht: 'die Vollmacht für die Unterlagen', uebergabe: 'das Übergabeprotokoll' }[vorlage];
  const sein = dasObjekt(o).replace(/^das /, f.v('Ihr ', 'dein ', 'euer ')).replace(/^die /, f.v('Ihre ', 'deine ', 'eure '));
  const zweck = {
    maklerauftrag: `Ich habe alles so eingetragen, wie wir es besprochen haben. ${f.v('Lesen Sie', 'Lies', 'Lest')} bitte in Ruhe drüber; wenn etwas nicht passt, ändere ich es gern.`,
    vollmacht: `Damit kann ich Grundbuchauszug, Bauakte und die übrigen Unterlagen direkt bei den Stellen anfordern, und ${f.v('Sie müssen sich', 'du musst dich', 'ihr müsst euch')} um nichts kümmern.`,
    uebergabe: 'Darin stehen alle Zählerstände, Schlüssel und Absprachen vom Übergabetag.'
  }[vorlage];
  return brief(c, [
    `wie besprochen schicke ich ${f.v('Ihnen', 'dir', 'euch')} ${was} für ${sein} in ${o.ort}. ${zweck}`,
    `Das Dokument hängt als PDF an. ${f.v('Sie können', 'Du kannst', 'Ihr könnt')} es ausdrucken, unterschreiben und mir ein Foto oder einen Scan zurückschicken. Oder ${f.v('Sie unterschreiben', 'du unterschreibst', 'ihr unterschreibt')} beim nächsten Treffen direkt bei mir auf dem Tablet.`,
    mehrere ? `Ich schicke es an alle, die unterschreiben müssen, jeweils einzeln.` : '',
    `Wenn Fragen aufkommen, ${f.v('rufen Sie mich', 'ruf mich', 'ruft mich')} gern an.`
  ]);
}

// ---- P8 · Nach der Besichtigung ----
// Welche Unterlagen Interessenten bekommen dürfen (keine Grundbuch- oder Personendaten)
const FUER_INTERESSENTEN = ['Grundrisse', 'Energieausweis', 'Wohnflächenberechnung', 'Flurkarte', 'Teilungserklärung', 'Protokolle Eigentümerversammlung (3 Jahre)', 'Wirtschaftsplan und Hausgeld', 'Bebauungsplan-Auszug', 'Baugenehmigung und Bauzeichnungen'];
export function unterlagenFuerInteressenten(o) {
  const vor = Object.entries(o?.unterlagen || {}).filter(([name, u]) => u?.status === 'liegt vor' && FUER_INTERESSENTEN.includes(name)).map(([name]) => name);
  return ['Exposé', ...vor];
}

export function nachBesichtigungText({ c, o, unterlagen = [], datum, h }) {
  const f = form(c);
  const wannWar = datum === h ? 'heute' : 'neulich';
  const liste = unterlagen.map((x) => '• ' + x).join('\n');
  return brief(c, [
    `danke, dass ${f.v('Sie', 'du', 'ihr')} ${wannWar} bei der Besichtigung ${dasObjekt(o).replace(/^das /, 'vom ').replace(/^die /, 'von der ')} in ${o.ort} ${f.v('waren', 'warst', 'wart')}. Wie versprochen ${f.v('bekommen Sie', 'bekommst du', 'bekommt ihr')} hier die Unterlagen zum Nachlesen:`,
    liste,
    `So ${f.v('können Sie', 'kannst du', 'könnt ihr')} alles in Ruhe zu Hause durchgehen, auch mit der Bank. ${f.v('Wenn Sie Fragen haben oder ein zweites Mal kommen möchten, melden Sie sich gern.', 'Wenn du Fragen hast oder ein zweites Mal kommen möchtest, melde dich gern.', 'Wenn ihr Fragen habt oder ein zweites Mal kommen möchtet, meldet euch gern.')}`
  ]);
}

// Teilnehmer einer abgeschlossenen Besichtigung als Interessenten übernehmen und je Person einen
// Entwurf „Unterlagen nach der Besichtigung“ vorbereiten. Liefert nur, was zu tun ist; die Seite schreibt es.
export function besichtigungUebernahme(s, p, { uid = (x) => x + Math.random().toString(36).slice(2, 8), h } = {}) {
  const o = (s.objects || []).find((x) => x.id === p.objektId);
  const neueKontakte = [], beteiligungen = [], entwuerfe = [];
  if (!o) return { neueKontakte, beteiligungen, entwuerfe };
  const unterlagen = unterlagenFuerInteressenten(o);
  const schonBeteiligt = (cid) => (o.beteiligte || []).some((b) => b.ref === cid) || beteiligungen.some((b) => b.ref === cid);
  const refs = new Set((s.entwuerfe || []).map((e) => e.ref));
  for (const x of p.personen || []) {
    if (!x.da) continue;
    let c = x.contactId ? (s.contacts || []).find((y) => y.id === x.contactId) : null;
    if (!c) {
      const name = (x.name || '').trim();
      if (!name) continue;
      const kontaktWeg = (x.kontakt || '').trim();
      const istMail = /@/.test(kontaktWeg);
      c = { id: uid('c'), name, typ: 'Interessent', status: 'Besichtigt', phones: kontaktWeg && !istMail ? [kontaktWeg] : [], mails: istMail ? [kontaktWeg] : [], ort: '', quelle: 'Besichtigung', tags: [], gwg: 'offen', werbung: false, notizen: x.notiz ? `Besichtigung ${o.id}: ${x.notiz}` : '', anrede: 'ohne', naehe: 'neu' };
      neueKontakte.push({ besuchIndex: (p.personen || []).indexOf(x), c });
    }
    // Eigentümer und Käufer, die mitgegangen sind, nicht zu Interessenten machen
    const rolleAmObjekt = (o.beteiligte || []).find((b) => b.ref === c.id)?.rolle;
    if (rolleAmObjekt && !/interessent/i.test(rolleAmObjekt)) continue;
    if (!schonBeteiligt(c.id)) beteiligungen.push({ ref: c.id, rolle: 'Kaufinteressent', rechte: `besichtigt am ${new Date(p.datum + 'T12:00').toLocaleDateString('de-DE')}${x.interesse ? `, Interesse ${x.interesse} von 5` : ''}`, kanal: c.mails?.length ? 'Mail' : c.phones?.length ? 'WhatsApp' : '' });
    const ref = `nachbesichtigung:${p.id}:${c.id}`;
    if (refs.has(ref)) continue;
    refs.add(ref);
    const kanal = c.mails?.length || !c.phones?.length ? 'Mail' : 'WhatsApp';
    entwuerfe.push({ auto: 'feedback', ref, kanal, an: c.id, objektId: o.id, betreff: `Unterlagen nach der Besichtigung: ${o.titel}`, text: nachBesichtigungText({ c, o, unterlagen, datum: p.datum, h }), anhang: unterlagen.join(', ') });
  }
  return { neueKontakte, beteiligungen, entwuerfe };
}
