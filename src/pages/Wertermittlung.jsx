import { useMemo, useState, useCallback, useEffect } from 'react';
import { useStore, uid, jetzt } from '../store.jsx';
import { Btn, Field, Input, Select, Area, Check, Modal, Tabs, Seg, Tag, eur, num } from '../ui.jsx';
import { bewerten, sensitivitaet, residualwert, NHK, GEBAEUDETEILE, MODERNISIERUNG, modGrad, QUELLEN, restnutzungsdauer } from '../lib/wert.js';
import { brwRaster } from '../lib/markt.js';
import { Bruecke, Histogramm, Tornado, Linie, rampe } from '../charts.jsx';
import { infrastruktur, naechsteJeArt, lagePunkte, gehMinuten, preisflaeche, distanzM, DANORD_BORIS } from '../lib/geo.js';
import Karte from './Karte.jsx';
import { AnfrageHinweis } from './AnfrageHinweis.jsx';

const rund = (v) => Math.round(v / 1000) * 1000;
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 65);
const ART = { Einfamilienhaus: ['efh', '1.01'], Doppelhaushälfte: ['dhh', '2.01'], Reihenendhaus: ['dhh', '2.01'], Reihenmittelhaus: ['rmh', '3.01'] };
const REGION = (ort) => (ort === 'Eckernförde' ? 'Eckernförde' : ort === 'Rendsburg' ? 'Rendsburg' : ort === 'Gettorf' ? 'Ost' : 'Nord');
const STAND_TEXT = ['', 'einfach', 'mäßig', 'mittel', 'gehoben', 'stark gehoben'];
const SZENARIO = [['dach', 'Dach neu mit Dämmung', 4, 38000], ['fassade', 'Fassade dämmen (WDVS)', 4, 42000], ['fenster', 'Fenster dreifach', 2, 19000], ['heizung', 'Wärmepumpe', 2, 29000], ['bad', 'Bad modernisieren', 2, 21000], ['leitungen', 'Leitungen erneuern', 2, 14000], ['innenausbau', 'Böden und Türen', 2, 24000]];

// Raster für Gebiete außerhalb des Musterrasters: glatter Verlauf um den Bodenrichtwert (Muster)
function rasterUm(z, basis) {
  const out = [];
  for (let i = 0; i < 16; i++) for (let j = 0; j < 22; j++) {
    const lat = z.lat - 0.028 + i * 0.0035, lng = z.lng - 0.075 + j * 0.0068;
    const d = Math.hypot((lat - z.lat) * 111, (lng - z.lng) * 65);
    const v = basis * (1.12 - 0.05 * d + 0.08 * Math.sin(lat * 900) * Math.cos(lng * 500));
    out.push({ lat, lng, dlat: 0.0035, dlng: 0.0068, v: Math.max(40, Math.round(v / 5) * 5) });
  }
  return out;
}
function imMusterraster(z) { return z.lat > 54.27 && z.lat < 54.33 && z.lng > 9.58 && z.lng < 9.74; }

export default function Wertermittlung() {
  const { s, upd, toast, go, route, log } = useStore();
  const ids = Object.keys(s.bewertungen);
  const id = route.id && s.bewertungen[route.id] ? route.id : ids[0];
  const o = s.bewertungen[id];
  const [neu, setNeu] = useState(false);

  const anlegen = (objId) => {
    const ob = s.objects.find((x) => x.id === objId);
    if (!ob) return;
    if (ob.art === 'Grundstück') {
      upd((n) => { n.bewertungen[objId] = { typ: 'residual', id: objId, titel: ob.titel + ' ' + ob.ort, region: REGION(ob.ort), lat: ob.lat, lng: ob.lng, grundstueck: ob.grund, gfz: 0.4, wfFaktor: 1.1, verkaufspreis: 4300, baukosten: 2750, nebenkosten: 15, finanzierung: 3, gewinn: 10, erwerbsneben: 7, brw: 200, stichtag: new Date().toISOString().slice(0, 10), versionen: [], begruendung: '' }; });
    } else {
      const [ga, nhk] = ART[ob.art] || ['efh', '1.01'];
      const region = REGION(ob.ort);
      upd((n) => {
        const m = n.markt;
        const cell = imMusterraster(ob) ? brwRaster().reduce((a, c) => (km(c, ob) < km(a, ob) ? c : a)) : null;
        n.bewertungen[objId] = {
          typ: 'haus', id: objId, titel: ob.titel + ' ' + ob.ort, region, lat: ob.lat, lng: ob.lng, gebaeudeart: ga, nhkTyp: nhk, baujahr: ob.baujahr, wohnflaeche: ob.wf, bgf: Math.round(ob.wf * 1.65), grundstueck: ob.grund,
          brw: cell ? cell.v : ob.ort === 'Eckernförde' ? 260 : 160, brwQuelle: 'Musterwert, bitte in BORIS-SH (DANord) prüfen', brwZuschlag: 0, wohnlage: 'mittel', keller: 'voll', garage: 0,
          stufen: Object.fromEntries(GEBAEUDETEILE.map(([k]) => [k, 3])), mod: Object.fromEntries(MODERNISIERUNG.map(([k]) => [k, 0])), modPunkte: 0,
          miete: m.mieten[region] || 9.5, mieteQuelle: `Angebotsmieten ${region} 2024 (GMB)`, liegenschaftszins: 2.0, swfLage: 1, swfManuell: '', gewichtung: { vgl: 60, sach: 30, ertrag: 10 }, bog: [],
          stichtag: new Date().toISOString().slice(0, 10), versionen: [], begruendung: ''
        };
      });
    }
    log(`Wertermittlung für ${objId} angelegt`, ['wertermittlung', objId]);
    setNeu(false); go('wertermittlung', objId);
  };

  const ohne = s.objects.filter((x) => !s.bewertungen[x.id]);

  return (
    <div className="page">
      <div className="whead">
        <div className="grow">
          <div className="eyebrow">Wertermittlung · Marktwerteinschätzung nach ImmoWertV 2021</div>
          <h1>{o ? o.titel : 'Wertermittlung'}</h1>
          {o && <div className="chips">
            <span>{id}</span>
            {o.typ === 'residual' ? <><span>Baugrundstück</span><span>{num(o.grundstueck)} m² Grund</span><span>GFZ {num(o.gfz, 2)}</span></> : <><span>{{ efh: 'Einfamilienhaus', zfh: 'Zweifamilienhaus', dhh: 'Doppelhaus/REH', rmh: 'Reihenmittelhaus' }[o.gebaeudeart]}</span><span>{num(o.wohnflaeche)} m² Wohnfläche</span><span>{num(o.grundstueck)} m² Grund</span><span>Baujahr {o.baujahr}</span></>}
            <span>Lagebezirk {o.region}</span>
          </div>}
        </div>
        <div className="row wrap noprint">
          <Select style={{ width: 280 }} value={id} onChange={(v) => go('wertermittlung', v)} options={ids.map((k) => [k, k + ' · ' + s.bewertungen[k].titel])} aria-label="Bewertung wählen" />
          <Btn p onClick={() => setNeu(true)}>+ Neue Bewertung</Btn>
        </div>
      </div>
      {o?.ausAnfrage && <AnfrageHinweis o={o} />}
      {o?.typ === 'residual' ? <Residual id={id} o={o} /> : o ? <Haus id={id} o={o} /> : <div className="empty">Noch keine Bewertung.</div>}
      {neu && (
        <Modal title="Neue Bewertung" onClose={() => setNeu(false)}>
          <p className="muted" style={{ margin: 0 }}>Die Daten kommen aus dem Objekt; Bodenrichtwert, Miete und Richtwert aus den Marktdaten. Danach prüfst und ergänzt du sie.</p>
          <div className="list card flat pad0">
            {ohne.map((x) => (
              <div key={x.id} className="li" onClick={() => x.art !== 'Etagenwohnung' && anlegen(x.id)} style={x.art === 'Etagenwohnung' ? { opacity: 0.5, cursor: 'default' } : null}>
                <div className="grow"><div className="t">{x.id} · {x.titel}</div><div className="small muted">{x.art}, {x.ort}{x.wf ? `, ${x.wf} m²` : ''}{x.grund ? `, Grund ${x.grund} m²` : ''}</div></div>
                {x.art === 'Etagenwohnung' ? <Tag c="grau">ETW: Vergleichsfaktor folgt</Tag> : x.art === 'Grundstück' ? <Tag>Residualwert</Tag> : <Tag>3 Verfahren</Tag>}
              </div>
            ))}
            {!ohne.length && <div className="empty">Alle Objekte haben schon eine Bewertung.</div>}
          </div>
        </Modal>
      )}
    </div>
  );
}

