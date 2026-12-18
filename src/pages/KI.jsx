import { useState } from 'react';
import { useStore, uid, jetzt } from '../store.jsx';
import { Btn, Field, Input, Area, Modal, Tag, PageHead, Seg, Select } from '../ui.jsx';
import { heute } from '../seed.js';
import { neuerWunsch, wuenscheNachMonat, monatLabel, besprechungsMonat, agendaText, PRIORITAETEN } from '../lib/buero.js';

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
      <PageHead title="KI-Lösungen" sub="Für jeden wiederkehrenden Vorgang eine KI-Lösung. Jede Nacht sucht der Lücken-Check Vorgänge ohne Lösung und entwirft eine. Wünsche an die Entwicklung sammeln sich in einer Monatsliste und werden gemeinsam besprochen.">
        <span className="small muted technik">Letzter Lauf: {ki.letzterLauf}</span>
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
            <Tag c={l.status === 'entworfen' ? 'gelb' : ['an Entwicklung', 'auf der Liste'].includes(l.status) ? '' : 'grau'}>{l.status}</Tag>
            <Btn sm onClick={() => setSel(l)}>Ansehen</Btn>
            {l.status === 'entworfen' && <><Btn sm p onClick={() => { const h = heute(); upd((n) => { n.ki.luecken.find((x) => x.id === l.id).status = 'auf der Liste'; n.ki.wuensche = neuerWunsch(n.ki.wuensche, { titel: 'KI-Lösung: ' + l.titel, text: l.fund, prio: 'mittel', quelle: 'Lücken-Check' }, h, uid('wu')); }); toast(`Auf der Liste zur Besprechung im ${monatLabel(besprechungsMonat(heute()))}`); }}>Auf die Monatsliste</Btn><Btn sm ghost onClick={() => { upd((n) => { n.ki.luecken.find((x) => x.id === l.id).status = 'verworfen'; }); toast('Verworfen'); }}>Verwerfen</Btn></>}
          </div>
        ))}
      </div>
      <Wunschliste />
      <div className="g2">
        <div className="card col"><div className="row sp"><h2 style={{ margin: 0 }}>Katalog</h2><Seg value={filter} onChange={setFilter} options={[['alle', 'Alle'], ['aktiv', 'Aktiv'], ['Test', 'Test'], ['in Entwicklung', 'In Entw.']]} /></div>
          {kat.map((k) => <div key={k.id} className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 6 }}><div className="grow"><b className="small">{k.name}</b><div className="tiny muted technik">{k.text}</div></div><span className="tiny muted technik">{k.genutzt}×</span><Tag c={k.status === 'aktiv' ? 'gruen' : 'grau'}>{k.status}</Tag><Btn sm ghost onClick={() => { upd((n) => { const x = n.ki.katalog.find((y) => y.id === k.id); x.status = x.status === 'aktiv' ? 'pausiert' : 'aktiv'; }); }}>{k.status === 'aktiv' ? 'Pausieren' : 'Aktivieren'}</Btn></div>)}
        </div>
        <div className="card col"><h2>Bei der Entwicklung</h2>
          {ki.issues.map((i, n) => <div key={n} className="row small"><span className="grow">{i.titel}</span><Tag c={i.status === 'live' ? 'gruen' : 'grau'}>{i.status}</Tag></div>)}
          <p className="tiny muted technik" style={{ margin: 0 }}>Im Echtbetrieb: Issue im Repository des Portals, Umsetzung über Pull Request mit Prüfungen; nach dem Merge erscheint die Lösung im Katalog als „Test“.</p>
        </div>
      </div>
      {sel && <Modal title={sel.titel} onClose={() => setSel(null)}><div className="note">{sel.fund}</div><h3>Entworfener Lösungsweg</h3><Area rows={6} value={sel.plan} onChange={(v) => { setSel({ ...sel, plan: v }); upd((n) => { n.ki.luecken.find((x) => x.id === sel.id).plan = v; }); }} /><p className="tiny muted" style={{ margin: 0 }}>Der Entwurf lässt sich vor der Übergabe anpassen.</p></Modal>}
    </div>
  );
}

