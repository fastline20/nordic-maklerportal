import { useState } from 'react';
import { useStore, kontakt, jetzt } from '../store.jsx';
import { Btn, PageHead, Tag, Select, Confirm, Tabs } from '../ui.jsx';
import { heute } from '../seed.js';
import { auskunft, anonymisieren } from '../lib/runde6.js';
import { loeschFaellig, fristen, fristText, auftragsverarbeiter, avvUebersicht, eigeneDaten, AVV_STATUS } from '../lib/datenschutz.js';

const fmt = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString('de-DE') : '–');

// 13 · DSGVO-Cockpit: Einwilligungen, Löschfristen, Auskunft und Löschung auf Knopfdruck
export default function Datenschutz() {
  const { s, upd, toast, go } = useStore();
  const h = heute();
  const [tab, setTab] = useState('grundlagen');
  const [wer, setWer] = useState('');
  const [loesch, setLoesch] = useState(null);
  const faellig = loeschFaellig(s, h);
  const vorschlaege = faellig.interessenten;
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
        <div className="kpi"><span>Löschung fällig</span><b>{vorschlaege.length}</b><span>Interessenten {fristText(faellig.tageInteressent)} ohne Kontakt</span></div>
        <div className="kpi"><span>Anfragen erledigt</span><b>{s.dsgvo.anfragen.length}</b></div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[['grundlagen', 'Grundlagen'], ['fristen', `Löschfristen (${vorschlaege.length + faellig.rechnungen.length})`], ['einwilligung', 'Einwilligungen'], ['anfrage', 'Auskunft und Löschung'], ['protokoll', 'Protokoll']]} />
      {tab === 'fristen' && <div className="card pad0 list">{vorschlaege.map(({ c, tage, gwg }) => <div key={c.id} className="li" style={{ cursor: 'default' }}><div className="grow"><div className="t click" onClick={() => go('kontakte', c.id)}>{c.name}</div><div className="small muted">{c.typ} · letzter Kontakt vor {Math.round(tage / 30)} Monaten{gwg ? ' · GwG-Unterlagen: 5 Jahre aufbewahren, dann löschen' : ''}</div></div><Btn sm onClick={() => setLoesch(c)}>Anonymisieren</Btn></div>)}{faellig.rechnungen.map((r) => <div key={r.id || r.nr} className="li" style={{ cursor: 'default' }}><div className="grow"><div className="t">Rechnung {r.nr}</div><div className="small muted">Aufbewahrungsfrist ({fristText(faellig.tageRechnung)} ab Jahresende) abgelaufen: Beleg kann vernichtet werden, vorher mit der Steuerberatung abstimmen</div></div></div>)}{!vorschlaege.length && !faellig.rechnungen.length && <div className="empty">Nichts fällig</div>}<div className="tiny muted" style={{ padding: '8px 14px' }}>Der Fristenwächter nutzt die Fristen aus „Grundlagen“.</div></div>}
      {tab === 'grundlagen' && <Grundlagen />}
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

