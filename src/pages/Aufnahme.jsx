import { useEffect, useRef, useState } from 'react';
import { useStore, objekt, jetzt, uid } from '../store.jsx';
import { Btn, PageHead, Tag, Confirm, kb } from '../ui.jsx';
import { heute, addTage } from '../seed.js';
import { ablegen } from '../lib/tresor.js';
import { SCHRITTE, ARTEN, RAUM_VORSCHLAEGE, BEREICHE, ZUSTAENDE, AUSWEISE, TRAEGER, BESONDERHEITEN, UNTERLAGEN_ANTWORT, neueAufnahme, schrittFertig, fehlendeAngaben, flaecheAusRaeumen, unterlagenListe, aufnahmeZuObjekt, standardaufgaben, zusammenfassung } from '../lib/aufnahme.js';

// P7 · Objektaufnahme vor Ort: geführter Ablauf fürs Tablet und Handy (ab 390 px), große Touch-Ziele.
// Jede Eingabe landet sofort im Speicher (Zwischenstand), am Ende Objekt anlegen oder ergänzen.
const ORTE = { Nortorf: [54.1676, 9.8546], Rendsburg: [54.3044, 9.6631], Büdelsdorf: [54.3183, 9.6789], Kiel: [54.3233, 10.1228], Eckernförde: [54.4693, 9.838], Gettorf: [54.408, 9.98] };
const ETAGEN = ['KG', 'EG', 'OG', 'DG'];

export default function Aufnahme() {
  const { s, route, upd, go } = useStore();
  // Start aus dem Objekt: #/aufnahme/neu/NI-1047
  const gestartet = useRef('');
  useEffect(() => {
    if (route.id !== 'neu') { gestartet.current = ''; return; }
    if (gestartet.current === (route.sub || '-')) return;
    gestartet.current = route.sub || '-';
    const o = route.sub ? objekt(s, route.sub) : null;
    const offen = o && Object.values(s.aufnahmen || {}).find((a) => a.objektId === o.id && !a.abgeschlossen);
    if (offen) { go('aufnahme', offen.id); return; }
    const id = uid('au');
    upd((n) => { (n.aufnahmen ||= {})[id] = neueAufnahme({ id, heute: heute(), objekt: o }); n.aufnahmen[id].aktualisiert = jetzt(); });
    go('aufnahme', id);
  }, [route.id, route.sub]); // eslint-disable-line react-hooks/exhaustive-deps
  const a = s.aufnahmen?.[route.id];
  return a ? <Ablauf key={a.id} a={a} /> : <Liste />;
}

function Liste() {
  const { s, go, upd, toast } = useStore();
  const [weg, setWeg] = useState(null);
  const [obj, setObj] = useState('');
  const alle = Object.values(s.aufnahmen || {}).sort((x, y) => String(y.aktualisiert).localeCompare(String(x.aktualisiert)));
  return (
    <div className="page au-seite">
      <PageHead title="Objektaufnahme" sub="Vor Ort Schritt für Schritt: Eckdaten, Räume, Zustand, Energie, Besonderheiten, Unterlagen, Fotos und Sprachnotiz. Alles wird laufend gespeichert, auch wenn das Netz weg ist." />
      <div className="card col">
        <button className="btn p au-gross" onClick={() => go('aufnahme', 'neu')}>+ Neues Objekt aufnehmen</button>
        <div className="row wrap">
          <select className="in au-in" value={obj} onChange={(e) => setObj(e.target.value)} aria-label="Bestehendes Objekt"><option value="">Bestehendes Objekt ergänzen …</option>{s.objects.filter((o) => o.status !== 'Verkauft').map((o) => <option key={o.id} value={o.id}>{o.id} · {o.titel}</option>)}</select>
          <Btn disabled={!obj} onClick={() => go('aufnahme', 'neu', obj)}>Aufnahme starten</Btn>
        </div>
      </div>
      <div className="card pad0 list">
        {alle.map((a) => (
          <div key={a.id} className="li" onClick={() => go('aufnahme', a.id)}>
            <div className="grow"><div className="t">{a.eckdaten.titel || 'Ohne Titel'}{a.objektId ? ` · ${a.objektId}` : ''}</div><div className="small muted">{[a.eckdaten.art, a.eckdaten.ort].filter(Boolean).join(', ')} · zuletzt {a.aktualisiert}</div></div>
            {a.abgeschlossen ? <Tag c="gruen">übernommen</Tag> : <Tag c="gelb">Schritt {a.schritt + 1} von {SCHRITTE.length}</Tag>}
            <button className="btn sm ghost" aria-label="Aufnahme löschen" onClick={(e) => { e.stopPropagation(); setWeg(a); }}>✕</button>
          </div>
        ))}
        {!alle.length && <div className="empty">Noch keine Aufnahmen</div>}
      </div>
      {weg && <Confirm text={`Aufnahme „${weg.eckdaten.titel || 'ohne Titel'}“ löschen? Ein schon angelegtes Objekt und abgelegte Fotos bleiben erhalten.`} onClose={() => setWeg(null)} onYes={() => { upd((n) => { delete n.aufnahmen[weg.id]; }); toast('Aufnahme gelöscht'); }} />}
    </div>
  );
}