// P26 · Wünsche an die Entwicklung: Monatsliste mit Priorität statt sofortigem Versand
function Wunschliste() {
  const { s, upd, toast } = useStore();
  const h = heute();
  const [f, setF] = useState({ titel: '', text: '', prio: 'mittel' });
  const gruppen = wuenscheNachMonat(s.ki.wuensche || []);
  const aendern = (id, fn) => upd((n) => { const w = (n.ki.wuensche || []).find((x) => x.id === id); if (w) fn(w, n); });
  const hinzu = () => { upd((n) => { n.ki.wuensche = neuerWunsch(n.ki.wuensche, f, h, uid('wu')); }); setF({ titel: '', text: '', prio: 'mittel' }); toast(`Notiert für die Besprechung im ${monatLabel(besprechungsMonat(h))}`); };
  return (
    <div className="card col">
      <div><h2 style={{ margin: 0 }}>Wünsche an die Entwicklung</h2><div className="small muted">Nichts geht sofort raus. Alles sammelt sich hier und wird einmal im Monat gemeinsam besprochen; danach geht, was beschlossen ist, an die Entwicklung.</div></div>
      <div className="row wrap" style={{ alignItems: 'flex-end' }}>
        <div className="grow" style={{ minWidth: 200 }}><Field label="Wunsch"><Input value={f.titel} onChange={(v) => setF({ ...f, titel: v })} placeholder="z. B. Exposé direkt als PDF an Interessenten" onKeyDown={(e) => e.key === 'Enter' && f.titel.trim() && hinzu()} /></Field></div>
        <div className="grow" style={{ minWidth: 200 }}><Field label="Warum, wie oft? (optional)"><Input value={f.text} onChange={(v) => setF({ ...f, text: v })} /></Field></div>
        <Field label="Priorität"><Select value={f.prio} onChange={(v) => setF({ ...f, prio: v })} options={PRIORITAETEN} /></Field>
        <Btn p disabled={!f.titel.trim()} onClick={hinzu}>Auf die Liste</Btn>
      </div>
      {gruppen.map((g) => {
        const offen = g.liste.filter((w) => w.status !== 'besprochen').length;
        return (
          <div key={g.monat} className="col" style={{ gap: 4, borderTop: '1px solid var(--line)', paddingTop: 8 }}>
            <div className="row sp wrap"><b>Zur Besprechung im {monatLabel(g.monat)}</b><span className="row" style={{ gap: 6 }}><span className="small muted">{offen} offen</span><Btn sm ghost disabled={!offen} onClick={() => navigator.clipboard?.writeText(agendaText(g)).then(() => toast('Liste kopiert'), () => toast('Kopieren ging nicht'))}>Liste kopieren</Btn></span></div>
            {g.liste.map((w) => <div key={w.id} className="row wrap" style={{ opacity: w.status === 'besprochen' ? 0.6 : 1 }}>
              <select className="in sm" style={{ width: 96 }} value={w.prio} onChange={(e) => aendern(w.id, (x) => { x.prio = e.target.value; })} aria-label="Priorität">{PRIORITAETEN.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              <div className="grow"><b className="small">{w.titel}</b>{w.text && <div className="tiny muted">{w.text}</div>}<div className="tiny muted">{w.quelle} · {new Date(w.erstellt + 'T12:00').toLocaleDateString('de-DE')}{w.status === 'besprochen' ? ' · besprochen' : ''}{w.uebergeben ? ' · an die Entwicklung übergeben' : ''}</div></div>
              {w.status !== 'besprochen' ? <Btn sm onClick={() => aendern(w.id, (x) => { x.status = 'besprochen'; })}>Besprochen</Btn> : !w.uebergeben && <Btn sm onClick={() => { aendern(w.id, (x, n) => { x.uebergeben = true; n.ki.issues.unshift({ titel: x.titel, status: 'Issue angelegt' }); }); toast('An die Entwicklung übergeben (Simulation)'); }}>An die Entwicklung (Simulation)</Btn>}
              <Btn sm ghost onClick={() => upd((n) => { n.ki.wuensche = n.ki.wuensche.filter((x) => x.id !== w.id); })} aria-label="Entfernen">✕</Btn>
            </div>)}
          </div>
        );
      })}
      {!gruppen.length && <div className="small muted">Noch keine Wünsche. Der nächste Termin wäre im {monatLabel(besprechungsMonat(h))}.</div>}
    </div>
  );
}