function Haus({ id, o }) {
  const { s, upd, toast, log, go } = useStore();
  const m = s.markt;
  const [tab, setTab] = useState('herleitung');
  const [radius, setRadius] = useState(5);
  const [verfahren, setVerfahren] = useState('vgl');
  const set = (k) => (v) => upd((n) => { n.bewertungen[id][k] = v; });
  const updO = (fn) => upd((n) => fn(n.bewertungen[id]));

  const comps = useMemo(() => s.vergleiche.map((c) => ({ ...c, dist: km(c, o), ausserhalb: km(c, o) > radius })), [s.vergleiche, o.lat, o.lng, radius]);
  const imRadius = comps.filter((c) => !c.ausserhalb);
  const r = useMemo(() => bewerten(o, imRadius, m), [o, imRadius, m]);
  const sens = useMemo(() => (tab === 'sens' ? sensitivitaet(o, imRadius, m) : []), [tab, o, imRadius, m]);

  const bruecke = [
    { label: 'Bodenwert', wert: r.sach.bw, hinweis: `${num(o.grundstueck)} m² × ${num(o.brw)} €/m² Bodenrichtwert${o.brwZuschlag ? ` ${o.brwZuschlag > 0 ? '+' : ''}${o.brwZuschlag} % Lage` : ''}` },
    { label: 'Gebäude nach Alterswertminderung', wert: r.sach.gebaeude, hinweis: 'Normalherstellungskosten 2010 × Baupreisindex, abzüglich Alterswertminderung' },
    { label: 'Außenanlagen und Garage', wert: r.sach.aussen + (o.garage || 0) },
    { label: 'Vorläufiger Sachwert', wert: r.sach.vor, summe: true },
    { label: `Marktanpassung (Sachwertfaktor ${num(r.sach.swf, 2)})`, wert: r.sach.wert - r.sach.vor },
    { label: 'Sachwert', wert: r.sach.wert, summe: true },
    { label: `Gewichtung mit Vergleichs- und Ertragswert`, wert: r.vorlaeufig - r.sach.wert, hinweis: `${o.gewichtung.vgl} % Vergleichswert, ${o.gewichtung.sach} % Sachwert, ${o.gewichtung.ertrag} % Ertragswert` },
    ...(r.bog.length ? [{ label: 'Rechte, Lasten, Mängel', wert: r.bogSumme, hinweis: r.bog.map((b) => b.label).join(', ') }] : []),
    { label: 'Marktwert (gerundet)', wert: r.verkehrswert, summe: true }
  ];

  const speichern = () => { updO((b) => { b.versionen.unshift({ t: jetzt(), wert: r.verkehrswert, von: r.von, bis: r.bis }); }); log(`Wertermittlung ${id} gespeichert: ${eur(r.verkehrswert)}`, ['wertermittlung', id]); toast('Fassung gespeichert'); };
  const insObjekt = () => { upd((n) => { const ob = n.objects.find((x) => x.id === id); if (ob) { ob.wert = { wert: r.verkehrswert, von: r.von, bis: r.bis, datum: jetzt() }; if (!ob.preis) ob.preisVorschlag = Math.round(r.verkehrswert * 1.04 / 1000) * 1000; } }); toast('Wert und Angebotspreis-Vorschlag ins Objekt übernommen', { label: 'Objekt öffnen', fn: () => go('objekte', id) }); };
  const anzahlVgl = (r.vp.drin || []).length;
  const verfahrenListe = [
    { k: 'vgl', label: 'Vergleichswert', wert: rund(r.vglWert), gewicht: o.gewichtung.vgl, basis: anzahlVgl >= 3 ? `Richtwert ${o.region} und ${anzahlVgl} Kaufpreise` : `Richtwert ${o.region}` },
    { k: 'sach', label: 'Sachwert', wert: rund(r.sach.wert), gewicht: o.gewichtung.sach, basis: `NHK 2010, Sachwertfaktor ${num(r.sach.swf, 2)}` },
    { k: 'ertrag', label: 'Ertragswert', wert: rund(r.ertrag.wert), gewicht: o.gewichtung.ertrag, basis: `${num(o.miete, 2)} €/m² Miete, ${num(o.liegenschaftszins, 1)} % Zins` }
  ];
  const zuVerfahren = (k) => { setVerfahren(k); setTab('herleitung'); setTimeout(() => document.getElementById('verfahren-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); };
  const letzte = o.versionen?.[0];

  return (
    <div className="wgrid">
      <Eingaben id={id} o={o} set={set} updO={updO} m={m} r={r} />
      <div className="col" style={{ gap: 16 }}>
        <div className="card wres">
          <div className="wres-top">
            <div>
              <div className="eyebrow">Marktwert zum {new Date(o.stichtag + 'T12:00').toLocaleDateString('de-DE')}</div>
              <div className="wbig">{eur(r.verkehrswert)}</div>
              <div className="wsub">
                <span>Spanne <b>{eur(r.von)} – {eur(r.bis)}</b></span>
                <span><b>{num(r.ppm)} €/m²</b> Wohnfläche</span>
                {letzte && <span className="muted">Letzte Fassung {eur(letzte.wert)} ({letzte.t})</span>}
              </div>
              <div className="datenlage">
                <Quelle art={anzahlVgl >= 5 ? 'gut' : anzahlVgl >= 3 ? 'mittel' : 'schwach'}>{anzahlVgl} Vergleichspreise im Mittel</Quelle>
                <Quelle art={r.streuung <= 0.1 ? 'gut' : r.streuung <= 0.2 ? 'mittel' : 'schwach'}>Verfahren liegen {num(r.streuung * 100)} % auseinander</Quelle>
                <Quelle art="amtlich">Richtwerte und Index: GMB 2024</Quelle>
                <Quelle art="muster">Vergleichspreise: Musterdaten</Quelle>
              </div>
            </div>
            <div className="row wrap noprint" style={{ gap: 8 }}>
              <Btn onClick={speichern}>Fassung speichern</Btn>
              <Btn onClick={insObjekt}>Ins Objekt übernehmen</Btn>
              <Btn p onClick={() => setTab('bericht')}>Bericht erstellen</Btn>
            </div>
          </div>
          <Zusammensetzung verfahren={verfahrenListe} r={r} zuVerfahren={zuVerfahren} />
          <div className="vkarten">
            {verfahrenListe.map((v) => (
              <button key={v.k} className="vkarte" onClick={() => zuVerfahren(v.k)}>
                <span className="vk-l">{v.label}<em>{v.gewicht} %</em></span>
                <b>{eur(v.wert)}</b>
                <span className={'vk-d ' + (v.wert >= r.verkehrswert ? 'pos' : 'neg')}>{v.wert >= r.verkehrswert ? '+' : '−'}{num(Math.abs(v.wert / r.verkehrswert - 1) * 100)} % zum Marktwert</span>
                <span className="vk-b">{v.basis}</span>
                <span className="vk-link">Herleitung ansehen</span>
              </button>
            ))}
          </div>
          {r.hinweise.length > 0 && <div className="col" style={{ gap: 6, marginTop: 12 }}>{r.hinweise.map((h, i) => <div key={i} className={'note' + (h.stufe === 'warn' ? ' warn' : '')}>{h.text}</div>)}</div>}
        </div>
        <Tabs value={tab} onChange={setTab} tabs={[['herleitung', 'Herleitung'], ['karte', 'Lage und Karte'], ['vergleiche', `Vergleichspreise (${imRadius.filter((c) => c.aktiv !== false).length})`], ['sens', 'Szenarien'], ['markt', 'Marktdaten'], ['bericht', 'Bericht']]} />
        {tab === 'herleitung' && (
          <>
            <div className="card">
              <div className="cardhead"><h2>Wertbrücke: vom Boden zum Marktwert</h2><span className="legend-inline"><i style={{ background: '#008FA3' }} />erhöht<i style={{ background: '#C0662B' }} />senkt<i style={{ background: '#1D1D1B' }} />Zwischensumme</span></div>
              <Bruecke teile={bruecke} />
            </div>
            <div className="card" id="verfahren-detail">
              <div className="cardhead"><h2>Die drei Verfahren im Einzelnen</h2>
                <Seg value={verfahren} onChange={setVerfahren} options={[['vgl', 'Vergleichswert'], ['sach', 'Sachwert'], ['ertrag', 'Ertragswert']]} /></div>
              <div className="vsumme">{verfahrenListe.filter((v) => v.k === verfahren).map((v) => <span key={v.k}><b>{v.label}: {eur(v.wert)}</b> · {v.basis}</span>)}</div>
              {verfahren === 'vgl' && <><h3 className="sub">a) Über den Immobilienrichtwert</h3><Schritte schritte={r.vf.schritte} />
                <h3 className="sub">b) Über {anzahlVgl} Vergleichskaufpreise im Umkreis von {radius} km</h3>
                {anzahlVgl ? <Schritte schritte={[{ label: `Mittel der angepassten Preise (Median ${num(r.vp.median)} €/m², Streuung ±${num(r.vp.std)} €/m²)`, wert: r.vp.ppm, einheit: '€/m²', quelle: 'Vergleichsobjekte, zeitlich indexiert und nach Merkmalen angepasst', formel: 'Preis/m² × Index Stichtag/Index Kaufjahr × Koeffizienten Wohnfläche, Baujahr, Lage; Ausreißer über ±30 % vom Median nicht im Mittel' }, { label: `× ${o.wohnflaeche} m² Wohnfläche`, wert: r.vp.wert, einheit: '€', summe: true }]} /> : <p className="muted">Keine Vergleichspreise im Radius.</p>}
                <h3 className="sub">Ergebnis</h3>
                <Schritte schritte={[{ label: anzahlVgl >= 3 ? 'Vergleichswert = Mittel aus a) und b)' : 'Vergleichswert = a), weil weniger als 3 Kaufpreise', wert: r.vglWert, einheit: '€', summe: true }]} /></>}
              {verfahren === 'sach' && <Schritte schritte={r.sach.schritte} />}
              {verfahren === 'ertrag' && <Schritte schritte={r.ertrag.schritte} />}
            </div>
            <div className="card">
              <h2>Gewichtung und besondere Merkmale</h2>
              <Schritte schritte={[
                { label: `Vergleichswert × ${o.gewichtung.vgl} %`, wert: r.vglWert * o.gewichtung.vgl / 100, einheit: '€' },
                { label: `Sachwert × ${o.gewichtung.sach} %`, wert: r.sach.wert * o.gewichtung.sach / 100, einheit: '€' },
                { label: `Ertragswert × ${o.gewichtung.ertrag} %`, wert: r.ertrag.wert * o.gewichtung.ertrag / 100, einheit: '€' },
                { label: 'Vorläufiger Marktwert', wert: r.vorlaeufig, einheit: '€', summe: true, quelle: QUELLEN.immowertv + ' § 6 Abs. 4', formel: 'Bei Ein- und Zweifamilienhäusern führt am Markt der Vergleich; der Sachwert stützt, der Ertragswert plausibilisiert.' },
                ...r.bog.map((b) => ({ label: '− ' + b.label, wert: b.wert, einheit: '€', formel: b.formel, quelle: QUELLEN.immowertv + ' § 8 Abs. 3' })),
                { label: 'Marktwert, auf 1.000 € gerundet', wert: r.verkehrswert, einheit: '€', summe: true }
              ]} />
            </div>
            <Begruendung id={id} o={o} r={r} radius={radius} />
          </>
        )}
        {tab === 'karte' && <KarteTab o={o} comps={comps} radius={radius} setRadius={setRadius} upd={upd} r={r} />}
        {tab === 'vergleiche' && <VergleichTab o={o} comps={comps} r={r} radius={radius} setRadius={setRadius} />}
        {tab === 'sens' && <SensTab o={o} m={m} imRadius={imRadius} r={r} sens={sens} />}
        {tab === 'markt' && <MarktTab />}
        {tab === 'bericht' && <Bericht o={o} r={r} radius={radius} />}
      </div>
    </div>
  );
}

const QUELL_TEXT = { amtlich: 'amtlich', live: 'live', muster: 'Muster', eingabe: 'Eingabe', gut: 'gut', mittel: 'mittel', schwach: 'schwach' };
export function Quelle({ art, children, title }) {
  return <span className={'quelle q-' + art} title={title}><i>{QUELL_TEXT[art]}</i>{children}</span>;
}

function wertText(st) {
  if (st.einheit === '€') return eur(st.wert);
  if (st.einheit === '€/Jahr') return eur(st.wert) + ' / Jahr';
  if (st.einheit === 'Faktor' || st.einheit === '') return num(st.wert, 3);
  if (st.einheit === '€/m²') return num(st.wert) + ' €/m²';
  return num(st.wert) + ' ' + st.einheit;
}

function Schritte({ schritte }) {
  const [auf, setAuf] = useState(null);
  return (
    <div className="steps">
      {schritte.map((st, i) => (
        <div key={i} className={'step' + (st.summe ? ' sum' : '') + (auf === i ? ' open' : '')}>
          <span className="st-l">{st.label}</span>
          <span className="st-v">{wertText(st)}</span>
          {(st.quelle || st.formel) ? <button className="why noprint" onClick={() => setAuf(auf === i ? null : i)} aria-expanded={auf === i}>{auf === i ? 'schließen' : 'Woher?'}</button> : <span />}
          {auf === i && <div className="why-box">{st.formel && <div><b>Rechnung</b>{st.formel}</div>}{st.quelle && <div><b>Quelle</b>{st.quelle}</div>}</div>}
        </div>
      ))}
    </div>
  );
}

function Sektion({ k, t, children, rechts, auf, setAuf }) {
  return (
    <div className={'sek' + (auf[k] ? ' auf' : '')}>
      <button className="sek-h" onClick={() => setAuf((a) => ({ ...a, [k]: !a[k] }))} aria-expanded={!!auf[k]}><b>{t}</b><span className="sek-v">{rechts}<span className="chev">›</span></span></button>
      {auf[k] && <div className="sek-b">{children}</div>}
    </div>
  );
}

function Eingaben({ id, o, set, updO, m, r }) {
  const [auf, setAuf] = useState({ objekt: true, standard: false, mod: false, boden: true, ertrag: false, markt: false, gew: false, bog: false });
  const setMod = (k, v) => updO((b) => { b.mod[k] = v; b.modPunkte = Math.min(20, Object.values(b.mod).reduce((a, x) => a + Number(x || 0), 0)); });
  const [bogNeu, setBogNeu] = useState(null);
  return (
    <div className="col noprint ein" style={{ gap: 8 }}>
      <div className="ein-titel"><b>Eingaben</b><span className="tiny muted">Änderungen rechnen sofort neu</span></div>
      <Sektion auf={auf} setAuf={setAuf} k="objekt" t="Objekt" rechts={`${o.wohnflaeche} m², Bj. ${o.baujahr}`}>
        <div className="g2">
          <Field label="Gebäudeart"><Select value={o.gebaeudeart} onChange={set('gebaeudeart')} options={[['efh', 'Einfamilienhaus'], ['zfh', 'Zweifamilienhaus'], ['dhh', 'Doppelhaus/REH'], ['rmh', 'Reihenmittelhaus']]} /></Field>
          <Field label="Region (Richtwert)"><Select value={o.region} onChange={set('region')} options={Object.keys(m.irw)} /></Field>
          <Field label="Baujahr"><Input type="number" value={o.baujahr} onChange={set('baujahr')} /></Field>
          <Field label="Wohnfläche m²"><Input type="number" value={o.wohnflaeche} onChange={set('wohnflaeche')} /></Field>
          <Field label="BGF m²" hint="Brutto-Grundfläche, ca. 1,5–1,8 × WF"><Input type="number" value={o.bgf} onChange={set('bgf')} /></Field>
          <Field label="Grundstück m²"><Input type="number" value={o.grundstueck} onChange={set('grundstueck')} /></Field>
          <Field label="Wohnlage"><Select value={o.wohnlage} onChange={set('wohnlage')} options={['einfach', 'mittel', 'gut', 'sehr gut']} /></Field>
          <Field label="Keller"><Select value={o.keller} onChange={set('keller')} options={[['voll', 'voll'], ['teil', 'teilweise'], ['ohne', 'ohne']]} /></Field>
        </div>
        <Field label="NHK-Gebäudetyp"><Select value={o.nhkTyp} onChange={set('nhkTyp')} options={Object.entries(NHK).map(([k, v]) => [k, k + ' ' + v.label])} /></Field>
        <Field label="Garage / Nebengebäude (Zeitwert €)"><Input type="number" value={o.garage} onChange={set('garage')} /></Field>
      </Sektion>
      <Sektion auf={auf} setAuf={setAuf} k="standard" t="Ausstattungsstandard" rechts={`Stufe ${r.sach.stufe.toFixed(1)}`}>
        <p className="tiny muted" style={{ margin: 0 }}>Je Gebäudeteil die Stufe nach NHK 2010 (1 einfach bis 5 stark gehoben). Gewichtet ergibt das den Kostenkennwert.</p>
        {GEBAEUDETEILE.map(([k, l, w]) => (
          <div key={k}><div className="row sp small"><span>{l}</span><span className="muted">{Math.round(w * 100)} % · {STAND_TEXT[o.stufen[k]]}</span></div>
            <div className="sbar">{[1, 2, 3, 4, 5].map((n) => <button key={n} className={o.stufen[k] === n ? 'on' : ''} onClick={() => updO((b) => { b.stufen[k] = n; })}>{n}</button>)}</div></div>
        ))}
        <div className="small">Kostenkennwert: <b>{num(r.sach.kkw)} €/m² BGF</b> (Basis 2010)</div>
      </Sektion>
      <Sektion auf={auf} setAuf={setAuf} k="mod" t="Modernisierung" rechts={`${o.modPunkte} Punkte`}>
        <p className="tiny muted" style={{ margin: 0 }}>Punkte nach ImmoWertV Anlage 2, je Maßnahme bis zum Höchstwert; ältere Maßnahmen zählen weniger.</p>
        {MODERNISIERUNG.map(([k, l, max]) => (
          <div key={k} className="row sp small"><span className="grow">{l}</span>
            <div className="sbar" style={{ width: 130 }}>{Array.from({ length: max + 1 }, (_, n) => <button key={n} className={Number(o.mod[k] || 0) === n ? 'on' : ''} onClick={() => setMod(k, n)}>{n}</button>)}</div></div>
        ))}
        <div className="note small">{modGrad(o.modPunkte)}: Restnutzungsdauer <b>{num(r.sach.rnd)} Jahre</b>{Math.round(r.sach.rnd) > Math.max(0, m.gnd - (m.jahr - o.baujahr)) ? ` statt ${Math.max(0, m.gnd - (m.jahr - o.baujahr))} ohne Modernisierung.` : '. Bei diesem Alter verlängert Modernisierung die Restnutzungsdauer noch nicht (Anlage 2 greift erst ab einem höheren relativen Alter); sie wirkt über den Vergleichswert.'}</div>
      </Sektion>
      <Sektion auf={auf} setAuf={setAuf} k="boden" t="Bodenwert" rechts={eur(r.sach.bw)}>
        <div className="g2">
          <Field label="Bodenrichtwert €/m²"><Input type="number" value={o.brw} onChange={set('brw')} /></Field>
          <Field label="Zu-/Abschlag Lage %" hint="Wasserlage bis +50, Lärm bis −25"><Input type="number" value={o.brwZuschlag} onChange={set('brwZuschlag')} /></Field>
        </div>
        <Field label="Quelle"><Input value={o.brwQuelle} onChange={set('brwQuelle')} /></Field>
        <a className="small" href={DANORD_BORIS} target="_blank" rel="noreferrer">Amtlichen Bodenrichtwert in DANord nachschlagen</a>
      </Sektion>
      <Sektion auf={auf} setAuf={setAuf} k="ertrag" t="Ertrag" rechts={`${num(o.miete, 2)} €/m²`}>
        <div className="g2">
          <Field label="Marktmiete €/m²"><Input type="number" step="0.1" value={o.miete} onChange={set('miete')} /></Field>
          <Field label="Liegenschaftszins %"><Input type="number" step="0.1" value={o.liegenschaftszins} onChange={set('liegenschaftszins')} /></Field>
        </div>
        <Field label="Quelle der Miete"><Input value={o.mieteQuelle} onChange={set('mieteQuelle')} /></Field>
        <div className="tiny muted">Angebotsmiete {o.region} laut GMB: {num(m.mieten[o.region], 2)} €/m². Liegenschaftszinsen stehen nicht im GMB-Text, daher 2,0 % als Vorgabe.</div>
      </Sektion>
      <Sektion auf={auf} setAuf={setAuf} k="markt" t="Marktanpassung" rechts={`SWF ${num(r.sach.swf, 3)}`}>
        <Field label="Lagefaktor auf den Sachwertfaktor" hint={`Regression GMB: ${num(r.sach.swfReg, 3)} bei ${eur(r.sach.vor)} vorläufigem Sachwert`}><input className="slider" type="range" min="0.8" max="1.2" step="0.01" value={o.swfLage} onChange={(e) => set('swfLage')(Number(e.target.value))} /><span className="small">{num(o.swfLage, 2)}</span></Field>
        <Field label="Sachwertfaktor von Hand (leer = Regression)"><Input value={o.swfManuell} onChange={set('swfManuell')} placeholder="z. B. 1,05" /></Field>
      </Sektion>
      <Sektion auf={auf} setAuf={setAuf} k="gew" t="Gewichtung der Verfahren" rechts={`${o.gewichtung.vgl}/${o.gewichtung.sach}/${o.gewichtung.ertrag}`}>
        {[['vgl', 'Vergleichswert'], ['sach', 'Sachwert'], ['ertrag', 'Ertragswert']].map(([k, l]) => (
          <Field key={k} label={`${l}: ${o.gewichtung[k]} %`}><input className="slider" type="range" min="0" max="100" step="5" value={o.gewichtung[k]} onChange={(e) => updO((b) => { b.gewichtung[k] = Number(e.target.value); })} /></Field>
        ))}
        <div className="row wrap"><Btn sm onClick={() => updO((b) => { b.gewichtung = { vgl: 60, sach: 30, ertrag: 10 }; })}>Eigennutzer 60/30/10</Btn><Btn sm onClick={() => updO((b) => { b.gewichtung = { vgl: 30, sach: 10, ertrag: 60 }; })}>Kapitalanlage 30/10/60</Btn></div>
      </Sektion>
      <Sektion auf={auf} setAuf={setAuf} k="bog" t="Rechte, Lasten, Mängel" rechts={eur(r.bogSumme)}>
        {r.bog.map((b) => (
          <div key={b.id} className="row sp small"><div className="grow"><div>{b.label}</div><div className="tiny muted">{b.formel}</div></div><b className="mono">{eur(b.wert)}</b><Btn sm ghost onClick={() => updO((x) => { x.bog = x.bog.filter((y) => y.id !== b.id); })}>✕</Btn></div>
        ))}
        <div className="row wrap">
          <Btn sm onClick={() => setBogNeu({ art: 'wohnrecht', label: 'Wohnrecht Mutter', alter: 78, geschlecht: 'w', jahreswert: 7200 })}>+ Wohnrecht</Btn>
          <Btn sm onClick={() => setBogNeu({ art: 'mindermiete', label: 'Mietvertrag unter Marktmiete', differenz: 150, jahre: 5 })}>+ Mindermiete</Btn>
          <Btn sm onClick={() => setBogNeu({ art: 'instandhaltung', label: 'Instandhaltungsstau', kosten: 10000, faktor: 1 })}>+ Instandhaltungsstau</Btn>
          <Btn sm onClick={() => setBogNeu({ art: 'pauschal', label: 'Wegerecht für Nachbarn', betrag: 5000 })}>+ Sonstiges</Btn>
        </div>
      </Sektion>
      {bogNeu && (
        <Modal title="Besonderes Merkmal" onClose={() => setBogNeu(null)} footer={<><Btn onClick={() => setBogNeu(null)}>Abbrechen</Btn><Btn p onClick={() => { updO((b) => { b.bog.push({ ...bogNeu, id: uid('b') }); }); setBogNeu(null); }}>Übernehmen</Btn></>}>
          <Field label="Bezeichnung"><Input value={bogNeu.label} onChange={(v) => setBogNeu({ ...bogNeu, label: v })} /></Field>
          {bogNeu.art === 'wohnrecht' && <div className="g3"><Field label="Alter"><Input type="number" value={bogNeu.alter} onChange={(v) => setBogNeu({ ...bogNeu, alter: v })} /></Field><Field label="Geschlecht"><Select value={bogNeu.geschlecht} onChange={(v) => setBogNeu({ ...bogNeu, geschlecht: v })} options={[['w', 'weiblich'], ['m', 'männlich']]} /></Field><Field label="Jahreswert €" hint="ersparte Miete pro Jahr"><Input type="number" value={bogNeu.jahreswert} onChange={(v) => setBogNeu({ ...bogNeu, jahreswert: v })} /></Field></div>}
          {bogNeu.art === 'mindermiete' && <div className="g2"><Field label="Differenz €/Monat"><Input type="number" value={bogNeu.differenz} onChange={(v) => setBogNeu({ ...bogNeu, differenz: v })} /></Field><Field label="Restlaufzeit Jahre"><Input type="number" value={bogNeu.jahre} onChange={(v) => setBogNeu({ ...bogNeu, jahre: v })} /></Field></div>}
          {bogNeu.art === 'instandhaltung' && <div className="g2"><Field label="Kosten €"><Input type="number" value={bogNeu.kosten} onChange={(v) => setBogNeu({ ...bogNeu, kosten: v })} /></Field><Field label="Marktanpassung" hint="Käufer ziehen oft weniger als die Kosten ab"><Input type="number" step="0.1" value={bogNeu.faktor} onChange={(v) => setBogNeu({ ...bogNeu, faktor: v })} /></Field></div>}
          {bogNeu.art === 'pauschal' && <Field label="Abschlag €"><Input type="number" value={bogNeu.betrag} onChange={(v) => setBogNeu({ ...bogNeu, betrag: v })} /></Field>}
          <p className="tiny muted" style={{ margin: 0 }}>Wohnrecht: Jahreswert × Leibrenten-Barwertfaktor nach Sterbetafel und Liegenschaftszins. Mindermiete: Differenz × 12 × Barwertfaktor der Restlaufzeit.</p>
        </Modal>
      )}
    </div>
  );
}

function useInfrastruktur(punkt) {
  const [st, setSt] = useState({ laedt: true, pois: [], fehler: null, quelle: '', stand: '' });
  const [versuch, setVersuch] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    setSt((x) => ({ ...x, laedt: true, fehler: null }));
    infrastruktur(punkt, 1500, { signal: ctl.signal })
      .then((d) => setSt({ laedt: false, pois: d.pois, fehler: null, quelle: d.quelle, stand: d.stand }))
      .catch((e) => { if (e.name !== 'AbortError') setSt({ laedt: false, pois: [], fehler: e.message, quelle: '', stand: '' }); });
    return () => ctl.abort();
  }, [punkt.lat, punkt.lng, versuch]);
  return { ...st, nochmal: () => setVersuch((v) => v + 1) };
}

