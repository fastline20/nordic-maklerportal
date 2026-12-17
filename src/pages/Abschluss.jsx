import { useState } from 'react';
import { useStore, kontakt, objekt, uid, neuerEntwurf, eigentuemerVon, kaeuferVon } from '../store.jsx';
import { Btn, PageHead, Tag, Field, eur } from '../ui.jsx';
import { heute } from '../seed.js';
import { fristenStatus, alleFristen } from '../lib/extras.js';

const STUFE = { 'überfällig': 'rot', dringend: 'rot', bald: 'gelb', ok: '', erledigt: 'gruen' };
const FELDER = [['kaeufer', 'Käufer (Namen laut Ausweis)'], ['verkaeufer', 'Verkäufer'], ['preis', 'Kaufpreis (€)'], ['inventar', 'Mitverkauftes Inventar'], ['uebergabe', 'Übergabe (Datum)'], ['bank', 'Finanzierende Bank'], ['besonderheiten', 'Besonderheiten für den Entwurf']];

// 6 · Notartermin-Vorbereitung und 7 · Fristenwächter je Objekt
export default function Abschluss() {
  const { s, route, go } = useStore();
  const o = objekt(s, route.id);
  if (o) return <Objekt o={o} />;
  const h = heute();
  const fr = alleFristen(s, h).sort((a, b) => a.datum.localeCompare(b.datum));
  return (
    <div className="page">
      <PageHead title="Fristen und Notar" sub="Alle offenen Fristen aus Reservierung, Finanzierung, Notar und Übergabe. Die Automation „Fristenwächter“ erinnert drei Tage vorher." />
      <div className="card pad0"><table className="t"><thead><tr><th>Frist</th><th>Objekt</th><th>Wer</th><th className="right">Datum</th><th></th></tr></thead><tbody>
        {fr.map((f) => <tr key={f.o.id + f.id} className="click" onClick={() => go('abschluss', f.o.id)}><td>{f.titel}</td><td>{f.o.id}</td><td>{f.wer}</td><td className="right mono">{new Date(f.datum + 'T12:00').toLocaleDateString('de-DE')}</td><td><Tag c={STUFE[f.stufe]}>{f.tage < 0 ? `${-f.tage} T. über` : f.tage === 0 ? 'heute' : `in ${f.tage} T.`}</Tag></td></tr>)}
        {!fr.length && <tr><td colSpan={5} className="empty">Keine offenen Fristen</td></tr>}
      </tbody></table></div>
    </div>
  );
}

