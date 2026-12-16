import { useState } from 'react';
import { useStore, uid, jetzt } from '../store.jsx';
import { Btn, Field, Input, Area, Modal, Tag, PageHead, Seg } from '../ui.jsx';

const KANDIDATEN = [
  { titel: 'Mieterauskunft vor Verkauf vermieteter Objekte', fund: '2-mal in Aufgaben von Hand (NI-1049).', plan: '1. Mietvertrag aus Dateien lesen\n2. Mieter-Selbstauskunft und Besichtigungsfenster anfragen (§ 555a BGB beachten)\n3. Antwort zuordnen, Termine vorschlagen' },
  { titel: 'Vorkaufsrecht der Gemeinde prüfen', fund: 'In 2 Kaufvertragsentwürfen erwähnt.', plan: '1. Gemeinde aus Adresse\n2. Negativattest beim Notar anstoßen\n3. Frist überwachen' },
  { titel: 'Altlastenauskunft für Grundstücke', fund: '1-mal bei NI-1045 angefragt.', plan: '1. Flurstück\n2. Anfrage an Bodenschutzbehörde des Kreises\n3. Ergebnis im Exposé-Check' }
];

export default function KI() {
  const { s, upd, toast, log } = useStore();
  const [laeuft, setLaeuft] = useState(false);
  const [filter, setFilter] = useState('alle');
  const [sel, setSel] = useState(null);
  const pruefen = () => {
    setLaeuft(true);
    setTimeout(() => {
      const neu = KANDIDATEN.find((k) => !s.ki.luecken.some((l) => l.titel === k.titel));
      upd((n) => { n.ki.letzterLauf = jetzt(); if (neu) n.ki.luecken.unshift({ id: uid('g'), ...neu, status: 'entworfen' }); });
      log('Lücken-Check ausgeführt' + (neu ? ': neue Lösung entworfen' : ''), ['ki']);
      toast(neu ? `Neue Lücke gefunden: „${neu.titel}“, Lösung entworfen` : 'Keine neuen Lücken gefunden');
      setLaeuft(false);
    }, 900);
  };
  const ki = s.ki;
  const kat = ki.katalog.filter((k) => filter === 'alle' || k.status === filter);
  return (
    <div className="page">
      <PageHead title="KI-Lösungen" sub="Für jeden wiederkehrenden Vorgang eine KI-Lösung. Jede Nacht sucht der Lücken-Check Vorgänge ohne Lösung, entwirft eine und gibt sie an die Entwicklung.">
        <span className="small muted">Letzter Lauf: {ki.letzterLauf}</span>
        <Btn p onClick={pruefen}>{laeuft ? 'Prüfe Vorgänge …' : 'Lücken-Check jetzt'}</Btn>
      </PageHead>
      <div className="g3">
        <div className="card kpi"><span>Aktive Lösungen</span><b>{ki.katalog.filter((k) => k.status === 'aktiv').length}</b></div>
        <div className="card kpi"><span>Genutzt in 30 Tagen</span><b>{ki.katalog.reduce((a, k) => a + k.genutzt, 0)}</b></div>
        <div className="card kpi"><span>Offene Entwürfe</span><b>{ki.luecken.filter((l) => l.status === 'entworfen').length}</b></div>
      </div>
      <div className="card col"><h2>Gefundene Lücken</h2>
        {ki.luecken.map((l) => (
          <div key={l.id} className="row wrap" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>
            <div className="grow"><b>{l.titel}</b><div className="small muted">{l.fund}</div></div>
            <Tag c={l.status === 'entworfen' ? 'gelb' : l.status === 'an Entwicklung' ? '' : 'grau'}>{l.status}</Tag>
            <Btn sm onClick={() => setSel(l)}>Ansehen</Btn>
            {l.status === 'entworfen' && <><Btn sm p onClick={() => { upd((n) => { n.ki.luecken.find((x) => x.id === l.id).status = 'an Entwicklung'; n.ki.issues.unshift({ titel: 'KI-Lösung: ' + l.titel, status: 'Issue angelegt' }); }); toast('An die Entwicklung übergeben (simuliert: GitHub-Issue mit Plan)'); }}>An Entwicklung</Btn><Btn sm ghost onClick={() => { upd((n) => { n.ki.luecken.find((x) => x.id === l.id).status = 'verworfen'; }); toast('Verworfen'); }}>Verwerfen</Btn></>}
          </div>
        ))}
      </div>
      <div className="g2">
        <div className="card col"><div className="row sp"><h2 style={{ margin: 0 }}>Katalog</h2><Seg value={filter} onChange={setFilter} options={[['alle', 'Alle'], ['aktiv', 'Aktiv'], ['Test', 'Test'], ['in Entwicklung', 'In Entw.']]} /></div>
          {kat.map((k) => <div key={k.id} className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 6 }}><div className="grow"><b className="small">{k.name}</b><div className="tiny muted">{k.text}</div></div><span className="tiny muted">{k.genutzt}×</span><Tag c={k.status === 'aktiv' ? 'gruen' : 'grau'}>{k.status}</Tag><Btn sm ghost onClick={() => { upd((n) => { const x = n.ki.katalog.find((y) => y.id === k.id); x.status = x.status === 'aktiv' ? 'pausiert' : 'aktiv'; }); }}>{k.status === 'aktiv' ? 'Pausieren' : 'Aktivieren'}</Btn></div>)}
        </div>
        <div className="card col"><h2>Bei der Entwicklung</h2>
          {ki.issues.map((i, n) => <div key={n} className="row small"><span className="grow">{i.titel}</span><Tag c={i.status === 'live' ? 'gruen' : 'grau'}>{i.status}</Tag></div>)}
          <p className="tiny muted" style={{ margin: 0 }}>Im Echtbetrieb: Issue im Repository des Portals, Umsetzung über Pull Request mit Prüfungen; nach dem Merge erscheint die Lösung im Katalog als „Test“.</p>
        </div>
      </div>
      {sel && <Modal title={sel.titel} onClose={() => setSel(null)}><div className="note">{sel.fund}</div><h3>Entworfener Lösungsweg</h3><Area rows={6} value={sel.plan} onChange={(v) => { setSel({ ...sel, plan: v }); upd((n) => { n.ki.luecken.find((x) => x.id === sel.id).plan = v; }); }} /><p className="tiny muted" style={{ margin: 0 }}>Der Entwurf lässt sich vor der Übergabe anpassen.</p></Modal>}
    </div>
  );
}