function KarteTab({ o, comps, radius, setRadius, upd, r }) {
  const { s: st } = useStore();
  const [ebene, setEbene] = useState('preis');
  const [zeigeInfra, setZeigeInfra] = useState(true);
  const [zeigeVgl, setZeigeVgl] = useState(true);
  const infra = useInfrastruktur(o);
  const angepasst = Object.fromEntries((r.vp.angepasst || []).map((c) => [c.id, c]));
  const preisPunkte = comps.filter((c) => !c.ausserhalb && c.aktiv !== false && angepasst[c.id]).map((c) => ({ lat: c.lat, lng: c.lng, v: (c.preis / c.wohnflaeche) * angepasst[c.id].zeit }));
  const raster = useMemo(() => {
    if (ebene === 'preis') return preisflaeche(o, preisPunkte, radius);
    if (ebene === 'brw') return imMusterraster(o) ? brwRaster() : rasterUm(o, o.brw);
    return [];
  }, [ebene, o.lat, o.lng, radius, JSON.stringify(preisPunkte)]);
  const vs = raster.map((z) => z.v); const mn = vs.length ? Math.min(...vs) : 0, mx = vs.length ? Math.max(...vs) : 0;
  const toggle = (cid) => upd((n) => { const c = n.vergleiche.find((x) => x.id === cid); c.aktiv = c.aktiv === false; });
  const klick = useCallback((lat, lng) => {
    const p = { lat, lng };
    const zelle = raster.find((z) => lat >= z.lat && lat < z.lat + z.dlat && lng >= z.lng && lng < z.lng + z.dlng);
    const naechste = infra.pois.length ? infra.pois.map((x) => ({ ...x, d: distanzM(p, x) })).sort((a, b) => a.d - b.d).slice(0, 3) : [];
    return `<b>Punkt in der Karte</b><br>${(distanzM(p, o) / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} km vom Bewertungsobjekt` +
      (zelle ? `<br>${ebene === 'preis' ? 'Kaufpreisniveau' : 'Bodenrichtwert (Muster)'}: <b>${zelle.v.toLocaleString('de-DE')} ${ebene === 'preis' ? '€/m² Wfl.' : '€/m²'}</b>` : '') +
      (naechste.length ? '<br><span style="color:#6B6B66">In der Nähe: ' + naechste.map((x) => `${x.name} (${Math.round(x.d)} m)`).join(', ') + '</span>' : '');
  }, [raster, infra.pois, o.lat, o.lng, ebene]);
  const jeArt = naechsteJeArt(infra.pois);
  const lage = lagePunkte(infra.pois);
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="card col" style={{ gap: 12 }}>
        <div className="row sp wrap">
          <Seg value={ebene} onChange={setEbene} options={[['preis', 'Kaufpreisniveau'], ['brw', 'Bodenrichtwerte (Muster)'], ['keine', 'ohne Fläche']]} />
          <div className="row wrap">
            <Check checked={zeigeVgl} onChange={setZeigeVgl}>Vergleichspreise</Check>
            <Check checked={zeigeInfra} onChange={setZeigeInfra}>Infrastruktur</Check>
            <span className="small">Radius <b>{radius} km</b></span><input type="range" min="1" max="15" value={radius} onChange={(e) => setRadius(Number(e.target.value))} aria-label="Radius" />
          </div>
        </div>
        <Karte zentrum={o} raster={raster} rasterMin={mn} rasterMax={mx} rasterEinheit={ebene === 'brw' ? '€/m² Boden' : '€/m² Wohnfläche'} rasterQuelle={ebene === 'brw' ? 'Musterwert, keine amtliche Zone' : 'aus Vergleichspreisen interpoliert'} vergleiche={zeigeVgl ? comps : []} radiusKm={radius} pois={zeigeInfra ? infra.pois.slice(0, 120) : []} onKlick={klick} onVergleich={toggle} objektLabel={o.titel} />
        <div className="row sp wrap small">
          {ebene !== 'keine' && raster.length > 0 ? <div className="legend"><span>{num(mn)}</span>{[0, 0.25, 0.5, 0.75, 1].map((t) => <i key={t} style={{ background: rampe(0.08 + t * 0.92), opacity: 0.75 }} />)}<span>{num(mx)} {ebene === 'brw' ? '€/m² Boden' : '€/m² Wohnfläche'}</span></div> : ebene === 'preis' ? <span className="muted">Für eine Preisfläche braucht es mindestens 3 Vergleichspreise im Radius.</span> : <span />}
          <span className="row wrap" style={{ gap: 6 }}>
            {ebene === 'preis' && <Quelle art="muster">Fläche aus den Vergleichspreisen</Quelle>}
            {ebene === 'brw' && <Quelle art="muster">Bodenrichtwerte nur als Muster</Quelle>}
            {infra.laedt ? <Quelle art="eingabe">Infrastruktur lädt …</Quelle> : infra.fehler ? <Quelle art="schwach">Infrastruktur nicht erreichbar</Quelle> : <Quelle art="live">Infrastruktur: OpenStreetMap, Stand {new Date(infra.stand + 'T12:00').toLocaleDateString('de-DE')}</Quelle>}
          </span>
        </div>
      </div>
      <div className="g3">
        <div className="card">
          <h2>Bodenwert</h2>
          <div className="kv"><span>Bodenrichtwert am Objekt</span><b>{num(o.brw)} €/m²</b></div>
          <div className="kv"><span>Lagezuschlag</span><b>{o.brwZuschlag > 0 ? '+' : ''}{num(o.brwZuschlag)} %</b></div>
          <div className="kv"><span>Bodenwert</span><b>{eur(r.sach.bw)}</b></div>
          <p className="tiny muted">{o.brwQuelle}</p>
          <a className="btn sm" href={DANORD_BORIS} target="_blank" rel="noreferrer">In DANord prüfen ↗</a>
          <p className="tiny muted" style={{ marginBottom: 0 }}>BORIS-SH ist kostenfrei einsehbar. Die Zonen dürfen ohne Vereinbarung mit dem Landesamt (LVermGeo SH) nicht in eine Anwendung eingebunden werden; deshalb hier nur der Link.</p>
        </div>
        <div className="card">
          <div className="cardhead"><h2>Infrastruktur</h2>{!infra.laedt && !infra.fehler && <span className="lagenote" title="Orientierung aus Entfernungen, kein amtlicher Wert">Lagepunkte {lage.punkte}/100</span>}</div>
          {infra.laedt && <p className="muted small">Lade Schulen, Kitas, Einkauf, Haltestellen und Ärzte im Umkreis von 1,5 km …</p>}
          {infra.fehler && <><p className="small">Die öffentlichen OpenStreetMap-Server sind gerade ausgelastet ({infra.fehler}).</p><button className="btn" onClick={infra.nochmal}>Erneut laden</button></>}
          {!infra.laedt && !infra.fehler && jeArt.map((a) => (
            <div key={a.key} className="kv">
              <span><span className="poi sm">{a.sym}</span> {a.label}</span>
              {a.poi ? <b title={a.poi.name}>{num(a.poi.m)} m <em>· {gehMinuten(a.poi.m)} Min.</em></b> : <b className="muted">nicht im Umkreis</b>}
            </div>
          ))}
          {!infra.laedt && !infra.fehler && <p className="tiny muted" style={{ marginBottom: 0 }}>Luftlinie zum nächsten Ort je Art; Gehzeit geschätzt (Umweg 30 %, 80 m/Min.). Quelle: OpenStreetMap-Mitwirkende, ODbL.</p>}
        </div>
        <div className="card">
          <h2>Markt im Radius</h2>
          <div className="kv"><span>Vergleichspreise im Mittel</span><b>{(r.vp.drin || []).length} von {comps.filter((c) => !c.ausserhalb).length}</b></div>
          <div className="kv"><span>Ø angepasst</span><b>{num(r.vp.ppm)} €/m²</b></div>
          <div className="kv"><span>Immobilienrichtwert {o.region}</span><b>{num(r.vf.irw.wert)} €/m²</b></div>
          <div className="kv"><span>Angebotsmiete {o.region}</span><b>{num(st.markt.mieten[o.region], 2)} €/m²</b></div>
          <p className="tiny muted" style={{ marginBottom: 0 }}>Richtwert und Mieten: Grundstücksmarktbericht 2024, Kreis Rendsburg-Eckernförde (amtlich). Ein Klick in die Karte zeigt Preisniveau und Nähe zu Einrichtungen.</p>
        </div>
      </div>
    </div>
  );
}

