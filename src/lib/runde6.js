// Rechenkern Runde 6: Nebenkosten und Finanzierung, Kaufpreisaufteilung, Mitbewerber, Pipeline,
// Rechnungen, Datenschutz, Vertretung, Wissensbasis. Rein rechnend und getestet.

const tag = (s) => new Date(s + 'T12:00:00');
const tageZwischen = (a, b) => Math.round((tag(b) - tag(a)) / 864e5);
const median = (a) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); const m = Math.floor(b.length / 2); return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const r0 = (v) => Math.round(v);

// Kaufnebenkosten in Schleswig-Holstein (Grunderwerbsteuer 6,5 %, Stand Jan. 2026); Notar und Grundbuch als Erfahrungswerte.
// Inventar (Küche, Möbel) zählt nicht zur Bemessung der Grunderwerbsteuer, wenn es im Vertrag separat ausgewiesen ist.
export const NEBENKOSTEN_STANDARD = { grest: 0.065, notar: 0.015, grundbuch: 0.005, makler: 0.0357 };
export function nebenkosten({ preis, inventar = 0, ...satz }) {
  const q = { ...NEBENKOSTEN_STANDARD, ...satz };
  const zeilen = [
    ['Grunderwerbsteuer', q.grest, r0((preis - inventar) * q.grest), inventar ? 'auf Kaufpreis ohne Inventar' : 'auf den Kaufpreis'],
    ['Notar', q.notar, r0(preis * q.notar), 'Erfahrungswert, GNotKG'],
    ['Grundbuch', q.grundbuch, r0(preis * q.grundbuch), 'Erfahrungswert, Eigentum und Grundschuld'],
    ['Maklerprovision (Käuferanteil)', q.makler, r0(preis * q.makler), 'laut Objekt, § 656c BGB']
  ].filter((z) => z[1] > 0);
  const summe = zeilen.reduce((a, z) => a + z[2], 0);
  return { zeilen, summe, quote: preis ? summe / preis : 0, gesamt: preis + summe };
}

// Annuitätendarlehen: monatliche Rate, Restschuld nach Zinsbindung, Jahresplan
export function finanzierung({ kaufpreis, nebenkosten: nk, eigenkapital, zins, tilgung, jahre }) {
  const darlehen = Math.max(0, kaufpreis + nk - eigenkapital);
  const rate = (darlehen * (zins + tilgung)) / 12;
  let rest = darlehen, zinsen = 0;
  const plan = [];
  for (let j = 1; j <= jahre; j++) {
    let zj = 0, tj = 0;
    for (let m = 0; m < 12; m++) { if (rest <= 0) break; const z = (rest * zins) / 12; const t = Math.min(rest, rate - z); zj += z; tj += t; rest -= t; }
    zinsen += zj; plan.push({ jahr: j, zinsen: r0(zj), tilgung: r0(tj), rest: r0(Math.max(0, rest)) });
  }
  return { darlehen: r0(darlehen), rate: r0(rate), restschuld: r0(Math.max(0, rest)), zinsen: r0(zinsen), beleihung: kaufpreis ? darlehen / kaufpreis : 0, ekQuote: kaufpreis + nk ? eigenkapital / (kaufpreis + nk) : 0, plan };
}

// Kaufpreisaufteilung nach dem Verhältnis der Verkehrswerte (BFH IX R 86/97), wie die BMF-Arbeitshilfe:
// Inventar zuerst heraus, Rest im Verhältnis Bodenwert : Gebäudesachwert.
export function afaSatz(baujahr) { return baujahr >= 2023 ? 0.03 : baujahr < 1925 ? 0.025 : 0.02; }
export function kaufpreisaufteilung({ preis, inventar = 0, boden, gebaeude, baujahr, grest = 0.065 }) {
  const rest = preis - inventar;
  const anteilBoden = boden + gebaeude > 0 ? boden / (boden + gebaeude) : 0;
  const aufBoden = r0(rest * anteilBoden);
  const aufGebaeude = rest - aufBoden;
  const satz = afaSatz(baujahr || 1990);
  return { rest, anteilBoden, anteilGebaeude: 1 - anteilBoden, aufBoden, aufGebaeude, inventar, afaSatz: satz, afaJahr: r0(aufGebaeude * satz), grestErsparnis: r0(inventar * grest) };
}

