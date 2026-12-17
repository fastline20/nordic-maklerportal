import { useState } from 'react';
import { useStore, kontakt, jetzt } from '../store.jsx';
import { Btn, PageHead, Tag, Select, Confirm, Tabs } from '../ui.jsx';
import { heute } from '../seed.js';
import { loeschVorschlaege, auskunft, anonymisieren, FRIST_INTERESSENT_TAGE } from '../lib/runde6.js';

const fmt = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString('de-DE') : '–');

// 13 · DSGVO-Cockpit: Einwilligungen, Löschfristen, Auskunft und Löschung auf Knopfdruck
export default function Datenschutz() {
  const { s, upd, toast, go } = useStore();
  const h = heute();
  const [tab, setTab] = useState('fristen');
  const [wer, setWer] = useState('');
  const [loesch, setLoesch] = useState(null);
  const vorschlaege = loeschVorschlaege(s, h);
  const mitEinw = s.contacts.filter((c) => c.einwilligung);
  const ohne = s.contacts.filter((c) => c.werbung && !c.einwilligung);
  const exportieren = (cid) => {
    const daten = auskunft(s, cid);
    const blob = new Blob([JSON.stringify(daten, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `auskunft-${cid}-${h}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    upd((n) => { n.dsgvo.anfragen.unshift({ t: jetzt(), art: 'Auskunft (Art. 15)', contactId: cid, frist: h, erledigt: true }); });
    toast('Auskunft erstellt; Versand an die Person über einen sicheren Weg');
  };
  const anonym = (c) => {
    upd((n) => { const i = n.contacts.findIndex((x) => x.id === c.id); n.contacts[i] = anonymisieren(n.contacts[i]); n.threads = n.threads.filter((t) => t.contactId !== c.id); n.suchprofile = n.suchprofile.filter((p) => p.contactId !== c.id); n.dsgvo.geloescht.unshift({ t: jetzt(), id: c.id, grund: c.gwg === 'geprüft' ? 'anonymisiert, GwG-Unterlagen bleiben 5 Jahre gesperrt' : 'anonymisiert' }); });
    toast('Kontakt anonymisiert, Nachrichten und Suchprofile entfernt');
    setLoesch(null);
  };
  return (
    <div className="page">
      <PageHead title="Datenschutz" sub="Einwilligungen nachweisen, Löschfristen im Blick, Auskunft und Löschung auf Knopfdruck. Fristen als Vorschlag; verbindlich regelt sie das Löschkonzept." />
      <div className="g3">
        <div className="kpi"><span>Einwilligungen mit Nachweis</span><b>{mitEinw.length}</b></div>
        <div className="kpi"><span>Löschung fällig</span><b>{vorschlaege.length}</b><span>Interessenten {Math.round(FRIST_INTERESSENT_TAGE / 365)} Jahre ohne Kontakt</span></div>
        <div className="kpi"><span>Anfragen erledigt</span><b>{s.dsgvo.anfragen.length}</b></div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[['fristen', `Löschfristen (${vorschlaege.length})`], ['einwilligung', 'Einwilligungen'], ['anfrage', 'Auskunft und Löschung'], ['protokoll', 'Protokoll']]} />
      {tab === 'fristen' && <div className="card pad0 list">{vorschlaege.map(({ c, tage, gwg }) => <div key={c.id} className="li" style={{ cursor: 'default' }}><div className="grow"><div className="t click" onClick={() => go('kontakte', c.id)}>{c.name}</div><div className="small muted">{c.typ} · letzter Kontakt vor {Math.round(tage / 30)} Monaten{gwg ? ' · GwG-Unterlagen: 5 Jahre aufbewahren, dann löschen' : ''}</div></div><Btn sm onClick={() => setLoesch(c)}>Anonymisieren</Btn></div>)}{!vorschlaege.length && <div className="empty">Nichts fällig</div>}</div>}
      {tab === 'einwilligung' && <div className="card pad0 tscroll"><table className="t"><thead><tr><th>Kontakt</th><th>Wofür</th><th>Quelle</th><th className="right">seit</th></tr></thead><tbody>
        {mitEinw.map((c) => <tr key={c.id}><td>{c.name}</td><td className="small">{c.einwilligung.wortlaut}</td><td>{c.einwilligung.quelle}</td><td className="right mono">{fmt(c.einwilligung.datum)}</td></tr>)}
        {ohne.map((c) => <tr key={c.id}><td>{c.name}</td><td colSpan={3}><Tag c="rot">Werbung erlaubt, aber kein Nachweis</Tag></td></tr>)}
      </tbody></table></div>}
      {tab === 'anfrage' && <div className="card col">
        <div className="small">Eine Person fragt, was über sie gespeichert ist (Art. 15) oder möchte gelöscht werden (Art. 17). Frist: ein Monat.</div>
        <div className="row wrap"><Select value={wer} onChange={setWer} options={[['', 'Kontakt wählen'], ...s.contacts.filter((c) => !c.anonymisiert).map((c) => [c.id, c.name])]} /><Btn disabled={!wer} onClick={() => exportieren(wer)}>Auskunft erstellen</Btn><Btn danger ghost disabled={!wer} onClick={() => setLoesch(kontakt(s, wer))}>Löschen</Btn></div>
        {wer && <pre className="small" style={{ whiteSpace: 'pre-wrap', maxHeight: 260, overflow: 'auto', background: 'var(--bg)', padding: 10, borderRadius: 8 }}>{JSON.stringify(auskunft(s, wer), null, 2).slice(0, 1800)}…</pre>}
      </div>}
      {tab === 'protokoll' && <div className="card">{[...s.dsgvo.anfragen.map((a) => `${a.t} · ${a.art} · ${kontakt(s, a.contactId)?.name || a.contactId}`), ...s.dsgvo.geloescht.map((g) => `${g.t} · Löschung ${g.id} · ${g.grund}`)].map((x, i) => <div key={i} className="small">{x}</div>)}{!s.dsgvo.anfragen.length && !s.dsgvo.geloescht.length && <div className="small muted">Noch keine Einträge.</div>}</div>}
      {loesch && <Confirm text={`${loesch.name} anonymisieren? Name, Kontaktdaten, Nachrichten und Suchprofile werden entfernt. ${loesch.gwg === 'geprüft' ? 'Die GwG-Unterlagen bleiben 5 Jahre gesperrt erhalten.' : ''} Das lässt sich nicht rückgängig machen.`} yes="Anonymisieren" onYes={() => anonym(loesch)} onClose={() => setLoesch(null)} />}
    </div>
  );
}