function VergleichTab({ o, comps, r, radius, setRadius }) {
  const { s, upd, toast } = useStore();
  const [csv, setCsv] = useState(false);
  const [neu, setNeu] = useState(null);
  const angepasst = Object.fromEntries((r.vp.angepasst || []).map((c) => [c.id, c]));
  const drinIds = new Set((r.vp.drin || []).map((c) => c.id));
  const eigene = s.objects.filter((x) => ['Notar', 'Verkauft'].includes(x.status) && x.preis && x.wf && !s.vergleiche.some((c) => c.objektId === x.id));
  const toggle = (cid) => upd((n) => { const c = n.vergleiche.find((x) => x.id === cid); c.aktiv = c.aktiv === false; });
  const ausEigenen = () => { upd((n) => { eigene.forEach((x) => n.vergleiche.push({ id: uid('k'), objektId: x.id, titel: `${x.art} ${x.ort} (${x.id})`, jahr: new Date().getFullYear(), preis: x.preis, wohnflaeche: x.wf, baujahr: x.baujahr, wohnlage: 'mittel', lat: x.lat, lng: x.lng, quelle: 'eigener Verkauf' })); }); toast(`${eigene.length} eigene Verkäufe übernommen`); };
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="card">
        <div className="row sp wrap"><h2 style={{ margin: 0 }}>Kaufpreise im Umkreis</h2>
          <div className="row wrap"><span className="small">Radius {radius} km</span><input type="range" min="1" max="15" value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
            <Btn sm onClick={() => setNeu({ titel: '', jahr: new Date().getFullYear(), preis: 300000, wohnflaeche: 120, baujahr: 1995, wohnlage: 'mittel', lat: o.lat + 0.005, lng: o.lng + 0.005, quelle: 'Sprengnetter' })}>+ Kaufpreis</Btn>
            <Btn sm onClick={() => setCsv(true)}>CSV einlesen</Btn>
            <Btn sm disabled={!eigene.length} onClick={ausEigenen}>Aus eigenen Verkäufen ({eigene.length})</Btn></div></div>
        <div style={{ overflowX: 'auto' }}>
          <table className="t small" style={{ marginTop: 10 }}>
            <thead><tr><th></th><th>Objekt</th><th>Jahr</th><th className="right">Preis</th><th className="right">m²</th><th>Bj.</th><th>Lage</th><th className="right">€/m² roh</th><th className="right">Zeit</th><th className="right">Merkmale</th><th className="right">€/m² angepasst</th><th className="right">km</th><th>Quelle</th></tr></thead>
            <tbody>
              {comps.sort((a, b) => a.dist - b.dist).map((c) => { const a = angepasst[c.id]; const aus = c.aktiv === false || c.ausserhalb; return (
                <tr key={c.id} className={aus ? 'off' : ''}>
                  <td><input type="checkbox" checked={c.aktiv !== false} onChange={() => toggle(c.id)} aria-label="im Mittel" /></td>
                  <td>{c.titel}{a && !drinIds.has(c.id) && <> <Tag c="gelb">Ausreißer</Tag></>}{c.ausserhalb && <> <Tag c="grau">außerhalb</Tag></>}</td><td>{c.jahr}</td><td className="right mono">{eur(c.preis)}</td><td className="right">{c.wohnflaeche}</td><td>{c.baujahr}</td><td>{c.wohnlage}</td>
                  <td className="right mono">{num(c.preis / c.wohnflaeche)}</td><td className="right mono">{a ? '×' + num(a.zeit, 3) : ''}</td><td className="right mono">{a ? '×' + num(a.wf * a.bj * a.lage, 3) : ''}</td><td className="right mono"><b>{a ? num(a.ppm) : ''}</b></td><td className="right">{c.dist.toFixed(1)}</td><td className="tiny">{c.quelle}</td>
                </tr>); })}
            </tbody>
          </table>
        </div>
        <p className="tiny muted">Zeit: Preisindex des Stichtags geteilt durch den Index im Kaufjahr (GMB). Merkmale: Koeffizienten für Wohnfläche, Baujahr und Lage relativ zum Bewertungsobjekt. Mehr als 30 % Abweichung vom Median zählt nicht ins Mittel.</p>
      </div>
      <div className="g2">
        <div className="card"><h2>Verteilung €/m² (angepasst)</h2><Histogramm werte={(r.vp.angepasst || []).map((c) => c.ppm)} marker={r.ppm} bins={8} label="Ergebnis" simuliert /></div>
        <div className="card"><h2>Preisindex Kreis RD-ECK</h2><Linie punkte={Object.entries(s.markt.indexJahr).map(([j, v]) => [Number(j), v])} markX={2024} /><p className="tiny muted" style={{ margin: 0 }}>2020 = 100. Bis 2024 laut GMB, 2025 und 2026 fortgeschrieben (Muster).</p></div>
      </div>
      {neu && (
        <Modal title="Kaufpreis erfassen" onClose={() => setNeu(null)} footer={<><Btn onClick={() => setNeu(null)}>Abbrechen</Btn><Btn p disabled={!neu.titel} onClick={() => { upd((n) => { n.vergleiche.push({ ...neu, id: uid('k') }); }); setNeu(null); toast('Kaufpreis ergänzt'); }}>Speichern</Btn></>}>
          <Field label="Bezeichnung"><Input value={neu.titel} onChange={(v) => setNeu({ ...neu, titel: v })} placeholder="DHH Büdelsdorf" /></Field>
          <div className="g3">
            <Field label="Kaufjahr"><Input type="number" value={neu.jahr} onChange={(v) => setNeu({ ...neu, jahr: v })} /></Field>
            <Field label="Preis €"><Input type="number" value={neu.preis} onChange={(v) => setNeu({ ...neu, preis: v })} /></Field>
            <Field label="Wohnfläche"><Input type="number" value={neu.wohnflaeche} onChange={(v) => setNeu({ ...neu, wohnflaeche: v })} /></Field>
            <Field label="Baujahr"><Input type="number" value={neu.baujahr} onChange={(v) => setNeu({ ...neu, baujahr: v })} /></Field>
            <Field label="Lage"><Select value={neu.wohnlage} onChange={(v) => setNeu({ ...neu, wohnlage: v })} options={['einfach', 'mittel', 'gut', 'sehr gut']} /></Field>
            <Field label="Quelle"><Select value={neu.quelle} onChange={(v) => setNeu({ ...neu, quelle: v })} options={['Sprengnetter', 'Kaufpreissammlung', 'eigener Verkauf', 'Kollege', 'Angebot (nicht Kaufpreis)']} /></Field>
            <Field label="Breite"><Input type="number" step="0.001" value={neu.lat} onChange={(v) => setNeu({ ...neu, lat: v })} /></Field>
            <Field label="Länge"><Input type="number" step="0.001" value={neu.lng} onChange={(v) => setNeu({ ...neu, lng: v })} /></Field>
          </div>
        </Modal>
      )}
      {csv && <CsvImport onClose={() => setCsv(false)} />}
    </div>
  );
}