// Mitbewerber-Monitor: Lage des eigenen Angebots im Umfeld
export function mitbewerberAnalyse(o, liste, h) {
  const z = liste.filter((m) => m.objektId === o.id).map((m) => {
    const erst = m.senkungen?.[0]?.von || m.preis;
    return { ...m, qm: m.wf ? m.preis / m.wf : null, standzeit: tageZwischen(m.start, h), senkung: erst > m.preis ? (erst - m.preis) / erst : 0 };
  }).sort((a, b) => a.qm - b.qm);
  const eigenQm = o.preis && o.wf ? o.preis / o.wf : null;
  const med = median(z.map((x) => x.qm));
  const standMed = median(z.map((x) => x.standzeit));
  const gesenkt = z.filter((x) => x.senkung > 0);
  const abw = eigenQm && med ? eigenQm / med - 1 : null;
  const saetze = [];
  if (abw != null) saetze.push(`Ihr Angebot liegt mit ${r0(eigenQm).toLocaleString('de-DE')} €/m² ${Math.abs(r0(abw * 100))} % ${abw >= 0 ? 'über' : 'unter'} dem Mittel vergleichbarer Angebote (${r0(med).toLocaleString('de-DE')} €/m²).`);
  if (gesenkt.length) saetze.push(`${gesenkt.length} von ${z.length} Mitbewerbern haben den Preis bereits gesenkt, im Schnitt um ${r0((gesenkt.reduce((a, x) => a + x.senkung, 0) / gesenkt.length) * 1000) / 10} %.`);
  if (standMed != null) saetze.push(`Die Angebote stehen im Mittel seit ${standMed} Tagen am Markt.`);
  return { zeilen: z, eigenQm, median: med, abweichung: abw, standzeitMedian: standMed, argument: saetze.join(' ') };
}

// Pipeline und Jahresziele
export const PHASEN = ['Akquise', 'Aufbereitung', 'Vermarktung', 'Besichtigung', 'Reserviert', 'Notar', 'Verkauft'];
export function pipeline(s, h) {
  const jahr = Number(h.slice(0, 4));
  const satz = 0.0357 * 2; // beide Seiten
  const abgeschlossen = s.objects.filter((o) => ['Notar', 'Verkauft'].includes(o.status) && (o.phasen || []).some((p) => p.phase === 'Notar' && Number(p.ab.slice(0, 4)) === jahr));
  const provIst = abgeschlossen.reduce((a, o) => a + r0((o.kaufvertrag?.preis || o.preis || 0) * satz), 0);
  const eingang = (s.rechnungen || []).filter((r) => r.status === 'bezahlt' && Number(r.bezahlt.slice(0, 4)) === jahr).reduce((a, r) => a + rechnungsBetraege(r.netto).brutto, 0);
  const ziel = s.settings.ziele || { provision: 0, abschluesse: 0 };
  const tagImJahr = tageZwischen(`${jahr}-01-01`, h) + 1;
  const soll = ziel.provision * (tagImJahr / 365);
  const herkunft = {};
  for (const o of s.objects) { const k = o.quelle || o.herkunft || 'unbekannt'; (herkunft[k] ||= { objekte: 0, abschluesse: 0 }).objekte++; if (['Notar', 'Verkauft'].includes(o.status)) herkunft[k].abschluesse++; }
  const dauer = PHASEN.slice(0, -1).map((p) => {
    const werte = [];
    for (const o of s.objects) { const ph = o.phasen || []; const i = ph.findIndex((x) => x.phase === p); if (i >= 0 && ph[i + 1]) werte.push(tageZwischen(ph[i].ab, ph[i + 1].ab)); }
    return { phase: p, tage: werte.length ? r0(werte.reduce((a, b) => a + b, 0) / werte.length) : null, n: werte.length };
  });
  const ba = s.bewertungsAnfragen || { anzahl: 0, auftraege: 0 };
  return { jahr, provIst, eingang, abschluesse: abgeschlossen.length, ziel, soll: r0(soll), imPlan: provIst >= soll, herkunft, dauer, quoteBewertung: ba.anzahl ? ba.auftraege / ba.anzahl : null, bewertungen: ba };
}

