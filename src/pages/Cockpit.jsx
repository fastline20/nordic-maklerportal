import { useStore, kontakt, objekt, neuerEntwurf, eigentuemerVon } from '../store.jsx';
import { Btn, PageHead, Tag, eur } from '../ui.jsx';
import { heute } from '../seed.js';
import { unterlagenAmpel, fristenStatus, eigentuemerbericht, tageZwischen } from '../lib/extras.js';

// 2 · Verkäufer-Cockpit: so sieht der Eigentümer sein Objekt (nur lesen, ohne Daten der Interessenten)
export default function Cockpit() {
  const { s, route, go, upd, toast } = useStore();
  const o = objekt(s, route.id);
  if (!o) { go('objekte'); return null; }
  const h = heute();
  const amp = unterlagenAmpel(o, h);
  const fb = (s.besichtigungsProtokolle || []).filter((p) => p.objektId === o.id).flatMap((p) => p.personen.filter((x) => x.da).map((x) => ({ ...x, datum: p.datum })));
  const termine = s.events.filter((e) => e.objektId === o.id && e.tag >= h && e.status !== 'abgesagt').sort((a, b) => (a.tag + a.start).localeCompare(b.tag + b.start)).slice(0, 5);
  const fr = fristenStatus(o, h).filter((f) => !f.erledigt);
  const eig = eigentuemerVon(s, o);
  const freigegeben = s.cockpitZugang?.[o.id];
  const zugang = () => {
    upd((n) => { for (const cid of eig) neuerEntwurf(n, { auto: 'bericht', ref: `cockpit:${o.id}:${cid}`, kanal: 'Mail', an: cid, objektId: o.id, betreff: `Ihr Zugang zum Verkaufsstand ${o.titel}`, text: `Guten Tag ${kontakt(n, cid)?.name},\n\nab sofort sehen Sie den Stand Ihres Verkaufs jederzeit online: Aufrufe, Anfragen, Besichtigungen, Rückmeldungen und offene Unterlagen.\n\nIhr persönlicher Link: https://[portal-adresse]/cockpit/${o.id} (Anmeldung mit Code per SMS)\n\nViele Grüße\nNele` }); (n.cockpitZugang ||= {})[o.id] = h; });
    toast('Einladung liegt als Entwurf unter „Freigaben“');
  };
  const quote = o.views ? (o.anfragen / o.views) * 100 : 0;
  return (
    <div className="page">
      <div className="row sp wrap noprint"><button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('objekte', o.id)}>‹ {o.id}</button>
        <div className="row wrap"><Tag c="gelb">Vorschau: so sieht es der Eigentümer</Tag><Btn onClick={() => window.print()}>PDF</Btn><Btn p disabled={!eig.length} onClick={zugang}>{freigegeben ? 'Einladung erneut' : 'Zugang einrichten (Entwurf)'}</Btn></div></div>
      <div className="cockpit">
        <div className="ck-kopf"><div className="ck-logo">N</div><div><div className="small muted">Nordic Immobilien · Verkaufsstand</div><h1 style={{ margin: 0 }}>{o.titel}</h1><div className="small">{o.adresse}</div></div></div>
        <div className="g4">
          <div className="kpi"><span>Tage am Markt</span><b>{tageZwischen(o.seit, h)}</b></div>
          <div className="kpi"><span>Aufrufe</span><b>{o.views.toLocaleString('de-DE')}</b></div>
          <div className="kpi"><span>Anfragen</span><b>{o.anfragen}</b><span>{quote.toLocaleString('de-DE', { maximumFractionDigits: 1 })} % der Aufrufe</span></div>
          <div className="kpi"><span>Besichtigungen</span><b>{o.besichtigungen}</b></div>
        </div>
        <div className="g2">
          <div className="card"><h2>Weg zum Verkauf</h2>
            <div className="ck-phasen">{['Aufbereitung', 'Vermarktung', 'Besichtigung', 'Reserviert', 'Notar', 'Verkauft'].map((p, i, a) => <div key={p} className={'ck-ph' + (a.indexOf(o.status) >= i ? ' an' : '')}>{p}</div>)}</div>
            <div className="small" style={{ marginTop: 10 }}>Angebotspreis: <b>{o.preis ? eur(o.preis) : 'noch offen'}</b></div>
            {fr.length > 0 && <div style={{ marginTop: 10 }}><div className="small muted">Nächste Schritte</div>{fr.slice(0, 3).map((f) => <div key={f.id} className="small">{new Date(f.datum + 'T12:00').toLocaleDateString('de-DE')} · {f.titel}</div>)}</div>}
          </div>
          <div className="card"><h2>Unterlagen <Tag c={amp.farbe}>{amp.vor} von {amp.gesamt}</Tag></h2>
            {amp.zeilen.map((z) => <div key={z.name} className="row small" style={{ gap: 8, padding: '3px 0' }}><span className={'hdot ' + z.farbe} /><span className="grow">{z.name}</span><span className="muted">{z.status === 'liegt vor' ? 'liegt vor' : z.quelle === 'Eigentümer' ? 'von Ihnen benötigt' : z.status === 'angefordert' ? `angefordert bei ${z.quelle}` : 'wird angefordert'}</span></div>)}
          </div>
        </div>
        <div className="g2">
          <div className="card"><h2>Rückmeldungen aus Besichtigungen</h2>
            {fb.length ? fb.map((x, i) => <div key={i} className="small" style={{ padding: '4px 0', borderBottom: '1px solid var(--line)' }}><b>Interessent {i + 1}</b> · {new Date(x.datum + 'T12:00').toLocaleDateString('de-DE')} · Interesse {x.interesse || '–'} von 5{x.notiz ? <div className="muted">„{x.notiz}“</div> : null}</div>) : <div className="small muted">Noch keine Besichtigung protokolliert.</div>}
          </div>
          <div className="card"><h2>Kommende Termine</h2>
            {termine.length ? termine.map((e) => <div key={e.id} className="small" style={{ padding: '3px 0' }}>{new Date(e.tag + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })} {e.start} · {e.typ}</div>) : <div className="small muted">Keine Termine geplant.</div>}
          </div>
        </div>
        <div className="card"><h2>Wochenbericht (wird montags als Entwurf vorbereitet)</h2><pre className="small" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>{eigentuemerbericht(s, o, h)}</pre></div>
      </div>
    </div>
  );
}
