import { useState } from 'react';
import { useStore, kontakt, neuerEntwurf, eigentuemerVon } from '../store.jsx';
import { Btn, Field, Input, Select, Check, Modal, Tag, eur } from '../ui.jsx';
import { heute } from '../seed.js';
import { MODI, WOCHENTAGE, AKTIV, einstellung, naechsterTermin, berichtFuer, berichtsInhalt } from '../lib/wochenbericht.js';

const tagName = (t) => WOCHENTAGE.find(([k]) => k === Number(t))?.[1] || '';
const dLang = (t) => new Date(t + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

// Einstellung je Objekt (für alle Eigentümer der Verkäufer-Partei) mit Vorschau
export function WochenberichtEinstellung({ o, kompakt }) {
  const { s, upd, toast } = useStore();
  const [vorschau, setVorschau] = useState(false);
  const e = einstellung(s, o.id);
  const h = heute();
  const setz = (k, v) => upd((n) => { n.wochenbericht ||= {}; n.wochenbericht[o.id] = { ...einstellung(n, o.id), [k]: v }; });
  const nt = naechsterTermin(e, h, new Date().toTimeString().slice(0, 5));
  const eig = eigentuemerVon(s, o).filter((cid) => kontakt(s, cid));
  const jetztErzeugen = () => {
    let k = 0;
    upd((n) => { for (const cid of eig) { const v = berichtFuer(n, o, cid, h); if (n.entwuerfe.some((x) => x.ref === v.ref && x.status !== 'verworfen')) continue; neuerEntwurf(n, { ...v, autoVersand: false }); k++; } });
    toast(k ? `${k} Wochenbericht${k > 1 ? 'e' : ''} als Entwurf unter „Freigaben“` : 'Für diese Woche liegt der Bericht schon unter „Freigaben“');
  };
  return (
    <div className={kompakt ? 'col' : 'card col'} style={{ gap: 10 }}>
      {!kompakt && <div className="row sp wrap"><h2 style={{ margin: 0 }}>Wochenbericht an die Verkäufer</h2>{nt ? <Tag c={e.vorschau ? '' : 'gruen'}>{e.vorschau ? 'Entwurf' : 'geht automatisch'} · {dLang(nt.tag)}, {nt.zeit} Uhr</Tag> : <Tag c="grau">aus</Tag>}</div>}
      <div className="km-wb-reihe">
        <Field label="Versand"><Select value={e.modus} onChange={(v) => setz('modus', v)} options={MODI} /></Field>
        <Field label="Tag"><Select value={String(e.tag)} onChange={(v) => setz('tag', Number(v))} options={WOCHENTAGE.map(([k, l]) => [String(k), l])} /></Field>
        <Field label="Uhrzeit"><Input type="time" value={e.zeit} onChange={(v) => setz('zeit', v || '12:00')} /></Field>
        <div className="col" style={{ gap: 4, justifyContent: 'flex-end' }}><Check checked={e.vorschau} onChange={(v) => setz('vorschau', v)}>vor Versand kurz zeigen</Check></div>
      </div>
      <div className="tiny muted">
        {e.modus === 'aus' ? 'Kein Wochenbericht für dieses Objekt.' : e.vorschau
          ? `${tagName(e.tag)}s um ${e.zeit} Uhr liegt der Bericht als Entwurf unter „Freigaben“; Nele schaut kurz drüber und gibt frei.`
          : `${tagName(e.tag)}s um ${e.zeit} Uhr geht der Bericht ohne Rückfrage hinaus, auch im Urlaub. Im Prototyp wird der Versand simuliert und im Verlauf vermerkt.`}
        {' '}Empfänger: {eig.map((cid) => kontakt(s, cid).name).join(', ') || 'kein Eigentümer hinterlegt'}.
        {!AKTIV.includes(o.status) && ' Das Objekt ist nicht in Vermarktung; die Automation überspringt es.'}
      </div>
      <div className="row wrap"><Btn onClick={() => setVorschau(true)} disabled={!eig.length}>Vorschau</Btn><Btn ghost onClick={jetztErzeugen} disabled={!eig.length || e.modus === 'aus'}>Jetzt als Entwurf erzeugen</Btn></div>
      {vorschau && <Vorschau o={o} onClose={() => setVorschau(false)} />}
    </div>
  );
}

function Vorschau({ o, onClose }) {
  const { s } = useStore();
  const h = heute();
  const eig = eigentuemerVon(s, o).filter((cid) => kontakt(s, cid));
  const [cid, setCid] = useState(eig[0]);
  const v = berichtFuer(s, o, cid, h);
  const e = einstellung(s, o.id);
  const i = berichtsInhalt(s, o, h);
  return (
    <Modal wide title={`Vorschau Wochenbericht ${o.titel}`} onClose={onClose} footer={<>{e.modus === 'pdf' && <Btn onClick={drucken}>Als PDF drucken</Btn>}<span className="grow" /><Btn p onClick={onClose}>Schließen</Btn></>}>
      {eig.length > 1 && <Select value={cid} onChange={setCid} options={eig.map((x) => [x, kontakt(s, x).name])} />}
      <div className="row wrap" style={{ gap: 6 }}><Tag>{v.kanal}</Tag><Tag c="grau">{MODI.find(([k]) => k === e.modus)?.[1]}</Tag>{v.anhang && <Tag c="gelb">📎 {v.anhang}</Tag>}</div>
      <b>{v.betreff}</b>
      <pre className="km-vorschau">{v.text}</pre>
      {e.modus === 'pdf' && <div className="km-pdf km-druckbar">
        <div className="ck-kopf"><div className="ck-logo">N</div><div><div className="small muted">Nordic Immobilien · Wochenbericht</div><b>{o.titel}</b><div className="small">{o.adresse}</div></div></div>
        <div className="g4"><div className="kpi"><span>Anfragen gesamt</span><b>{i.anfragen}</b></div><div className="kpi"><span>Aufrufe</span><b>{i.aufrufe.toLocaleString('de-DE')}</b></div><div className="kpi"><span>Besichtigungen diese Woche</span><b>{i.termineWoche}</b></div><div className="kpi"><span>Angebotspreis</span><b>{i.preis ? eur(i.preis) : '–'}</b></div></div>
        {i.stimmen.length > 0 && <div className="small"><b>Rückmeldungen:</b> {i.stimmen.map((x) => `„${x}“`).join(' · ')}</div>}
        {(i.offenVonIhnen.length > 0 || i.offenSonst.length > 0) && <div className="small"><b>Offene Unterlagen:</b> {[...i.offenVonIhnen.map((x) => x + ' (von Ihnen)'), ...i.offenSonst.map((x) => `${x.name} (${x.quelle})`)].join(', ')}</div>}
        {i.naechste.length > 0 && <div className="small"><b>Nächste Termine:</b> {i.naechste.map((x) => `${new Date(x.tag + 'T12:00').toLocaleDateString('de-DE')} ${x.start} ${x.typ}`).join(', ')}</div>}
      </div>}
    </Modal>
  );
}

// Übersicht für die Automation: alle Objekte in Vermarktung mit ihrer Einstellung
export function WochenberichtUebersicht() {
  const { s, go } = useStore();
  const h = heute();
  const liste = s.objects.filter((o) => AKTIV.includes(o.status));
  return (
    <div className="col" style={{ gap: 4, marginTop: 8 }}>
      {liste.map((o) => { const e = einstellung(s, o.id); const nt = naechsterTermin(e, h, new Date().toTimeString().slice(0, 5)); return (
        <div key={o.id} className="row wrap small" style={{ gap: 8, borderTop: '1px solid var(--line)', paddingTop: 4 }}>
          <button className="linkbtn" style={{ margin: 0 }} onClick={() => go('cockpit', o.id)}>{o.id}</button><span className="grow">{o.titel}</span>
          <span className="muted">{MODI.find(([k]) => k === e.modus)?.[1]}{nt ? ` · ${tagName(e.tag)} ${e.zeit}` : ''}</span>
          {e.modus !== 'aus' && <Tag c={e.vorschau ? '' : 'gruen'}>{e.vorschau ? 'mit Vorschau' : 'geht automatisch'}</Tag>}
        </div>); })}
      <div className="tiny muted">Einstellen im Verkäufer-Cockpit des Objekts.</div>
    </div>
  );
}

// Nur den markierten Bereich (.km-druckbar) drucken, z. B. PDF-Bericht oder Postkarte
export function drucken() {
  document.body.classList.add('km-druck');
  const weg = () => { document.body.classList.remove('km-druck'); removeEventListener('afterprint', weg); };
  addEventListener('afterprint', weg);
  setTimeout(() => { window.print(); setTimeout(weg, 500); }, 30);
}
