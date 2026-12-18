import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addTage } from '../src/seed.js';
import { neueAufnahme, flaecheAusRaeumen, energieText, schrittFertig, fehlendeAngaben, aufnahmeZuObjekt, standardaufgaben, unterlagenListe, zusammenfassung, STANDARDAUFGABEN } from '../src/lib/aufnahme.js';

const H = '2026-12-18';
const mit = (fn) => { const a = neueAufnahme({ id: 'au1', heute: H }); fn(a); return a; };

test('neueAufnahme: leer bzw. vorbelegt aus einem bestehenden Objekt', () => {
  const a = neueAufnahme({ id: 'au1', heute: H });
  assert.equal(a.objektId, null);
  assert.equal(a.eckdaten.art, 'Einfamilienhaus');
  const b = neueAufnahme({ id: 'au2', heute: H, objekt: { id: 'NI-1047', titel: 'DHH', art: 'Doppelhaushälfte', ort: 'Rendsburg', adresse: '[Straße Hausnr.], 24768 Rendsburg', wf: 124, baujahr: 1998 } });
  assert.equal(b.objektId, 'NI-1047');
  assert.equal(b.eckdaten.plz, '24768');
  assert.equal(b.eckdaten.strasse, '', 'Platzhalter nicht übernehmen');
  assert.equal(b.eckdaten.wf, 124);
});

test('flaecheAusRaeumen: Balkon halb, Keller nicht, Komma erlaubt', () => {
  assert.equal(flaecheAusRaeumen([{ name: 'Wohnzimmer', flaeche: '30,5' }, { name: 'Küche', flaeche: 12 }, { name: 'Balkon', flaeche: 8 }, { name: 'Keller', flaeche: 40 }, { name: 'Bad', flaeche: '' }]), 47);
});

test('energieText', () => {
  assert.equal(energieText({ ausweis: 'Bedarfsausweis', kennwert: '112.5', traeger: 'Gas', heizungJahr: 2019 }), 'Bedarfsausweis liegt vor, 112,5 kWh/(m²·a), Gas, Heizung 2019');
  assert.equal(energieText({ ausweis: 'keiner vorhanden' }), 'fehlt');
  assert.equal(energieText({}), 'unbekannt');
});

test('schrittFertig und fehlendeAngaben', () => {
  const a = mit((x) => { x.eckdaten.titel = 'Haus am Wald'; x.eckdaten.ort = 'Nortorf'; x.eckdaten.baujahr = 19; x.zustand.modernisierungen.push({ bereich: 'Dach', jahr: '3010' }); });
  assert.equal(schrittFertig(a, 'eckdaten'), true);
  assert.equal(schrittFertig(a, 'raeume'), false);
  assert.deepEqual(fehlendeAngaben(a), ['Baujahr prüfen', 'Jahr bei Dach prüfen']);
  const leer = neueAufnahme({ id: 'x', heute: H });
  assert.deepEqual(fehlendeAngaben(leer), ['Titel', 'Ort']);
});

test('aufnahmeZuObjekt: neues Objekt mit Räumen, Modernisierungen, Energie und Unterlagen', () => {
  const a = mit((x) => {
    Object.assign(x.eckdaten, { titel: 'Haus am Wald', ort: 'Nortorf', plz: '24589', strasse: 'Waldweg 3', baujahr: '1978', grund: '650', eigentuemer: 'c3' });
    x.raeume.push({ name: 'Wohnzimmer', flaeche: 35 }, { name: 'Schlafzimmer', flaeche: 15 }, { name: 'Kinderzimmer', flaeche: 12 }, { name: 'Terrasse', flaeche: 20 });
    x.zustand = { gesamt: 'gepflegt', modernisierungen: [{ bereich: 'Fenster', jahr: '2008' }, { bereich: 'Heizung', jahr: '2019', notiz: 'Gas-Brennwert' }] };
    x.energie = { ausweis: 'Verbrauchsausweis', kennwert: '130', traeger: 'Gas' };
    x.besonderheiten = { liste: ['Garage', 'vermietet'], text: 'Teich im Garten' };
    x.unterlagen = { Grundbuchauszug: 'vor', Energieausweis: 'eigentuemer', Flurkarte: 'fehlt' };
    x.notiz = 'Eigentümer will bis Sommer verkaufen.';
    x.fotos = ['f1', 'f2'];
  });
  const o = aufnahmeZuObjekt(a, { id: 'NI-1050', heute: H });
  assert.equal(o.id, 'NI-1050');
  assert.equal(o.adresse, 'Waldweg 3, 24589 Nortorf');
  assert.equal(o.status, 'Akquise');
  assert.equal(o.wf, 72, 'aus Räumen: 35+15+12+10');
  assert.equal(o.zimmer, 3, 'Räume mit „zimmer“ im Namen');
  assert.equal(o.baujahr, 1978);
  assert.equal(o.provision, '', 'keine Provision erfinden');
  assert.equal(o.energie, 'Verbrauchsausweis liegt vor, 130 kWh/(m²·a), Gas');
  assert.deepEqual(o.modernisierungen.map((m) => m.bereich), ['Heizung', 'Fenster']);
  assert.equal(o.unterlagen.Grundbuchauszug.status, 'liegt vor');
  assert.equal(o.unterlagen.Energieausweis.status, 'angefordert');
  assert.equal(o.unterlagen.Flurkarte.status, 'fehlt');
  assert.match(o.notizen, /Teich im Garten/);
  assert.match(o.notizen, /bis Sommer/);
  assert.match(o.beschreibung, /vermietet/);
  assert.deepEqual(o.beteiligte, [{ ref: 'c3', rolle: 'Eigentümer', rechte: '', kanal: '' }]);
  assert.equal(o.aufnahme.fotos, 2);
});