function Wahl({ options, value, onChange, multi = false }) {
  const an = (k) => (multi ? (value || []).includes(k) : value === k);
  return <div className="au-wahl">{options.map((o) => { const [k, l] = Array.isArray(o) ? o : [o, o]; return <button key={k} type="button" className={an(k) ? 'on' : ''} aria-pressed={an(k)} onClick={() => onChange(multi ? (an(k) ? value.filter((x) => x !== k) : [...(value || []), k]) : an(k) ? '' : k)}>{l}</button>; })}</div>;
}

function Feld({ label, children, hinweis }) {
  return <label className="au-feld"><span>{label}</span>{children}{hinweis && <span className="tiny muted">{hinweis}</span>}</label>;
}

function Ablauf({ a }) {
  const { s, upd, go } = useStore();
  const setA = (fn) => upd((n) => { const x = n.aufnahmen[a.id]; fn(x); x.aktualisiert = jetzt(); });
  const schritt = Math.min(a.schritt, SCHRITTE.length - 1);
  const [key, label] = SCHRITTE[schritt];
  const geh = (i) => { setA((x) => { x.schritt = Math.max(0, Math.min(SCHRITTE.length - 1, i)); }); window.scrollTo?.({ top: 0 }); };
  const bestehend = a.objektId ? objekt(s, a.objektId) : null;
  const zu = !!a.abgeschlossen;
  return (
    <div className="page au-seite">
      <button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('aufnahme')}>‹ Aufnahmen</button>
      <div className="row sp wrap"><div><div className="small muted">Objektaufnahme{bestehend ? ` · ergänzt ${bestehend.id}` : ''}</div><h1>{a.eckdaten.titel || 'Neues Objekt'}</h1></div>
        <span className="au-gespeichert" aria-live="polite">✓ Zwischenstand gespeichert · {a.aktualisiert}</span></div>
      {zu && <div className="note small">Diese Aufnahme ist übernommen ({a.abgeschlossen}). Änderungen hier ändern das Objekt nicht mehr; <button className="linkbtn" onClick={() => go('objekte', a.objektId)}>zum Objekt {a.objektId}</button>.</div>}
      <nav className="au-schritte" aria-label="Schritte">
        {SCHRITTE.map(([k, l], i) => <button key={k} className={(i === schritt ? 'on ' : '') + (schrittFertig(a, k) ? 'fertig' : '')} onClick={() => geh(i)} aria-current={i === schritt ? 'step' : undefined}><i>{schrittFertig(a, k) ? '✓' : i + 1}</i>{l}</button>)}
      </nav>
      <div className="card col au-karte">
        <h2 style={{ margin: 0 }}>{schritt + 1}. {label}</h2>
        {key === 'eckdaten' && <Eckdaten a={a} setA={setA} />}
        {key === 'raeume' && <Raeume a={a} setA={setA} />}
        {key === 'zustand' && <Zustand a={a} setA={setA} />}
        {key === 'energie' && <Energie a={a} setA={setA} />}
        {key === 'besonderheiten' && <>
          <Wahl multi options={BESONDERHEITEN} value={a.besonderheiten.liste} onChange={(v) => setA((x) => { x.besonderheiten.liste = v; })} />
          <Feld label="Was noch auffällt"><textarea className="in au-in" rows={3} value={a.besonderheiten.text} onChange={(e) => setA((x) => { x.besonderheiten.text = e.target.value; })} placeholder="z. B. Teich im Garten, Wegerecht für den Nachbarn" /></Feld>
        </>}
        {key === 'unterlagen' && <UnterlagenSchritt a={a} setA={setA} />}
        {key === 'fotos' && <Fotos a={a} setA={setA} />}
        {key === 'notiz' && <Sprachnotiz a={a} setA={setA} />}
        {key === 'fertig' && <Abschluss a={a} bestehend={bestehend} />}
      </div>
      <div className="au-leiste">
        <button className="btn au-gross" disabled={schritt === 0} onClick={() => geh(schritt - 1)}>‹ Zurück</button>
        {schritt < SCHRITTE.length - 1 && <button className="btn p au-gross" onClick={() => geh(schritt + 1)}>{schritt === SCHRITTE.length - 2 ? 'Zum Abschluss' : 'Weiter'} ›</button>}
      </div>
    </div>
  );
}

