// Rechenkern für die Funktionen aus Runde 5: Scoring, Unterlagen, Preisgespräch, Fristen, Fahrten, Radar, Texte.
// Alles rein rechnend und getestet; die Seiten zeigen nur an.

const tag = (s) => new Date(s + 'T12:00:00');
export const tageZwischen = (a, b) => Math.round((tag(b) - tag(a)) / 864e5);
const addTage = (s, n) => { const d = tag(s); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const eur = (v) => Math.round(v).toLocaleString('de-DE') + ' €';
const vorname = (name = '') => name.replace(/^(Dr\.|Familie|Ehepaar|Herr|Frau)\s*/, '').split(/\s+/)[0];

// Luftlinie in km
export function km(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// 5 · Interessenten-Scoring: wie ernsthaft und finanzierbar. Jeder Punkt hat einen Grund.
export function scoreInteressent(s, cid) {
  const c = s.contacts.find((x) => x.id === cid);
  if (!c) return null;
  const teile = [];
  const nachweis = c.tags.some((t) => /finanzierung bestätigt/i.test(t)) || s.files.some((f) => f.typ === 'Finanzierung' && f.links.some((l) => l[1] === cid));
  teile.push(['Finanzierungsnachweis', nachweis ? 35 : 0, nachweis]);
  const std = c.reaktionStd;
  const rp = std == null ? 5 : std <= 4 ? 20 : std <= 24 ? 12 : 4;
  teile.push([std == null ? 'Reaktionszeit unbekannt' : `antwortet im Schnitt nach ${std} Std.`, rp, std != null && std <= 24]);
  const erschienen = (s.besichtigungsProtokolle || []).some((p) => p.personen.some((x) => x.contactId === cid && x.da));
  const besichtigt = erschienen || /besichtigung|termin bestätigt/i.test(c.status);
  teile.push([erschienen ? 'zur Besichtigung erschienen' : besichtigt ? 'Besichtigung vereinbart' : 'noch keine Besichtigung', erschienen ? 20 : besichtigt ? 10 : 0, besichtigt]);
  const profil = s.suchprofile.find((p) => p.contactId === cid && p.aktiv);
  teile.push([profil ? 'klares Suchprofil' : 'kein Suchprofil', profil ? 15 : 0, !!profil]);
  const kette = s.objects.some((o) => (o.deps || []).some((d) => d.art === 'Kette' && d.status !== 'erfüllt' && d.text.includes(c.name.split(' ').at(-1))));
  if (kette) teile.push(['Kauf hängt an eigenem Verkauf', -15, false]);
  const interesse = (s.besichtigungsProtokolle || []).flatMap((p) => p.personen).filter((x) => x.contactId === cid && x.interesse).map((x) => x.interesse);
  if (interesse.length) { const i = Math.max(...interesse); teile.push([`Interesse nach Besichtigung ${i} von 5`, (i - 3) * 5, i >= 4]); }
  const punkte = Math.max(0, Math.min(100, teile.reduce((a, t) => a + t[1], 0)));
  return { punkte, stufe: punkte >= 65 ? 'heiß' : punkte >= 40 ? 'warm' : 'kalt', teile };
}

// 3 · Unterlagen-Ampel: was je Objektart gebraucht wird
export function benoetigteUnterlagen(o) {
  const l = [['Grundbuchauszug', 'Amt'], ['Flurkarte', 'Amt'], ['Baulastenauskunft', 'Amt']];
  if (o.art !== 'Grundstück') l.push(['Energieausweis', 'Eigentümer'], ['Grundrisse', 'Eigentümer'], ['Wohnflächenberechnung', 'Eigentümer']);
  if (o.art === 'Etagenwohnung') l.push(['Teilungserklärung', 'Hausverwaltung'], ['Protokolle Eigentümerversammlung (3 Jahre)', 'Hausverwaltung'], ['Wirtschaftsplan und Hausgeld', 'Hausverwaltung']);
  else if (o.art === 'Grundstück') l.push(['Bebauungsplan-Auszug', 'Amt'], ['Erschließungsbescheinigung', 'Amt']);
  else l.push(['Baugenehmigung und Bauzeichnungen', 'Amt']);
  if (/vermietet/i.test(o.beschreibung || '')) l.push(['Mietvertrag', 'Eigentümer']);
  return l;
}
export function unterlagenAmpel(o, h) {
  const stand = o.unterlagen || {};
  const zeilen = benoetigteUnterlagen(o).map(([name, quelle]) => {
    const u = stand[name] || { status: 'fehlt' };
    const tage = u.angefordert ? tageZwischen(u.angefordert, h) : null;
    const farbe = u.status === 'liegt vor' ? 'gruen' : u.status === 'angefordert' ? (tage > 14 ? 'rot' : 'gelb') : 'rot';
    return { name, quelle, ...u, tage, farbe, ueberfaellig: u.status === 'angefordert' && tage > 14 };
  });
  const vor = zeilen.filter((z) => z.farbe === 'gruen').length;
  return { zeilen, vor, gesamt: zeilen.length, farbe: vor === zeilen.length ? 'gruen' : zeilen.some((z) => z.farbe === 'rot') ? 'rot' : 'gelb' };
}

// 4 · Preisfindungs-Gespräch: drei Szenarien um den ermittelten Marktwert (Erfahrungswerte, einstellbar)
export const SZENARIEN = [
  { k: 'schnell', titel: 'Schnell', faktor: 0.97, wochen: [4, 8], text: 'Leicht unter Marktwert. Viele Anfragen in den ersten Tagen, oft mehrere Interessenten gleichzeitig.' },
  { k: 'markt', titel: 'Marktgerecht', faktor: 1.03, wochen: [8, 14], text: 'Angebotspreis knapp über Marktwert, mit Raum für die übliche Verhandlung.' },
  { k: 'ambitioniert', titel: 'Ambitioniert', faktor: 1.1, wochen: [16, 30], text: 'Deutlich über Marktwert. Längere Vermarktung, häufig folgt eine Preisanpassung, die das Objekt „verbrennt“.' }
];
export function preisSzenarien(wert, satz = 0.0357) {
  return SZENARIEN.map((z) => {
    const preis = Math.round((wert * z.faktor) / 1000) * 1000;
    return { ...z, preis, provision: Math.round(preis * satz), abweichung: z.faktor - 1 };
  });
}

// 6/7 · Fristenwächter
export function fristenStatus(o, h) {
  return (o.fristen || []).map((f) => {
    const tage = tageZwischen(h, f.datum);
    const stufe = f.erledigt ? 'erledigt' : tage < 0 ? 'überfällig' : tage <= 3 ? 'dringend' : tage <= 10 ? 'bald' : 'ok';
    return { ...f, tage, stufe };
  }).sort((a, b) => a.datum.localeCompare(b.datum));
}
export function alleFristen(s, h) {
  return s.objects.flatMap((o) => fristenStatus(o, h).map((f) => ({ ...f, o }))).filter((f) => f.stufe !== 'erledigt');
}

// 10 · Zeit- und Kilometerbuch aus dem Kalender: Büro → Termine des Tages → Büro.
// Straßenkilometer geschätzt als Luftlinie × 1,3; im Echtbetrieb über einen Routendienst.
export const UMWEG = 1.3;
export function fahrtenbuch(s, von, bis) {
  const buero = s.settings.buero || { lat: 54.3233, lng: 10.1228, name: 'Büro Kiel' };
  const tage = {};
  for (const e of s.events) {
    if (e.tag < von || e.tag > bis || e.status === 'abgesagt') continue;
    const o = s.objects.find((x) => x.id === e.objektId);
    if (!o?.lat || /video|telefon|büro/i.test(e.ort || '')) continue;
    (tage[e.tag] ||= []).push({ e, o });
  }
  const fahrten = Object.entries(tage).sort().map(([datum, liste]) => {
    liste.sort((a, b) => a.e.start.localeCompare(b.e.start));
    const punkte = [buero, ...liste.map((x) => x.o), buero];
    const etappen = [];
    for (let i = 1; i < punkte.length; i++) etappen.push(Math.round(km(punkte[i - 1], punkte[i]) * UMWEG * 10) / 10);
    const kmTag = Math.round(etappen.reduce((a, b) => a + b, 0) * 10) / 10;
    return { datum, ziele: liste.map((x) => `${x.o.ort} (${x.e.titel})`), objekte: liste.map((x) => x.o.id), etappen, km: kmTag, minuten: Math.round((kmTag / 55) * 60) };
  });
  return { fahrten, km: Math.round(fahrten.reduce((a, f) => a + f.km, 0) * 10) / 10, pauschale: s.settings.kmPauschale ?? 0.3 };
}
export function aufwandJeObjekt(s, von, bis) {
  const fb = fahrtenbuch(s, von, bis);
  return s.objects.map((o) => {
    const termine = s.events.filter((e) => e.objektId === o.id && e.tag >= von && e.tag <= bis && e.status !== 'abgesagt');
    const terminMin = termine.reduce((a, e) => a + e.dauer, 0);
    let fahrMin = 0, kmO = 0;
    for (const f of fb.fahrten) { const n = f.objekte.filter((x) => x === o.id).length; if (n) { fahrMin += (f.minuten * n) / f.objekte.length; kmO += (f.km * n) / f.objekte.length; } }
    const stunden = (terminMin + fahrMin + (o.aufwandMin || 0)) / 60;
    const prov = Math.round((o.preis || o.wert?.wert || 0) * 0.0357);
    return { o, stunden: Math.round(stunden * 10) / 10, km: Math.round(kmO), provision: prov, jeStunde: stunden ? Math.round(prov / stunden) : null };
  }).filter((x) => x.stunden > 0);
}

// 9 · Akquise-Radar: wer könnte jetzt verkaufen? Gründe nachvollziehbar.
export function akquiseRadar(s, h) {
  const aktiveEigentuemer = new Set(s.objects.filter((o) => o.status !== 'Verkauft').flatMap((o) => o.beteiligte.filter((b) => b.rolle === 'Eigentümer').map((b) => b.ref)));
  const out = [];
  for (const c of s.contacts) {
    if (aktiveEigentuemer.has(c.id) || c.typ === 'Partner') continue;
    const gruende = []; let punkte = 0;
    for (const ev of c.historie || []) {
      const alt = tageZwischen(ev.datum, h);
      if (ev.art === 'Bewertung' && alt >= 300) { punkte += 35; gruende.push(`Bewertungsanfrage vor ${Math.round(alt / 30)} Monaten, ohne Auftrag`); }
      if (ev.art === 'Absage' && ev.wieder && ev.wieder <= addTage(h, 60)) { punkte += 40; gruende.push(`wollte sich ${ev.wieder <= h ? 'seit ' : 'ab '}${new Date(ev.wieder + 'T12:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })} wieder melden`); }
      if (ev.art === 'Lebensereignis') { punkte += 25; gruende.push(ev.text); }
    }
    if (c.typ === 'Käufer' && c.kaufjahr && new Date(h).getFullYear() - c.kaufjahr >= 7) { punkte += 15; gruende.push(`Kauf ${c.kaufjahr}: Spekulationsfrist abgelaufen`); }
    if (c.tags.some((t) => /erbe|scheidung|ruhestand|umzug/i.test(t))) { punkte += 15; gruende.push('Schlagwort: ' + c.tags.filter((t) => /erbe|scheidung|ruhestand|umzug/i.test(t)).join(', ')); }
    if (punkte >= 30) out.push({ c, punkte: Math.min(100, punkte), gruende, letzter: (c.historie || []).map((x) => x.datum).sort().at(-1) });
  }
  return out.sort((a, b) => b.punkte - a.punkte);
}

// 8 · Geburtstage und Kauf-Jubiläen in den nächsten Tagen
export function anlaesse(s, h, tage = 14) {
  const out = [];
  const jahr = Number(h.slice(0, 4));
  const naechstes = (mmdd) => { let d = `${jahr}-${mmdd}`; if (d < h) d = `${jahr + 1}-${mmdd}`; return d; };
  for (const c of s.contacts) {
    if (c.geburtstag) { const d = naechstes(c.geburtstag.slice(5)); const t = tageZwischen(h, d); if (t <= tage) out.push({ art: 'Geburtstag', c, datum: d, tage: t }); }
  }
  for (const o of s.objects.filter((x) => x.verkauftAm)) {
    const d = naechstes(o.verkauftAm.slice(5)); const t = tageZwischen(h, d); const jahre = Number(d.slice(0, 4)) - Number(o.verkauftAm.slice(0, 4));
    if (t <= tage && jahre >= 1) for (const b of o.beteiligte.filter((x) => x.rolle === 'Käufer')) { const c = s.contacts.find((x) => x.id === b.ref); if (c) out.push({ art: 'Kauf-Jubiläum', c, o, jahre, datum: d, tage: t }); }
  }
  return out.sort((a, b) => a.tage - b.tage);
}

// A9 · Dokumenten-Eingang: Art und Sensibilität aus dem Dateinamen
const DOKARTEN = [
  [/ausweis|perso|reisepass/i, 'Ausweis (GwG)', true], [/erbschein/i, 'Erbschein', true], [/finanzierung|darlehen|kredit/i, 'Finanzierung', true],
  [/vollmacht/i, 'Vollmacht', true], [/grundbuch/i, 'Grundbuchauszug', false], [/flurkarte|liegenschaft/i, 'Flurkarte', false],
  [/baulast/i, 'Baulastenauskunft', false], [/energie/i, 'Energieausweis', false], [/grundriss/i, 'Grundrisse', false],
  [/wohnfl/i, 'Wohnflächenberechnung', false], [/teilungserkl/i, 'Teilungserklärung', false], [/protokoll.*(etv|eigent|versamml)|etv/i, 'Protokolle Eigentümerversammlung (3 Jahre)', false],
  [/wirtschaftsplan|hausgeld/i, 'Wirtschaftsplan und Hausgeld', false], [/mietvertrag/i, 'Mietvertrag', false], [/kaufvertrag|kv_/i, 'Kaufvertrag', false],
  [/bauzeichnung|baugenehmigung|bauschein/i, 'Baugenehmigung und Bauzeichnungen', false], [/b-?plan|bebauungsplan/i, 'Bebauungsplan-Auszug', false],
  [/rechnung|modernis/i, 'Modernisierung', false], [/\.(jpe?g|png|heic|webp)$/i, 'Foto', false]
];
export function erkenneDokument(name, objektIds = []) {
  const treffer = DOKARTEN.find(([re]) => re.test(name));
  const objektId = objektIds.find((id) => name.toUpperCase().includes(id.toUpperCase())) || null;
  return { typ: treffer ? treffer[1] : 'Objektunterlage', sensibel: treffer ? treffer[2] : false, erkannt: !!treffer, objektId };
}

// A3 · Wöchentlicher Eigentümerbericht
export function eigentuemerbericht(s, o, h) {
  const fb = (s.besichtigungsProtokolle || []).filter((p) => p.objektId === o.id && tageZwischen(p.datum, h) <= 7);
  const stimmen = fb.flatMap((p) => p.personen.filter((x) => x.da && x.notiz).map((x) => `„${x.notiz}“`)).slice(0, 3);
  const termine = s.events.filter((e) => e.objektId === o.id && e.tag > h && e.tag <= addTage(h, 7) && e.status !== 'abgesagt');
  const offen = unterlagenAmpel(o, h).zeilen.filter((z) => z.farbe !== 'gruen' && z.quelle === 'Eigentümer').map((z) => z.name);
  const z = [
    `Wochenbericht ${o.titel} (${o.id}), Stand ${new Date(h + 'T12:00').toLocaleDateString('de-DE')}`,
    '',
    `Seit Vermarktungsstart: ${o.views} Aufrufe, ${o.anfragen} Anfragen, ${o.besichtigungen} Besichtigungen.`,
    fb.length ? `Diese Woche ${fb.reduce((a, p) => a + p.personen.filter((x) => x.da).length, 0)} Besucher bei ${fb.length} Besichtigung(en).` : 'Diese Woche keine Besichtigung.',
    stimmen.length ? 'Rückmeldungen: ' + stimmen.join(' ') : '',
    termine.length ? 'Nächste Termine: ' + termine.map((e) => `${new Date(e.tag + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })} ${e.start} ${e.titel}`).join('; ') + '.' : '',
    offen.length ? 'Von Ihnen brauche ich noch: ' + offen.join(', ') + '.' : '',
    '',
    'Bei Fragen rufen Sie mich gern an.',
    'Viele Grüße, Nele'
  ];
  return z.filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i > 0)).join('\n');
}