function CsvImport({ onClose }) {
  const { upd, toast } = useStore();
  const [text, setText] = useState('titel;jahr;preis;wohnflaeche;baujahr;wohnlage;lat;lng;quelle\nDHH Rendsburg-Süd;2026;309000;121;1997;mittel;54.290;9.672;Sprengnetter\nREH Büdelsdorf;2025;327000;125;2000;gut;54.322;9.684;Sprengnetter');
  const zeilen = text.trim().split(/\r?\n/).slice(1).map((z) => z.split(/[;,\t]/)).filter((z) => z.length >= 8);
  const datei = async (f) => setText(await f.text());
  return (
    <Modal title="Kaufpreise aus CSV" onClose={onClose} footer={<><Btn onClick={onClose}>Abbrechen</Btn><Btn p disabled={!zeilen.length} onClick={() => { upd((n) => { zeilen.forEach((z) => n.vergleiche.push({ id: uid('k'), titel: z[0], jahr: Number(z[1]), preis: Number(z[2]), wohnflaeche: Number(z[3]), baujahr: Number(z[4]), wohnlage: z[5] || 'mittel', lat: Number(z[6]), lng: Number(z[7]), quelle: z[8] || 'CSV' })); }); toast(`${zeilen.length} Kaufpreise eingelesen`); onClose(); }}>{zeilen.length} einlesen</Btn></>}>
      <p className="small muted" style={{ margin: 0 }}>Spalten: Bezeichnung; Kaufjahr; Preis; Wohnfläche; Baujahr; Lage; Breite; Länge; Quelle. Ein Export aus Sprengnetter oder der Kaufpreissammlung lässt sich so übernehmen.</p>
      <input type="file" accept=".csv,.txt" onChange={(e) => e.target.files[0] && datei(e.target.files[0])} />
      <Area rows={8} value={text} onChange={setText} />
    </Modal>
  );
}