function Eckdaten({ a, setA }) {
  const { s } = useStore();
  const e = a.eckdaten;
  const set = (k) => (ev) => setA((x) => { x.eckdaten[k] = ev.target.value; });
  const eigentuemer = [...s.parties.map((p) => [p.id, `${p.name} (${p.typ})`]), ...s.contacts.filter((c) => c.typ === 'Eigentümer').map((c) => [c.id, c.name]), ...s.contacts.filter((c) => !['Eigentümer', 'Partner'].includes(c.typ)).map((c) => [c.id, c.name])];
  return <>
    <Feld label="Titel"><input className="in au-in" value={e.titel} onChange={set('titel')} placeholder="z. B. Einfamilienhaus am Wald" /></Feld>
    <Feld label="Objektart"><Wahl options={ARTEN} value={e.art} onChange={(v) => setA((x) => { x.eckdaten.art = v || x.eckdaten.art; })} /></Feld>
    <Feld label="Straße und Hausnummer"><input className="in au-in" value={e.strasse} onChange={set('strasse')} autoComplete="street-address" /></Feld>
    <div className="au-zwei">
      <Feld label="PLZ"><input className="in au-in" inputMode="numeric" maxLength={5} value={e.plz} onChange={set('plz')} /></Feld>
      <Feld label="Ort"><input className="in au-in" value={e.ort} onChange={set('ort')} /></Feld>
    </div>
    <Wahl options={Object.keys(ORTE)} value={e.ort} onChange={(v) => setA((x) => { x.eckdaten.ort = v; })} />
    <div className="au-zwei">
      <Feld label="Baujahr"><input className="in au-in" inputMode="numeric" value={e.baujahr} onChange={set('baujahr')} /></Feld>
      <Feld label="Zimmer"><input className="in au-in" inputMode="decimal" value={e.zimmer} onChange={set('zimmer')} /></Feld>
      {e.art !== 'Grundstück' && <Feld label="Wohnfläche m²" hinweis={!e.wf && a.raeume.length ? `aus Räumen: ${flaecheAusRaeumen(a.raeume)} m²` : null}><input className="in au-in" inputMode="decimal" value={e.wf} onChange={set('wf')} /></Feld>}
      {e.art !== 'Etagenwohnung' && <Feld label="Grundstück m²"><input className="in au-in" inputMode="decimal" value={e.grund} onChange={set('grund')} /></Feld>}
    </div>
    <Feld label="Eigentümer (Kontakt oder Partei)" hinweis="Mehrere Eigentümer, Ehepaar oder Erbengemeinschaft bitte als Partei anlegen.">
      <select className="in au-in" value={e.eigentuemer} onChange={set('eigentuemer')}><option value="">später zuordnen</option>{eigentuemer.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
    </Feld>
    <Feld label="Preisvorstellung des Eigentümers (intern)"><input className="in au-in" inputMode="numeric" value={e.preisvorstellung} onChange={set('preisvorstellung')} placeholder="€" /></Feld>
  </>;
}

function Raeume({ a, setA }) {
  const sum = flaecheAusRaeumen(a.raeume);
  return <>
    <div className="small muted">Tippen fügt einen Raum hinzu; Fläche gern grob, Balkon und Terrasse zählen zur Hälfte.</div>
    <div className="au-wahl">{RAUM_VORSCHLAEGE.map((r) => <button key={r} type="button" onClick={() => setA((x) => { x.raeume.push({ id: uid('r'), name: r, flaeche: '', etage: x.raeume.at(-1)?.etage || 'EG', notiz: '' }); })}>+ {r}</button>)}</div>
    {a.raeume.map((r, i) => (
      <div key={r.id || i} className="au-raum">
        <input className="in au-in" value={r.name} onChange={(e) => setA((x) => { x.raeume[i].name = e.target.value; })} aria-label="Raum" />
        <input className="in au-in au-klein" inputMode="decimal" value={r.flaeche} onChange={(e) => setA((x) => { x.raeume[i].flaeche = e.target.value; })} placeholder="m²" aria-label={`Fläche ${r.name}`} />
        <select className="in au-in au-klein" value={r.etage} onChange={(e) => setA((x) => { x.raeume[i].etage = e.target.value; })} aria-label={`Etage ${r.name}`}>{ETAGEN.map((t) => <option key={t}>{t}</option>)}</select>
        <button className="btn au-x" aria-label={`${r.name} entfernen`} onClick={() => setA((x) => { x.raeume.splice(i, 1); })}>✕</button>
        <input className="in au-in au-notiz" value={r.notiz} onChange={(e) => setA((x) => { x.raeume[i].notiz = e.target.value; })} placeholder="Notiz (Boden, Fenster, Besonderes)" aria-label={`Notiz ${r.name}`} />
      </div>
    ))}
    {a.raeume.length > 0 && <div className="row wrap sp"><b>Wohnfläche aus Räumen: {sum} m²</b>{sum > 0 && String(a.eckdaten.wf) !== String(sum) && <Btn sm onClick={() => setA((x) => { x.eckdaten.wf = sum; })}>als Wohnfläche übernehmen</Btn>}</div>}
  </>;
}

function Zustand({ a, setA }) {
  return <>
    <Feld label="Gesamtzustand"><Wahl options={ZUSTAENDE} value={a.zustand.gesamt} onChange={(v) => setA((x) => { x.zustand.gesamt = v; })} /></Feld>
    <div className="small muted">Modernisierungen mit Jahr (tippen zum Hinzufügen)</div>
    <div className="au-wahl">{BEREICHE.map((b) => <button key={b} type="button" onClick={() => setA((x) => { x.zustand.modernisierungen.push({ bereich: b, jahr: '', notiz: '' }); })}>+ {b}</button>)}</div>
    {a.zustand.modernisierungen.map((m, i) => (
      <div key={i} className="au-raum">
        <b className="au-mod">{m.bereich}</b>
        <input className="in au-in au-klein" inputMode="numeric" maxLength={4} value={m.jahr} onChange={(e) => setA((x) => { x.zustand.modernisierungen[i].jahr = e.target.value.replace(/\D/g, ''); })} placeholder="Jahr" aria-label={`Jahr ${m.bereich}`} />
        <button className="btn au-x" aria-label={`${m.bereich} entfernen`} onClick={() => setA((x) => { x.zustand.modernisierungen.splice(i, 1); })}>✕</button>
        <input className="in au-in au-notiz" value={m.notiz} onChange={(e) => setA((x) => { x.zustand.modernisierungen[i].notiz = e.target.value; })} placeholder="Was genau? (z. B. Gas-Brennwert, 3-fach verglast)" aria-label={`Notiz ${m.bereich}`} />
      </div>
    ))}
  </>;
}

function Energie({ a, setA }) {
  const e = a.energie;
  if (a.eckdaten.art === 'Grundstück') return <div className="small muted">Für ein unbebautes Grundstück ist kein Energieausweis nötig.</div>;
  const set = (k) => (v) => setA((x) => { x.energie[k] = v; });
  return <>
    <Feld label="Energieausweis"><Wahl options={AUSWEISE} value={e.ausweis} onChange={set('ausweis')} /></Feld>
    {['Bedarfsausweis', 'Verbrauchsausweis'].includes(e.ausweis) && <div className="au-zwei">
      <Feld label="Kennwert kWh/(m²·a)"><input className="in au-in" inputMode="decimal" value={e.kennwert} onChange={(ev) => set('kennwert')(ev.target.value)} /></Feld>
      <Feld label="gültig bis"><input className="in au-in" type="month" value={e.gueltigBis} onChange={(ev) => set('gueltigBis')(ev.target.value)} /></Feld>
    </div>}
    <Feld label="Energieträger Heizung"><Wahl options={TRAEGER} value={e.traeger} onChange={set('traeger')} /></Feld>
    <Feld label="Heizung eingebaut (Jahr)"><input className="in au-in" inputMode="numeric" maxLength={4} value={e.heizungJahr} onChange={(ev) => set('heizungJahr')(ev.target.value.replace(/\D/g, ''))} /></Feld>
    {e.ausweis === 'keiner vorhanden' && <div className="note small">Ohne Energieausweis darf nicht inseriert werden (GEG § 87). Die Aufgabe für Zabel kommt mit den Standardaufgaben.</div>}
  </>;
}

function UnterlagenSchritt({ a, setA }) {
  const liste = unterlagenListe(a);
  return <>
    <div className="small muted">Was hat der Eigentümer da? „Liegt vor“ heißt: abfotografiert oder mitgenommen.</div>
    {liste.map((u) => (
      <div key={u.name} className="au-unterlage">
        <div><b>{u.name}</b><div className="tiny muted">sonst über: {u.quelle}</div></div>
        <Wahl options={UNTERLAGEN_ANTWORT} value={a.unterlagen[u.name] || ''} onChange={(v) => setA((x) => { if (v) x.unterlagen[u.name] = v; else delete x.unterlagen[u.name]; })} />
      </div>
    ))}
  </>;
}

function Fotos({ a, setA }) {
  const { s, upd, toast } = useStore();
  const ref = useRef();
  const [vorschau, setVorschau] = useState({});
  const [laedt, setLaedt] = useState(false);
  useEffect(() => () => Object.values(vorschau).forEach((u) => URL.revokeObjectURL(u)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const hoch = async (liste) => {
    if (!liste.length) return;
    setLaedt(true);
    try {
      for (const f of liste) {
        const id = uid('f');
        const info = await ablegen(id, f);
        setVorschau((v) => ({ ...v, [id]: URL.createObjectURL(f) }));
        upd((n) => {
          n.files.unshift({ id, name: f.name || `Foto_${id}.jpg`, typ: 'Foto', groesse: info.groesse, hash: info.hash, echt: true, sensibel: false, links: a.objektId ? [['objekt', a.objektId]] : [], quelle: 'Objektaufnahme', freigabe: 'intern', frist: 'mit dem Objekt', ki: false, erstellt: heute(), protokoll: [jetzt() + ' bei der Objektaufnahme verschlüsselt abgelegt (AES-GCM 256)'] });
          const x = n.aufnahmen[a.id]; x.fotos.push(id); x.aktualisiert = jetzt();
        });
      }
      toast(`${liste.length} Foto(s) verschlüsselt abgelegt`);
    } catch { toast('Foto konnte nicht abgelegt werden'); }
    setLaedt(false);
  };
  const files = a.fotos.map((id) => s.files.find((f) => f.id === id)).filter(Boolean);
  return <>
    <div className="small muted">Fotos gehen direkt in die verschlüsselte Dateiablage{a.objektId ? ` und hängen an ${a.objektId}` : ' und werden beim Abschluss dem Objekt zugeordnet'}. Für Exposé-Bilder kommt später Fastline.</div>
    <input ref={ref} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => { hoch([...e.target.files]); e.target.value = ''; }} />
    <button className="btn p au-gross" disabled={laedt} onClick={() => ref.current.click()}>{laedt ? 'Wird verschlüsselt …' : '📷 Foto aufnehmen oder auswählen'}</button>
    <div className="au-fotos">{files.map((f) => <figure key={f.id}>{vorschau[f.id] ? <img src={vorschau[f.id]} alt={f.name} /> : <div className="au-foto-leer">▤</div>}<figcaption className="tiny">{f.name} · {kb(f.groesse)}</figcaption><button className="btn sm ghost" aria-label={`${f.name} aus der Aufnahme nehmen`} onClick={() => setA((x) => { x.fotos = x.fotos.filter((y) => y !== f.id); })}>✕</button></figure>)}</div>
    {a.fotos.length > 0 && <div className="tiny muted">Entfernen nimmt das Foto nur aus der Aufnahme; die Datei bleibt in „Dateien“.</div>}
  </>;
}

function Sprachnotiz({ a, setA }) {
  const { toast } = useStore();
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const [hoert, setHoert] = useState(false);
  const [zwischen, setZwischen] = useState('');
  const rec = useRef(null);
  useEffect(() => () => rec.current?.stop(), []);
  const start = () => {
    if (hoert) { rec.current?.stop(); return; }
    const r = new SR(); r.lang = 'de-DE'; r.continuous = true; r.interimResults = true;
    r.onresult = (ev) => {
      let fertig = '', offen = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) (ev.results[i].isFinal ? (fertig += ev.results[i][0].transcript) : (offen += ev.results[i][0].transcript));
      if (fertig.trim()) setA((x) => { x.notiz = (x.notiz ? x.notiz.trimEnd() + ' ' : '') + fertig.trim(); });
      setZwischen(offen);
    };
    r.onend = () => { setHoert(false); setZwischen(''); };
    r.onerror = () => { setHoert(false); toast('Mikrofon nicht verfügbar; bitte tippen'); };
    rec.current = r; r.start(); setHoert(true);
  };
  return <>
    {SR ? <>
      <button className={'btn au-mikro' + (hoert ? ' on' : '')} onClick={start} aria-pressed={hoert}>🎙 {hoert ? 'Ich höre zu … tippen zum Beenden' : 'Sprachnotiz aufnehmen'}</button>
      {zwischen && <div className="small muted" aria-live="polite">… {zwischen}</div>}
    </> : <div className="note small">Spracheingabe kann dieser Browser nicht (in Chrome und Safari geht es). Bitte einfach tippen oder die Diktierfunktion der Tastatur nutzen.</div>}
    <Feld label="Notiz"><textarea className="in au-in" rows={6} value={a.notiz} onChange={(e) => setA((x) => { x.notiz = e.target.value; })} placeholder="Eindruck, Wünsche des Eigentümers, Zeitplan, Auffälligkeiten" /></Feld>
  </>;
}

function Abschluss({ a, bestehend }) {
  const { s, upd, go, toast, log } = useStore();
  const [mitAufgaben, setMitAufgaben] = useState(true);
  const fehlt = fehlendeAngaben(a);
  const zu = !!a.abgeschlossen;
  const uebernehmen = () => {
    const h = heute();
    const id = bestehend?.id || 'NI-' + (Math.max(1000, ...s.objects.map((o) => Number(o.id.slice(3)) || 0)) + 1);
    const lage = ORTE[a.eckdaten.ort.trim()] ? ORTE[a.eckdaten.ort.trim()].map((x) => x + 0.003) : null;
    let anzahl = 0;
    upd((n) => {
      const alt = n.objects.find((o) => o.id === id);
      const o = aufnahmeZuObjekt(a, { bestehend: alt || null, id, heute: h, lage });
      if (alt) Object.assign(alt, o); else n.objects.unshift(o);
      let deal = n.deals.find((d) => d.objektId === id);
      if (!deal) { deal = { id: uid('v'), objektId: id, titel: `${o.titel} ${o.ort}`, art: 'Verkauf', phase: 0, start: h, ziel: addTage(h, 90) }; n.deals.unshift(deal); }
      for (const fid of a.fotos) { const f = n.files.find((x) => x.id === fid); if (f && !f.links.some(([t, b]) => t === 'objekt' && b === id)) f.links.push(['objekt', id]); }
      if (mitAufgaben) {
        const eig = a.eckdaten.eigentuemer && !a.eckdaten.eigentuemer.startsWith('p') ? a.eckdaten.eigentuemer : null;
        const tasks = standardaufgaben(o, { heute: h, addTage, uid, jetzt: jetzt(), vorgangId: deal.id, contactId: eig, fotoPartnerId: n.contacts.find((c) => /fastline/i.test(c.name))?.id || null, vorhandene: n.tasks });
        n.tasks.unshift(...tasks);
        anzahl = tasks.length;
      }
      const x = n.aufnahmen[a.id]; x.abgeschlossen = jetzt(); x.objektId = id;
    });
    log(`Objektaufnahme ${id}: ${bestehend ? 'Objekt ergänzt' : 'Objekt angelegt'}${mitAufgaben ? `, ${anzahl} Standardaufgaben` : ''}`, ['objekte', id]);
    toast(`${bestehend ? 'Objekt ergänzt' : `Objekt ${id} angelegt`}${mitAufgaben ? `; ${anzahl} Standardaufgaben erzeugt` : ''}`, { label: 'Aufgaben', fn: () => go('objekte', id, 'aufgaben') });
    go('objekte', id);
  };
  return <>
    <ul className="au-summe">{zusammenfassung(a).map((z, i) => <li key={i}>{z}</li>)}</ul>
    {fehlt.length > 0 && <div className="note small">Bitte noch prüfen: {fehlt.join(', ')}</div>}
    <label className="bcheck"><input type="checkbox" checked={mitAufgaben} onChange={(e) => setMitAufgaben(e.target.checked)} /><span>Standardaufgaben für ein neues Objekt erzeugen (Grundbuch, Flurkarte, Baulasten, Energieausweis, Bauunterlagen, Teilungserklärung bei Wohnungen, Fotos mit Fastline, Exposé, Portale, Maklerauftrag). Was schon vorliegt oder schon als Aufgabe existiert, entfällt.</span></label>
    <button className="btn p au-gross" disabled={fehlt.length > 0 || zu} onClick={uebernehmen}>{zu ? `Übernommen in ${a.objektId}` : bestehend ? `${bestehend.id} aktualisieren` : 'Objekt anlegen'}</button>
    <div className="tiny muted">PropStack bleibt führend: Im Echtbetrieb wird das Objekt dort angelegt bzw. ergänzt (im Prototyp simuliert).</div>
    {(bestehend || zu) && <button className="btn au-gross" onClick={() => go('unterlagen', a.objektId || bestehend.id)}>Maklerauftrag und Vollmacht vorbereiten</button>}
    {!bestehend && !zu && <div className="tiny muted">Maklerauftrag und Vollmacht gibt es nach dem Anlegen unter „Unterlagen“.</div>}
  </>;
}