test('aufnahmeZuObjekt: bestehendes Objekt wird ergänzt, nicht überschrieben', () => {
  const alt = { id: 'NI-1047', titel: 'Doppelhaushälfte', ort: 'Rendsburg', adresse: 'Alt 1, 24768 Rendsburg', art: 'Doppelhaushälfte', wf: 124, zimmer: 4, grund: 410, baujahr: 1998, preis: 0, provision: '3,57 % inkl. USt', energie: 'unbekannt', beteiligte: [{ ref: 'c3', rolle: 'Eigentümer' }], unterlagen: { Grundbuchauszug: { status: 'liegt vor' } }, notizen: 'Alt' };
  const a = neueAufnahme({ id: 'au', heute: H, objekt: alt });
  a.eckdaten.wf = '';
  a.unterlagen = { Grundbuchauszug: 'fehlt' };
  a.eckdaten.eigentuemer = 'c3';
  const o = aufnahmeZuObjekt(a, { bestehend: alt, heute: H });
  assert.equal(o.wf, 124, 'leeres Feld überschreibt nichts');
  assert.equal(o.provision, '3,57 % inkl. USt');
  assert.equal(o.unterlagen.Grundbuchauszug.status, 'liegt vor', 'vorliegende Unterlage bleibt');
  assert.equal(o.beteiligte.length, 1);
  assert.equal(alt.aufnahme, undefined, 'Original unverändert');
});

test('standardaufgaben: zehn für eine Wohnung, Teilungserklärung nur bei ETW, nichts doppelt', () => {
  let n = 0;
  const opt = { heute: H, addTage, uid: (p) => p + n++, jetzt: '18.12. 10:00', fotoPartnerId: 'c15', contactId: 'c3' };
  const etw = standardaufgaben({ id: 'NI-2', art: 'Etagenwohnung' }, opt);
  assert.equal(etw.length, 10);
  assert.ok(etw.some((t) => /Teilungserklärung/.test(t.titel)));
  const efh = standardaufgaben({ id: 'NI-3', art: 'Einfamilienhaus' }, opt);
  assert.equal(efh.length, 9);
  assert.ok(!efh.some((t) => /Teilungserklärung/.test(t.titel)));
  assert.equal(efh.find((t) => /Fastline/.test(t.titel)).contactId, 'c15');
  assert.equal(efh.find((t) => /Grundbuch/.test(t.titel)).contactId, 'c3');
  assert.equal(efh[0].titel, 'Maklerauftrag unterschreiben lassen NI-3', 'früheste zuerst');
  assert.ok(efh.every((t) => t.quelle === 'Objektaufnahme' && !t.erledigt && t.objektId === 'NI-3'));
  const gr = standardaufgaben({ id: 'NI-4', art: 'Grundstück' }, opt);
  assert.ok(!gr.some((t) => /Energieausweis/.test(t.titel)));
  assert.ok(gr.some((t) => /Bebauungsplan/.test(t.titel)));
  // Unterlage liegt schon vor → entfällt; vorhandene Aufgabe → nicht doppelt
  const mitU = standardaufgaben({ id: 'NI-3', art: 'Einfamilienhaus', unterlagen: { Energieausweis: { status: 'liegt vor' } } }, { ...opt, vorhandene: efh.slice(0, 2) });
  assert.equal(mitU.length, 9 - 1 - 2);
  assert.ok(STANDARDAUFGABEN.length >= 10);
});

test('unterlagenListe folgt der Objektart; zusammenfassung', () => {
  const a = mit((x) => { x.eckdaten.art = 'Etagenwohnung'; x.eckdaten.ort = 'Kiel'; x.fotos = ['f']; });
  assert.ok(unterlagenListe(a).some((u) => u.name === 'Teilungserklärung'));
  a.besonderheiten.liste.push('vermietet');
  assert.ok(unterlagenListe(a).some((u) => u.name === 'Mietvertrag'));
  assert.ok(zusammenfassung(a).some((z) => /^1 Foto verschlüsselt/.test(z)));
});