function SensTab({ o, m, imRadius, r, sens }) {
  const [wahl, setWahl] = useState({});
  const neu = structuredClone(o); let kosten = 0;
  for (const [k, , max, kost] of SZENARIO) if (wahl[k]) { neu.mod[k] = max; kosten += kost; if (k === 'heizung') neu.stufen.heizung = Math.max(neu.stufen.heizung, 4); if (k === 'fenster') neu.stufen.fenster = Math.max(neu.stufen.fenster, 4); }
  neu.modPunkte = Math.min(20, Object.values(neu.mod).reduce((a, x) => a + Number(x || 0), 0));
  const rn = bewerten(neu, imRadius, m);
  const plus = rn.verkehrswert - r.verkehrswert;
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="card">
        <h2>Welche Annahme bewegt den Wert?</h2>
        <Tornado zeilen={sens} />
        <p className="small muted" style={{ margin: 0 }}>Die oberen Größen zuerst gut belegen. Bei diesem Objekt lohnt es, Wohnfläche (Aufmaß) und Sachwertfaktor zu prüfen, bevor über den Preis gesprochen wird.</p>
      </div>
      <div className="card">
        <h2>Modernisierungs-Szenario</h2>
        <p className="small muted" style={{ marginTop: 0 }}>Was bringt eine Maßnahme am Markt? Für Eigentümer, die vor dem Verkauf überlegen zu sanieren, und für Käufer im Gespräch.</p>
        <div className="g2">
          <div className="col" style={{ gap: 6 }}>
            {SZENARIO.map(([k, l, max, kost]) => <Check key={k} checked={wahl[k]} onChange={(v) => setWahl({ ...wahl, [k]: v })}>{l} <span className="muted small">(bis {max} Punkte, ca. {eur(kost)}{Number(o.mod[k] || 0) >= max ? ', schon erfüllt' : ''})</span></Check>)}
          </div>
          <div className="col">
            <div className="kpi"><span>Wert nachher</span><b>{eur(rn.verkehrswert)}</b></div>
            <div className="kpi"><span>Wertzuwachs</span><b style={{ color: plus >= 0 ? '#1E6B3A' : '#B3261E' }}>{plus >= 0 ? '+' : ''}{eur(plus)}</b></div>
            <div className="kpi"><span>Kosten (Musterwerte)</span><b>{eur(kosten)}</b></div>
            {kosten > 0 && <div className={'note' + (plus < kosten ? ' warn' : '')}>{plus < kosten ? `Jeder eingesetzte Euro bringt etwa ${num(plus / kosten, 2)} € Wert. Vor dem Verkauf meist nicht lohnend, als Argument für Käufer aber nützlich.` : 'Die Maßnahmen bringen mehr Wert, als sie kosten.'}</div>}
            <div className="tiny muted">Restnutzungsdauer {num(r.sach.rnd)} → {num(rn.sach.rnd)} Jahre; Modernisierungspunkte {o.modPunkte} → {neu.modPunkte}. Förderungen (BEG) sind nicht eingerechnet.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MarktTab() {
  const { s, upd, toast } = useStore();
  const m = s.markt;
  const setM = (fn) => upd((n) => fn(n.markt));
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="note">Marktdaten gelten für alle Bewertungen. Stand: {m.stand}. Sobald der neue Grundstücksmarktbericht erscheint, hier fortschreiben; die Assistentin erinnert jährlich im Frühjahr.</div>
      <div className="g2">
        <div className="card">
          <h2>Immobilienrichtwerte EFH (€/m² Wohnfläche)</h2>
          <table className="t small"><thead><tr><th>Region</th><th>Richtwert</th><th>Normobjekt Baujahr</th></tr></thead><tbody>
            {Object.entries(m.irw).map(([k, v]) => <tr key={k}><td>{k}</td><td><Input type="number" value={v.wert} onChange={(x) => setM((mm) => { mm.irw[k].wert = x; })} /></td><td><Input type="number" value={v.baujahr} onChange={(x) => setM((mm) => { mm.irw[k].baujahr = x; })} /></td></tr>)}
          </tbody></table>
          <p className="tiny muted">Quelle: GMB 2024, Stichtag 01.01.2025.</p>
        </div>
        <div className="card">
          <h2>Preisindex (2020 = 100)</h2>
          <Linie punkte={Object.entries(m.indexJahr).map(([j, v]) => [Number(j), v])} markX={2024} />
          <div className="g4">{Object.entries(m.indexJahr).map(([j, v]) => <Field key={j} label={j}><Input type="number" step="0.1" value={v} onChange={(x) => setM((mm) => { mm.indexJahr[j] = x; if (Number(j) === mm.jahr) mm.indexStichtag = x; })} /></Field>)}</div>
        </div>
        <div className="card">
          <h2>Sachwert-Modell</h2>
          <div className="g2">
            <Field label="Baupreisindex (2010 = 100)" hint={m.bpiHinweis}><Input type="number" value={m.bpi} onChange={(x) => setM((mm) => { mm.bpi = x; })} /></Field>
            <Field label="Regionalfaktor"><Input type="number" step="0.01" value={m.regionalfaktor} onChange={(x) => setM((mm) => { mm.regionalfaktor = x; })} /></Field>
            <Field label="Gesamtnutzungsdauer"><Input type="number" value={m.gnd} onChange={(x) => setM((mm) => { mm.gnd = x; })} /></Field>
            <Field label="Außenanlagen %"><Input type="number" value={m.aussenanlagen} onChange={(x) => setM((mm) => { mm.aussenanlagen = x; })} /></Field>
          </div>
          <p className="tiny muted">Modell des Gutachterausschusses: NHK 2010, GND 80 Jahre, lineare Alterswertminderung, Außenanlagen pauschal. Nur mit demselben Modell sind die Sachwertfaktoren gültig.</p>
        </div>
        <div className="card">
          <h2>Bewirtschaftungskosten und Mieten</h2>
          <div className="g3">
            <Field label="Verwaltung €/WE"><Input type="number" value={m.bwk.verwaltung} onChange={(x) => setM((mm) => { mm.bwk.verwaltung = x; })} /></Field>
            <Field label="Instandhaltung €/m²"><Input type="number" step="0.1" value={m.bwk.instandhaltung} onChange={(x) => setM((mm) => { mm.bwk.instandhaltung = x; })} /></Field>
            <Field label="Mietausfall %"><Input type="number" value={m.bwk.mietausfall} onChange={(x) => setM((mm) => { mm.bwk.mietausfall = x; })} /></Field>
          </div>
          <table className="t small" style={{ marginTop: 8 }}><tbody>{Object.entries(m.mieten).map(([k, v]) => <tr key={k}><td>{k}</td><td><Input type="number" step="0.01" value={v} onChange={(x) => setM((mm) => { mm.mieten[k] = x; })} /></td></tr>)}</tbody></table>
          <p className="tiny muted">Angebotsmieten 2024 laut GMB; Bewirtschaftungskosten nach Anlage 3, fortgeschrieben (Muster).</p>
        </div>
      </div>
      <div className="card">
        <h2>Markt im Überblick (GMB 2024)</h2>
        <div className="g4">
          <div className="kpi"><span>Kaufverträge 2024</span><b>{num(m.umsatz[2024].vertraege)}</b><span>{num(m.umsatz[2023].vertraege)} im Jahr davor</span></div>
          <div className="kpi"><span>Geldumsatz 2024</span><b>{num(m.umsatz[2024].mio)} Mio. €</b></div>
          <div className="kpi"><span>Verkaufte EFH</span><b>{num(m.verkaeufe2024.EFH)}</b></div>
          <div className="kpi"><span>Sachwertfaktor-Index 2024</span><b>{num(m.swfIndex[2024], 1)}</b><span>2020 = 100</span></div>
        </div>
        <div className="row" style={{ marginTop: 10 }}><Btn sm onClick={() => toast('Im Echtbetrieb liest die Assistentin den neuen Bericht ein und schlägt die Werte zur Freigabe vor.')}>Neuen Marktbericht einlesen</Btn></div>
      </div>
    </div>
  );
}