// Rechnungen über die Provision (je Seite 3 % netto zzgl. 19 % USt)
export function naechsteRechnungsnummer(s, jahr) {
  const n = (s.rechnungen || []).filter((r) => r.nr.includes(`-${jahr}-`)).map((r) => Number(r.nr.split('-').at(-1)));
  return `NI-RE-${jahr}-${String((n.length ? Math.max(...n) : 0) + 1).padStart(3, '0')}`;
}
export function rechnungsBetraege(netto) { const ust = Math.round(netto * 19) / 100; return { netto, ust, brutto: Math.round((netto + ust) * 100) / 100 }; }
export function rechnungStatus(r, h) { return r.status === 'bezahlt' ? 'bezahlt' : r.faellig < h ? 'überfällig' : 'offen'; }
export function steuerExport(rechnungen) {
  const kopf = ['Rechnungsnummer', 'Datum', 'Objekt', 'Seite', 'Netto', 'USt 19 %', 'Brutto', 'Fällig', 'Bezahlt am'];
  const zeilen = rechnungen.map((r) => { const b = rechnungsBetraege(r.netto); return [r.nr, r.datum, r.objektId, r.seite, b.netto, b.ust, b.brutto, r.faellig, r.bezahlt || ''].map((x) => typeof x === 'number' ? x.toFixed(2).replace('.', ',') : x); });
  return [kopf, ...zeilen].map((z) => z.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
}

// Datenschutz: Löschvorschläge und Auskunft nach Art. 15 DSGVO
export const FRIST_INTERESSENT_TAGE = 730; // Vorschlag: zwei Jahre ohne Kontakt
export function loeschVorschlaege(s, h, tage = FRIST_INTERESSENT_TAGE) {
  const beteiligt = new Set(s.objects.flatMap((o) => (o.beteiligte || []).flatMap((b) => (b.ref.startsWith('p') ? (s.parties.find((p) => p.id === b.ref)?.members || []).map((m) => m.contactId) : [b.ref]))));
  return s.contacts.filter((c) => ['Interessent', 'Suchkunde'].includes(c.typ) && !beteiligt.has(c.id) && c.letzterKontakt && tageZwischen(c.letzterKontakt, h) > tage && !s.suchprofile.some((p) => p.contactId === c.id && p.aktiv))
    .map((c) => ({ c, tage: tageZwischen(c.letzterKontakt, h), gwg: c.gwg === 'geprüft' }));
}
export function auskunft(s, cid) {
  const c = s.contacts.find((x) => x.id === cid);
  if (!c) return null;
  const { historie, ...stamm } = c;
  return {
    erstellt: new Date().toISOString(),
    stammdaten: stamm,
    einwilligung: c.einwilligung || null,
    objekte: s.objects.filter((o) => (o.beteiligte || []).some((b) => b.ref === cid)).map((o) => ({ id: o.id, titel: o.titel, rolle: o.beteiligte.find((b) => b.ref === cid).rolle })),
    suchprofile: s.suchprofile.filter((p) => p.contactId === cid),
    nachrichten: s.threads.filter((t) => t.contactId === cid).flatMap((t) => t.nachrichten.map((n) => ({ zeit: n.zeit, kanal: n.kanal, richtung: n.dir, text: n.text }))),
    termine: s.events.filter((e) => (e.teilnehmer || []).includes(cid)).map((e) => ({ tag: e.tag, start: e.start, titel: e.titel })),
    dateien: s.files.filter((f) => f.links.some((l) => l[1] === cid)).map((f) => ({ name: f.name, typ: f.typ })),
    verlauf: historie || []
  };
}
// Anonymisieren statt löschen, wo Aufbewahrungspflichten gelten (GwG § 8: fünf Jahre)
export function anonymisieren(c) { return { ...c, name: 'Gelöschter Kontakt', phones: [], mails: [], ort: '', tags: [], notizen: '', historie: [], einwilligung: null, geburtstag: null, werbung: false, anonymisiert: true }; }

// Vertretung: was während der Abwesenheit passiert ist
export function rueckkehrBericht(s, von, bis) {
  const imZeitraum = (d) => d >= von && d <= bis;
  const neu = s.threads.filter((t) => t.ungelesen || t.nachrichten.filter((n) => n.dir !== 'sys').at(-1)?.dir === 'in');
  const termine = s.events.filter((e) => imZeitraum(e.tag) && e.status !== 'abgesagt');
  const entw = (s.entwuerfe || []).filter((e) => e.status === 'offen');
  const fristen = s.objects.flatMap((o) => (o.fristen || []).filter((f) => !f.erledigt && imZeitraum(f.datum)).map((f) => ({ ...f, o })));
  return { neu, termine, entw, fristen };
}

// Wissensbasis: bester Eintrag zu einer Frage (Stichworte und Titel)
const norm = (t) => t.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, ' ');
const STOPP = new Set(['haben', 'hat', 'wir', 'ihr', 'sie', 'einen', 'eine', 'einer', 'guten', 'gute', 'der', 'die', 'das', 'den', 'dem', 'ist', 'sind', 'noch', 'wer', 'was', 'wie', 'wann', 'und', 'oder', 'mit', 'für', 'gibt', 'kann', 'können', 'bitte', 'mal', 'auch', 'zum', 'zur', 'von', 'bei', 'nicht']);
export function wissenPunkte(e, frage) {
  const w = norm(frage).split(/\s+/).filter((x) => x.length > 2 && !STOPP.has(x));
  const st = norm(e.stichworte + ' ' + e.titel).split(/\s+/);
  return w.filter((x) => st.some((y) => y.length > 2 && !STOPP.has(y) && (y.startsWith(x) || x.startsWith(y)))).reduce((a, x) => a + x.length, 0);
}
export function findeWissen(wissen, frage) {
  let best = null, bestP = 0;
  for (const e of wissen || []) { const p = wissenPunkte(e, frage); if (p > bestP) { best = e; bestP = p; } }
  return bestP > 0 ? best : null;
}