// 4.7 · Grundlagen: Auftragsverarbeiter, Lösch- und Aufbewahrungsfristen, was das Portal selbst speichert
function Grundlagen() {
  const { s, upd, toast } = useStore();
  const av = auftragsverarbeiter(s);
  const z = avvUebersicht(av);
  const fr = fristen(s);
  const jahreAnzeige = (tage) => Math.round((tage / 365) * 100) / 100;
  const setzeFrist = (f, jahre) => { const v = Number(String(jahre).replace(',', '.')); if (isNaN(v) || v < 0 || v === jahreAnzeige(f.tage)) return; upd((n) => { n.dsgvo.fristen ||= {}; n.dsgvo.fristen[f.id] = Math.round(v * 365); }); };
  return (
    <>
      <div className="card pad0 tscroll">
        <div style={{ padding: '14px 16px 0' }}><h2 style={{ margin: 0 }}>Auftragsverarbeiter</h2><div className="small muted">Dienste, die im Auftrag personenbezogene Daten verarbeiten. Für jeden braucht es einen Vertrag zur Auftragsverarbeitung (AVV, Art. 28 DSGVO). Stand: {z.ja} liegen vor, {z.offen} offen, {z.nein} fehlen.</div></div>
        <table className="t"><thead><tr><th>Dienst</th><th>Wofür</th><th>Daten</th><th>Sitz / Region</th><th>AVV liegt vor</th></tr></thead><tbody>
          {av.map((a) => <tr key={a.id}><td><b>{a.name}</b>{a.geplant && <> <Tag c="grau">geplant</Tag></>}</td><td className="small" style={{ whiteSpace: 'normal' }}>{a.zweck}</td><td className="small" style={{ whiteSpace: 'normal' }}>{a.daten}</td><td className="small" style={{ whiteSpace: 'normal' }}>{a.ort}</td>
            <td><select className="in sm" value={a.avv} onChange={(e) => { upd((n) => { n.dsgvo.avv ||= {}; n.dsgvo.avv[a.id] = e.target.value; }); toast(`${a.name}: AVV ${AVV_STATUS.find((x) => x[0] === e.target.value)[1]}`); }} aria-label={`AVV ${a.name}`}>{AVV_STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td></tr>)}
        </tbody></table>
        <div className="tiny muted" style={{ padding: '0 16px 12px' }}>Bei Diensten mit Sitz in den USA zusätzlich prüfen: Datenschutzrahmen EU-USA oder Standardvertragsklauseln, Serverregion EU, beim KI-Anbieter keine Nutzung der Daten zum Training.</div>
      </div>
      <div className="card pad0 tscroll">
        <div style={{ padding: '14px 16px 0' }}><h2 style={{ margin: 0 }}>Lösch- und Aufbewahrungsfristen</h2><div className="bu-hinweis" style={{ marginTop: 6 }}>Alle Werte sind ein <b>Vorschlag, mit der Datenschutzberatung festlegen</b>. Gesetzliche Aufbewahrungspflichten gehen vor; Grundlage steht dabei.</div></div>
        <table className="t"><thead><tr><th>Datenart</th><th className="right">Frist (Jahre)</th><th>Grundlage</th><th></th></tr></thead><tbody>
          {fr.map((f) => <tr key={f.id}><td style={{ whiteSpace: 'normal' }}><b className="small">{f.datenart}</b>{f.waechter && <div className="tiny muted">vom Fristenwächter genutzt</div>}</td>
            <td className="right">{f.tage === 0 && !f.angepasst ? <span className="small muted">mit dem Kontakt</span> : <input key={f.tage} className="in sm bu-in" inputMode="decimal" defaultValue={String(jahreAnzeige(f.tage)).replace('.', ',')} onBlur={(e) => setzeFrist(f, e.target.value)} aria-label={`Frist ${f.datenart} in Jahren`} />}</td>
            <td className="small" style={{ whiteSpace: 'normal' }}>{f.grundlage}</td>
            <td>{f.angepasst ? <Tag c="gelb">angepasst</Tag> : <Tag c="grau">Vorschlag</Tag>}</td></tr>)}
        </tbody></table>
        <div className="row" style={{ padding: '0 16px 12px' }}><Btn sm onClick={() => upd((n) => { n.dsgvo.fristen = {}; })}>Vorschläge wiederherstellen</Btn></div>
      </div>
      <div className="card pad0 tscroll">
        <div style={{ padding: '14px 16px 0' }}><h2 style={{ margin: 0 }}>Was das Portal selbst speichert</h2><div className="small muted">PropStack bleibt führend. Das Portal speichert aber auch eigene Daten, die es in PropStack nicht gibt. Die gehören ins Verzeichnis der Verarbeitungstätigkeiten und in das Löschkonzept.</div></div>
        <table className="t"><thead><tr><th>Daten</th><th className="right">Anzahl jetzt</th><th>Wo</th></tr></thead><tbody>
          {eigeneDaten(s).map((d) => <tr key={d.art}><td><b className="small">{d.art}</b></td><td className="right mono">{d.anzahl}</td><td className="small" style={{ whiteSpace: 'normal' }}>{d.wo}</td></tr>)}
        </tbody></table>
      </div>
    </>
  );
}