function Objekt({ o }) {
  const { s, upd, go, toast, log } = useStore();
  const h = heute();
  const kv = o.kaufvertrag || { kaeufer: kaeuferVon(s, o).map((id) => kontakt(s, id)?.name).join(', '), verkaeufer: eigentuemerVon(s, o).map((id) => kontakt(s, id)?.name).join(', '), preis: o.preis || '', inventar: '', uebergabe: '', bank: '', besonderheiten: '' };
  const setKv = (k, v) => upd((n) => { const ob = n.objects.find((x) => x.id === o.id); ob.kaufvertrag ||= { ...kv }; ob.kaufvertrag[k] = k === 'preis' ? Number(String(v).replace(/\D/g, '')) || '' : v; });
  const notar = o.beteiligte.find((b) => b.rolle === 'Notar')?.ref || s.contacts.find((c) => c.tags.includes('Notar'))?.id;
  const fehlend = FELDER.filter(([k]) => !kv[k] && k !== 'inventar').map(([, l]) => l);
  const unterlagen = ['Grundbuchauszug', 'Energieausweis', 'Teilungserklärung', 'Ausweis (GwG)', 'Finanzierung'].filter((t) => s.files.some((f) => f.typ === t && f.links.some((l) => l[1] === o.id)));
  const anNotar = () => {
    upd((n) => {
      neuerEntwurf(n, { auto: 'fristen', ref: `notar:${o.id}:${Date.now()}`, kanal: 'Mail', an: notar, objektId: o.id, betreff: `Kaufvertragsentwurf ${o.titel} (${o.id})`,
        text: `Sehr geehrte Damen und Herren,\n\nfür den Kaufvertragsentwurf die Eckdaten:\n\n${FELDER.map(([k, l]) => `${l}: ${k === 'preis' && kv[k] ? eur(kv[k]) : kv[k] || '–'}`).join('\n')}\nObjekt: ${o.titel}, ${o.adresse}\n\nUnterlagen im Datenraum: ${unterlagen.join(', ') || 'folgen'}.\nWunschtermin: ${o.fristen?.find((f) => /notar/i.test(f.titel))?.datum ? new Date(o.fristen.find((f) => /notar/i.test(f.titel)).datum + 'T12:00').toLocaleDateString('de-DE') : 'bitte Vorschläge'}.\n\nMit freundlichen Grüßen\nNele` });
      const ob = n.objects.find((x) => x.id === o.id); ob.kaufvertrag ||= { ...kv }; ob.kaufvertrag.anNotar = true;
    });
    log(`Notardaten ${o.id} vorbereitet`, ['abschluss', o.id]);
    toast('Entwurf an das Notariat liegt unter „Freigaben“');
  };
  const fr = fristenStatus(o, h);
  const [neu, setNeu] = useState({ titel: '', datum: '', wer: '' });
  return (
    <div className="page">
      <button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('objekte', o.id)}>‹ {o.id}</button>
      <PageHead title={`Notar und Fristen · ${o.titel}`} sub={`${o.id} · ${o.status}`} />
      <div className="g2">
        <div className="card"><h2>Daten für den Kaufvertragsentwurf</h2>
          {FELDER.map(([k, l]) => <Field key={k} label={l}><input className="in" type={k === 'uebergabe' ? 'date' : 'text'} inputMode={k === 'preis' ? 'numeric' : undefined} value={k === 'preis' && kv[k] ? Number(kv[k]).toLocaleString('de-DE') : kv[k] || ''} onChange={(e) => setKv(k, e.target.value)} /></Field>)}
          <div className="small muted" style={{ margin: '6px 0 10px' }}>Im Datenraum: {unterlagen.join(', ') || 'noch nichts'}{fehlend.length ? ` · Es fehlt: ${fehlend.join(', ')}` : ''}</div>
          <div className="row"><Btn p disabled={!notar || fehlend.length > 0} onClick={anNotar}>An Notariat senden (Entwurf)</Btn>{kv.anNotar && <Tag c="gruen">vorbereitet</Tag>}</div>
        </div>
        <div className="card"><h2>Fristen</h2>
          <div className="list">{fr.map((f) => <div key={f.id} className="li" style={{ cursor: 'default' }}>
            <input type="checkbox" checked={!!f.erledigt} aria-label={f.titel + ' erledigt'} onChange={(e) => upd((n) => { const x = n.objects.find((y) => y.id === o.id).fristen.find((y) => y.id === f.id); x.erledigt = e.target.checked; })} />
            <div className="grow"><div className="t" style={f.erledigt ? { textDecoration: 'line-through', opacity: 0.6 } : null}>{f.titel}</div><div className="tiny muted">{f.wer}</div></div>
            <span className="mono small">{new Date(f.datum + 'T12:00').toLocaleDateString('de-DE')}</span><Tag c={STUFE[f.stufe]}>{f.stufe === 'erledigt' ? '✓' : f.tage < 0 ? `${-f.tage} T. über` : f.tage === 0 ? 'heute' : `${f.tage} T.`}</Tag></div>)}
            {!fr.length && <div className="empty">Noch keine Fristen</div>}</div>
          <div className="row wrap" style={{ marginTop: 10 }}>
            <input className="in" style={{ flex: '2 1 160px' }} value={neu.titel} onChange={(e) => setNeu({ ...neu, titel: e.target.value })} placeholder="Neue Frist" />
            <input className="in" style={{ flex: '1 1 130px' }} type="date" value={neu.datum} onChange={(e) => setNeu({ ...neu, datum: e.target.value })} />
            <input className="in" style={{ flex: '1 1 100px' }} value={neu.wer} onChange={(e) => setNeu({ ...neu, wer: e.target.value })} placeholder="Wer" />
            <Btn disabled={!neu.titel || !neu.datum} onClick={() => { upd((n) => { const ob = n.objects.find((y) => y.id === o.id); (ob.fristen ||= []).push({ id: uid('fr'), ...neu, erledigt: false }); }); setNeu({ titel: '', datum: '', wer: '' }); }}>+</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