export function herleitungText(o, r, radius) {
  const t = [];
  t.push(`Bewertet wird die ${o.titel} (Baujahr ${o.baujahr}, ${o.wohnflaeche} m² Wohnfläche, ${o.grundstueck} m² Grundstück) zum Stichtag ${new Date(o.stichtag + 'T12:00').toLocaleDateString('de-DE')}.`);
  t.push(`Vergleichswert: Der Immobilienrichtwert für ${o.region} liegt bei ${num(r.vf.irw.wert)} €/m² für ein Normobjekt von ${r.vf.irw.baujahr}. Nach Anpassung an Gebäudeart, Größe, Lage, Keller, Baujahr, Modernisierung und Preisentwicklung ergeben sich ${num(r.vf.ppm)} €/m².` + (r.vp.drin?.length ? ` ${r.vp.drin.length} Kaufpreise im Umkreis von ${radius} km, zeitlich auf den Stichtag gebracht, liegen im Mittel bei ${num(r.vp.ppm)} €/m² (Streuung ±${num(r.vp.std)} €/m²).` : '') + ` Vergleichswert: ${eur(r.vglWert)}.`);
  t.push(`Sachwert: ${num(r.sach.kkw)} €/m² Kostenkennwert (Standardstufe ${r.sach.stufe.toFixed(1)}) auf ${o.bgf} m² BGF, nach Alterswertminderung bei ${num(r.sach.rnd)} Jahren Restnutzungsdauer, plus Außenanlagen und Bodenwert ${eur(r.sach.bw)}: vorläufig ${eur(r.sach.vor)}. Der Gutachterausschuss leitet dafür einen Sachwertfaktor von ${num(r.sach.swf, 2)} ab; marktangepasst ${eur(r.sach.wert)}.`);
  t.push(`Ertragswert zur Plausibilisierung: ${num(o.miete, 2)} €/m² Miete, ${num(o.liegenschaftszins, 1)} % Liegenschaftszins, Ertragswert ${eur(r.ertrag.wert)} (Rohertragsfaktor ${num(r.ertrag.rohertragsfaktor, 1)}).`);
  t.push(`Gewichtet ${o.gewichtung.vgl}/${o.gewichtung.sach}/${o.gewichtung.ertrag} ergibt sich ${eur(r.vorlaeufig)}` + (r.bog.length ? `; abzüglich ${r.bog.map((b) => b.label).join(', ')} (${eur(r.bogSumme)})` : '') + `. Marktwert rund ${eur(r.verkehrswert)}, realistische Spanne ${eur(r.von)} bis ${eur(r.bis)}.`);
  if (r.hinweise.length) t.push('Zu beachten: ' + r.hinweise.map((h) => h.text).join(' '));
  return t.join('\n\n');
}

function Begruendung({ id, o, r, radius }) {
  const { upd, toast } = useStore();
  const [laeuft, setLaeuft] = useState(false);
  const erzeugen = () => { setLaeuft(true); setTimeout(() => { upd((n) => { n.bewertungen[id].begruendung = herleitungText(o, r, radius); }); setLaeuft(false); toast('Begründung von der Assistentin entworfen'); }, 700); };
  return (
    <div className="card">
      <div className="row sp"><h2 style={{ margin: 0 }}>Begründung in Worten</h2><Btn sm onClick={erzeugen}>{laeuft ? 'Assistentin schreibt …' : o.begruendung ? 'Neu herleiten' : 'Assistentin herleiten lassen'}</Btn></div>
      <p className="small muted">Die Assistentin fasst die Rechnung in Sätzen zusammen, die Nele im Eigentümergespräch nutzen kann. Der Text landet im Bericht und bleibt bearbeitbar.</p>
      <Area rows={o.begruendung ? 12 : 3} value={o.begruendung} onChange={(v) => upd((n) => { n.bewertungen[id].begruendung = v; })} placeholder="Noch keine Begründung." />
    </div>
  );
}

function Bericht({ o, r, radius }) {
  const text = o.begruendung || herleitungText(o, r, radius);
  return (
    <div className="card col">
      <div className="row sp noprint"><span className="muted small">Druckansicht; über „Drucken“ als PDF speichern. Im Echtbetrieb im Nordic-Design mit Fotos und Karte.</span><Btn p onClick={() => window.print()}>Drucken / PDF</Btn></div>
      <div className="row sp"><div><div className="small muted">Nordic Immobilien GmbH · Marktwerteinschätzung</div><h1>{o.titel}</h1></div><div className="right"><div className="small muted">Stichtag</div><b>{new Date(o.stichtag + 'T12:00').toLocaleDateString('de-DE')}</b></div></div>
      <div className="g3">
        <div className="kpi"><span>Marktwert</span><b>{eur(r.verkehrswert)}</b></div>
        <div className="kpi"><span>Spanne</span><b style={{ fontSize: 18 }}>{eur(r.von)} – {eur(r.bis)}</b></div>
        <div className="kpi"><span>€/m² Wohnfläche</span><b>{num(r.ppm)}</b></div>
      </div>
      <h2>Herleitung</h2>
      <div style={{ whiteSpace: 'pre-wrap' }}>{text}</div>
      <h2>Vergleichswert</h2><Schritte schritte={r.vf.schritte} />
      <h2 className="pbreak">Sachwert</h2><Schritte schritte={r.sach.schritte} />
      <h2>Ertragswert</h2><Schritte schritte={r.ertrag.schritte} />
      <h2>Datengrundlage</h2>
      <ul className="small">{[QUELLEN.immowertv, QUELLEN.gmb, QUELLEN.anlage2, QUELLEN.anlage3, QUELLEN.anlage4, o.brwQuelle, o.mieteQuelle].map((q) => <li key={q}>{q}</li>)}</ul>
      <div className="note warn small">Diese Marktwerteinschätzung ist kein Verkehrswertgutachten nach § 194 BauGB und ersetzt kein Gutachten eines Sachverständigen. Sie dient der Preisfindung im Maklerauftrag. Angaben des Eigentümers wurden nicht in jedem Punkt geprüft.</div>
    </div>
  );
}