// A10 · Morgenbriefing: fünf Zeilen, das Wichtigste zuerst
export function morgenbriefing(s, h, { wetter } = {}) {
  const termine = s.events.filter((e) => e.tag === h && e.status !== 'abgesagt').sort((a, b) => a.start.localeCompare(b.start));
  const faellig = s.tasks.filter((t) => !t.erledigt && t.faellig <= h);
  const warten = s.threads.filter((th) => { const l = th.nachrichten.filter((n) => n.dir !== 'sys').at(-1); return l?.dir === 'in'; });
  const fristen = alleFristen(s, h).filter((f) => ['überfällig', 'dringend'].includes(f.stufe));
  const entw = (s.entwuerfe || []).filter((e) => e.status === 'offen').length;
  const wichtig = fristen[0] ? `Frist: ${fristen[0].titel} (${fristen[0].o.id}) ${fristen[0].tage < 0 ? 'überfällig' : fristen[0].tage === 0 ? 'heute' : 'in ' + fristen[0].tage + ' Tagen'}` : faellig[0] ? `Zuerst: ${faellig[0].titel}` : 'Keine dringenden Fristen.';
  return [
    `Moin Nele! ${wichtig}.`,
    termine.length ? `${termine.length} Termin(e): ${termine.map((e) => e.start + ' ' + e.titel).join(', ')}.` : 'Heute keine Termine.',
    wetter ? `Wetter: ${wetter}.` : 'Wetter: siehe Übersicht.',
    `${warten.length} warten auf Antwort${warten.length ? ', zuerst ' + (s.contacts.find((c) => c.id === warten[0].contactId)?.name || warten[0].nummer) : ''}.`,
    `${faellig.length} Aufgaben fällig, ${entw} Entwürfe zur Freigabe.`
  ];
}

export { addTage, eur, vorname };
