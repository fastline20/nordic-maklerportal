import { useStore, kontakt, objekt } from '../store.jsx';
import { Btn, PageHead, Tag, eur } from '../ui.jsx';
import { heute } from '../seed.js';

export default function Uebersicht() {
  const { s, go, upd, toast } = useStore();
  const h = heute();
  const termine = s.events.filter((e) => e.tag === h && e.status !== 'abgesagt').sort((a, b) => a.start.localeCompare(b.start));
  const faellig = s.tasks.filter((t) => !t.erledigt && t.faellig <= h);
  const ungelesen = s.threads.filter((t) => t.ungelesen);
  const aktiv = s.objects.filter((o) => ['Vermarktung', 'Besichtigung', 'Reserviert', 'Notar'].includes(o.status));
  const volumen = aktiv.reduce((a, o) => a + (o.preis || 0), 0);
  const offeneDeps = s.objects.flatMap((o) => (o.deps || []).filter((d) => d.status !== 'erfüllt').map((d) => ({ ...d, objekt: o })));
  const std = new Date().getHours();
  return (
    <div className="page">
      <PageHead title={(std < 11 ? 'Guten Morgen' : std < 18 ? 'Hallo' : 'Guten Abend') + ', Nele'} sub={new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
        <Btn onClick={() => go('kalender')}>Kalender</Btn><Btn p onClick={() => go('aufgaben', 'neu')}>+ Aufgabe</Btn>
      </PageHead>
      <div className="g4">
        <div className="card kpi" onClick={() => go('kalender')} style={{ cursor: 'pointer' }}><span>Termine heute</span><b>{termine.length}</b></div>
        <div className="card kpi" onClick={() => go('aufgaben')} style={{ cursor: 'pointer' }}><span>Aufgaben fällig</span><b>{faellig.length}</b></div>
        <div className="card kpi" onClick={() => go('kommunikation')} style={{ cursor: 'pointer' }}><span>Ungelesen</span><b>{ungelesen.length}</b></div>
        <div className="card kpi" onClick={() => go('objekte')} style={{ cursor: 'pointer' }}><span>In Vermarktung</span><b>{aktiv.length}</b><span>{eur(volumen)} Angebotsvolumen</span></div>
      </div>
      <div className="g3">
        <div className="card pad0"><div style={{ padding: '14px 14px 4px' }}><h2>Heute</h2></div>
          <div className="list">{termine.map((e) => <div key={e.id} className="li" onClick={() => go('kalender', e.tag, e.id)}><b className="mono">{e.start}</b><div className="grow"><div className="t">{e.titel}</div><div className="small muted">{e.mit}</div></div><Tag>{e.typ}</Tag></div>)}{!termine.length && <div className="empty">Keine Termine</div>}</div></div>
        <div className="card pad0"><div style={{ padding: '14px 14px 4px' }}><h2>Fällige Aufgaben</h2></div>
          <div className="list">{faellig.map((t) => (
            <div key={t.id} className="li">
              <input type="checkbox" aria-label="erledigt" onChange={() => { upd((n) => { const x = n.tasks.find((y) => y.id === t.id); x.erledigt = true; x.log.unshift({ t: 'jetzt', who: 'Nele', text: 'Erledigt' }); }); toast('Erledigt', { label: 'Rückgängig', fn: () => upd((n) => { n.tasks.find((y) => y.id === t.id).erledigt = false; }) }); }} />
              <div className="grow" onClick={() => go('aufgaben', t.id)}><div className="t">{t.titel}</div><div className="small muted">{t.objektId} {t.faellig < h ? '· überfällig' : ''}</div></div>
            </div>))}{!faellig.length && <div className="empty">Alles erledigt</div>}</div></div>
        <div className="card pad0"><div style={{ padding: '14px 14px 4px' }}><h2>Posteingang</h2></div>
          <div className="list">{ungelesen.map((th) => { const c = kontakt(s, th.contactId); const last = th.nachrichten.filter((n) => n.dir !== 'sys').at(-1); return (
            <div key={th.id} className="li" onClick={() => go('kommunikation', th.id)}><span className="dot" /><div className="grow"><div className="t">{c?.name || th.nummer}</div><div className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{last?.text}</div></div><Tag c="grau">{last?.kanal}</Tag></div>); })}{!ungelesen.length && <div className="empty">Nichts Neues</div>}</div></div>
      </div>
      <div className="g2">
        <div className="card"><h2>Abhängigkeiten und Bedingungen</h2>
          {offeneDeps.map((d) => <div key={d.id} className="row" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)', cursor: 'pointer' }} onClick={() => go('objekte', d.objekt.id, 'beteiligte')}><Tag c={d.art === 'Kette' ? 'gelb' : 'grau'}>{d.art}</Tag><div className="grow small">{d.text}</div><span className="small muted">{d.objekt.id}</span></div>)}
        </div>
        <div className="card"><h2>Zuletzt passiert</h2>
          {(s.aktivitaeten.length ? s.aktivitaeten : [{ t: 'heute 03:00', text: 'Lücken-Check der KI-Lösungen: 2 neue Entwürfe' }, { t: 'heute 03:14', text: 'Assistentin: Bauamt-Recherche für NI-1047 abgeschlossen' }]).slice(0, 8).map((a, i) => <div key={i} className="row small" style={{ padding: '5px 0', borderBottom: '1px solid var(--line)', cursor: a.ref ? 'pointer' : 'default' }} onClick={() => a.ref && go(...a.ref)}><span className="muted mono" style={{ width: 90 }}>{a.t}</span><span className="grow">{a.text}</span></div>)}
        </div>
      </div>
      <div className="card"><h2>Objekte im Blick</h2>
        <table className="t"><thead><tr><th>Objekt</th><th>Status</th><th className="right">Preis</th><th className="right">Aufrufe</th><th className="right">Anfragen</th><th className="right">Besichtigungen</th><th className="right">Tage</th></tr></thead><tbody>
          {s.objects.map((o) => <tr key={o.id} className="click" onClick={() => go('objekte', o.id)}><td><b>{o.id}</b> {o.titel}, {o.ort}</td><td><Tag>{o.status}</Tag></td><td className="right mono">{o.preis ? eur(o.preis) : o.wert ? <span className="muted">Wert {eur(o.wert.wert)}</span> : '–'}</td><td className="right">{o.views}</td><td className="right">{o.anfragen}</td><td className="right">{o.besichtigungen}</td><td className="right">{Math.round((Date.now() - new Date(o.seit)) / 864e5)}</td></tr>)}
        </tbody></table>
      </div>
    </div>
  );
}