function ResidualLage({ o }) {
  const infra = useInfrastruktur(o);
  const jeArt = naechsteJeArt(infra.pois);
  return (
    <div className="card col">
      <div className="cardhead"><h2>Lage</h2>{infra.laedt ? <Quelle art="eingabe">lädt …</Quelle> : infra.fehler ? <Quelle art="schwach">nicht erreichbar</Quelle> : <Quelle art="live">OpenStreetMap</Quelle>}</div>
      <Karte zentrum={o} raster={[]} pois={infra.pois.slice(0, 80)} objektLabel={o.titel} hoehe={360} />
      <div className="g4">{jeArt.slice(0, 8).map((a) => <div key={a.key} className="kv col" style={{ alignItems: 'flex-start', gap: 0 }}><span className="small muted">{a.label}</span><b>{a.poi ? `${num(a.poi.m)} m` : '–'}</b></div>)}</div>
      <a className="small" href={DANORD_BORIS} target="_blank" rel="noreferrer">Bodenrichtwert amtlich in DANord nachschlagen</a>
    </div>
  );
}

function Residual({ id, o }) {
  const { upd, toast, log } = useStore();
  const set = (k) => (v) => upd((n) => { n.bewertungen[id][k] = v; });
  const r = residualwert(o);
  const varianten = [['Verkaufspreis −5 %', { verkaufspreis: o.verkaufspreis * 0.95 }], ['Verkaufspreis +5 %', { verkaufspreis: o.verkaufspreis * 1.05 }], ['Baukosten +10 %', { baukosten: o.baukosten * 1.1 }], ['Baukosten −10 %', { baukosten: o.baukosten * 0.9 }], ['GFZ 0,3 statt ' + o.gfz, { gfz: 0.3 }], ['GFZ 0,5 statt ' + o.gfz, { gfz: 0.5 }]];
  const brwWert = o.brw * o.grundstueck;
  return (
    <div className="wgrid">
      <div className="card col noprint">
        <h2>Annahmen</h2>
        <div className="g2">
          <Field label="Grundstück m²"><Input type="number" value={o.grundstueck} onChange={set('grundstueck')} /></Field>
          <Field label="GFZ (B-Plan)"><Input type="number" step="0.05" value={o.gfz} onChange={set('gfz')} /></Field>
          <Field label="WF je m² GF" hint="mit Dachgeschoss"><Input type="number" step="0.05" value={o.wfFaktor} onChange={set('wfFaktor')} /></Field>
          <Field label="Bodenrichtwert €/m²"><Input type="number" value={o.brw} onChange={set('brw')} /></Field>
          <Field label="Verkaufspreis Neubau €/m² WF"><Input type="number" value={o.verkaufspreis} onChange={set('verkaufspreis')} /></Field>
          <Field label="Baukosten €/m² WF"><Input type="number" value={o.baukosten} onChange={set('baukosten')} /></Field>
          <Field label="Baunebenkosten %"><Input type="number" value={o.nebenkosten} onChange={set('nebenkosten')} /></Field>
          <Field label="Finanzierung %"><Input type="number" value={o.finanzierung} onChange={set('finanzierung')} /></Field>
          <Field label="Wagnis und Gewinn %"><Input type="number" value={o.gewinn} onChange={set('gewinn')} /></Field>
          <Field label="Erwerbsnebenkosten %"><Input type="number" value={o.erwerbsneben} onChange={set('erwerbsneben')} /></Field>
        </div>
        <p className="tiny muted" style={{ margin: 0 }}>Das Residualverfahren rechnet vom Erlös eines Bauträgers rückwärts auf den Bodenpreis, den er höchstens zahlen kann. Es reagiert stark auf kleine Änderungen und dient deshalb nur zur Plausibilisierung des Bodenrichtwerts.</p>
      </div>
      <div className="col" style={{ gap: 16 }}>
        <div className="card">
          <div className="row sp wrap"><div><div className="small muted">{o.titel}</div><div className="wbig">{eur(Math.round(r.wert / 1000) * 1000)}</div><div className="muted">{num(r.ppm)} €/m² tragbarer Bodenwert · Bodenrichtwert {o.brw} €/m² ergibt {eur(brwWert)}</div></div>
            <Btn onClick={() => { upd((n) => { n.bewertungen[id].versionen.unshift({ t: jetzt(), wert: Math.round(r.wert) }); }); log(`Residualwert ${id} gespeichert`, ['wertermittlung', id]); toast('Fassung gespeichert'); }}>Fassung speichern</Btn></div>
          <div className={'note' + (Math.abs(r.ppm / o.brw - 1) > 0.2 ? ' warn' : '')} style={{ marginTop: 8 }}>{Math.abs(r.ppm / o.brw - 1) <= 0.2 ? `Residualwert und Bodenrichtwert liegen ${Math.round(Math.abs(r.ppm / o.brw - 1) * 100)} % auseinander: Der Richtwert ist plausibel.` : `Residualwert weicht ${Math.round((r.ppm / o.brw - 1) * 100)} % vom Bodenrichtwert ab. Annahmen prüfen oder Lagebesonderheit begründen.`}</div>
        </div>
        <div className="card"><h2>Vom Erlös zum Boden</h2><Bruecke teile={[{ label: 'Erlös aus dem Verkauf', wert: r.erloes, summe: true }, ...r.schritte.slice(2, 6).map((x) => ({ label: x.label, wert: x.wert })), { label: 'Erwerbsnebenkosten', wert: r.wert - (r.erloes + r.schritte.slice(2, 6).reduce((a, x) => a + x.wert, 0)) }, { label: 'Tragbarer Bodenwert', wert: r.wert, summe: true }]} /><Schritte schritte={r.schritte} /></div>
        <div className="card"><h2>Wie empfindlich ist das Ergebnis?</h2>
          <table className="t small"><thead><tr><th>Annahme</th><th className="right">Bodenwert</th><th className="right">€/m²</th><th className="right">Änderung</th></tr></thead><tbody>
            {varianten.map(([l, p]) => { const v = residualwert({ ...o, ...p }); return <tr key={l}><td>{l}</td><td className="right mono">{eur(v.wert)}</td><td className="right mono">{num(v.ppm)}</td><td className="right mono">{v.wert >= r.wert ? '+' : ''}{num((v.wert / r.wert - 1) * 100)} %</td></tr>; })}
          </tbody></table>
          <p className="tiny muted">5 % weniger Erlös senken den Bodenwert um ein Vielfaches. Deshalb im Gespräch mit den Erben den Bodenrichtwert als Anker nehmen und den Residualwert als Gegenprobe zeigen.</p>
        </div>
        <ResidualLage o={o} />
      </div>
    </div>
  );
}

// So entsteht der Marktwert: jedes Verfahren mal seinem Gewicht, dann Rechte und Lasten, dann gerundet
// (Fast, 17.12.2026: die frühere Grafik mit Punkten auf einer Euro-Achse war nicht verständlich)
const FARBE = { vgl: '#14555C', sach: '#008FA3', ertrag: '#8FD3DB' };
function Zusammensetzung({ verfahren, r, zuVerfahren }) {
  const r100 = (v) => Math.round(v / 100) * 100;
  const zeilen = verfahren.map((v) => ({ ...v, anteil: r100(v.wert * v.gewicht / 100) }));
  const gewichtet = zeilen.reduce((a, z) => a + z.anteil, 0);
  const bog = r100(r.bogSumme);
  const rundung = r.verkehrswert - gewichtet - bog;
  const sp = Math.round(r.spanne * 100);
  return (
    <div className="zus">
      <h3>So entsteht der Marktwert</h3>
      <div className="zus-bar" role="img" aria-label={zeilen.map((z) => `${z.label} ${z.gewicht} %`).join(', ')}>
        {zeilen.filter((z) => z.anteil > 0).map((z) => (
          <button key={z.k} style={{ flexGrow: z.anteil, background: FARBE[z.k], color: z.k === 'ertrag' ? '#0E3B40' : '#fff' }} onClick={() => zuVerfahren(z.k)} title={`${z.label}: ${eur(z.anteil)}`}>
            <span>{z.gewicht >= 25 ? `${z.label} ${z.gewicht} %` : `${z.gewicht} %`}</span>
          </button>
        ))}
      </div>
      <div className="zus-t">
        {zeilen.map((z) => (
          <div key={z.k} className="zus-z">
            <span className="zus-l"><i style={{ background: FARBE[z.k] }} />{z.label}</span>
            <span className="zus-r">{eur(z.wert)}</span><span className="zus-x">× {z.gewicht} %</span><span className="zus-e">{eur(z.anteil)}</span>
          </div>
        ))}
        <div className="zus-z sum"><span className="zus-l">Gewichteter Wert</span><span /><span /><span className="zus-e">{eur(gewichtet)}</span></div>
        {bog !== 0 && <div className="zus-z"><span className="zus-l">Rechte, Lasten, Mängel{r.bog.length ? <small>{r.bog.map((b) => b.label).join(', ')}</small> : null}</span><span /><span /><span className="zus-e">{bog > 0 ? '+ ' : '− '}{eur(Math.abs(bog))}</span></div>}
        {rundung !== 0 && <div className="zus-z"><span className="zus-l">Rundung auf volle 1.000 €</span><span /><span /><span className="zus-e">{rundung > 0 ? '+ ' : '− '}{eur(Math.abs(rundung))}</span></div>}
        <div className="zus-z end"><span className="zus-l">Marktwert</span><span /><span /><span className="zus-e">{eur(r.verkehrswert)}</span></div>
      </div>
      <p className="zus-n">Realistischer Verkaufspreis: <b style={{ whiteSpace: 'nowrap' }}>{eur(r.von)} bis {eur(r.bis)}</b>. Die Spanne beträgt ±{sp} %, {r.streuung > 0.05 ? `weil die drei Verfahren bis zu ${Math.round(r.streuung * 100)} % auseinanderliegen.` : 'weil die drei Verfahren eng beieinanderliegen.'} Ein Klick auf ein Verfahren zeigt seine Herleitung.</p>
    </div>
  );
}