// E-Signatur nach Vorbild FASTLINE Sign: Dokumenttexte (Mustertexte, vor Einsatz anwaltlich prüfen)
export const DOKUMENTE = {
  Maklervertrag: { verbraucherWiderruf: true, hinweis: 'Textform nach § 656a BGB; die einfache elektronische Signatur genügt. Bei Verbrauchern Widerrufsbelehrung und ausdrücklicher Wunsch auf Beginn vor Fristende (§ 356 Abs. 4 BGB).' },
  Reservierungsvereinbarung: { verbraucherWiderruf: true, hinweis: 'Nur unverbindliche Reservierung ohne nennenswerte Gebühr; eine Verpflichtung zum Kauf oder Verkauf braucht die notarielle Beurkundung (§ 311b BGB).' },
  'Übergabeprotokoll': { verbraucherWiderruf: false, hinweis: 'Bestätigung der Übergabe; das Protokoll mit Fotos hängt an.' }
};
export function dokumentText(art, { o, c, s }) {
  const datum = new Date().toLocaleDateString('de-DE');
  if (art === 'Maklervertrag') return `Maklervertrag (Alleinauftrag)\n\nzwischen ${c.name} (Auftraggeber) und Nordic Immobilien GmbH (Makler)\n\nObjekt: ${o.titel}, ${o.adresse}\nAngebotspreis: ${o.preis ? o.preis.toLocaleString('de-DE') + ' €' : 'nach Preisgespräch'}\nProvision: ${o.provision || '3,57 % inkl. USt'} vom Kaufpreis, je Seite gleich hoch (§ 656c BGB), fällig mit Beurkundung des Kaufvertrags.\nLaufzeit: 6 Monate, danach monatlich kündbar.\n\nDer Makler vermarktet das Objekt, organisiert Besichtigungen und begleitet bis zur Übergabe.\n\nKiel, ${datum}`;
  if (art === 'Reservierungsvereinbarung') return `Reservierungsvereinbarung (unverbindlich)\n\n${c.name} interessiert sich für ${o.titel}, ${o.adresse}, zum Kaufpreis von ${o.preis ? o.preis.toLocaleString('de-DE') + ' €' : '–'}.\nDer Makler bietet das Objekt bis zum ${new Date(Date.now() + 21 * 864e5).toLocaleDateString('de-DE')} keinem weiteren Interessenten an, sofern der Eigentümer zustimmt.\nEine Pflicht zum Kauf entsteht nicht. Es fällt keine Gebühr an.\n\nKiel, ${datum}`;
  const u = s.uebergaben?.[o.id];
  return `Übergabeprotokoll ${o.titel}\n\nÜbergabe am ${u?.datum ? new Date(u.datum + 'T12:00').toLocaleDateString('de-DE') : datum}\nZählerstände: ${(u?.zaehler || []).map((z) => `${z.art} ${z.stand || '–'}`).join(', ') || 'siehe Anlage'}\nSchlüssel: ${(u?.schluessel || []).map((k) => `${k.anzahl}× ${k.art}`).join(', ') || 'siehe Anlage'}\nMängel: ${(u?.maengel || []).map((m) => m.text).filter(Boolean).join('; ') || 'keine'}\n\nDer Unterzeichner bestätigt die Übergabe wie beschrieben.`;
}
