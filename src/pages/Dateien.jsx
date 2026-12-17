import { useRef, useState } from 'react';
import { useStore, kontakt, objekt, refName, uid, jetzt } from '../store.jsx';
import { Btn, Field, Select, Check, Confirm, Seg, Tag, PageHead, Modal, kb } from '../ui.jsx';
import { ablegen, oeffnen, rohdaten, loeschen } from '../lib/tresor.js';
import { heute } from '../seed.js';
import { erkenneDokument, benoetigteUnterlagen } from '../lib/extras.js';

const TYPEN = ['Kaufvertrag', 'Ausweis (GwG)', 'Erbschein', 'Vollmacht', 'Grundbuchauszug', 'Energieausweis', 'Teilungserklärung', 'Grundriss', 'Grundrisse', 'Flurkarte', 'Baulastenauskunft', 'Wohnflächenberechnung', 'Mietvertrag', 'Foto', 'Finanzierung', 'Modernisierung', 'Objektunterlage', 'Anhang'];
const SENSIBEL = ['Ausweis (GwG)', 'Erbschein', 'Finanzierung', 'Vollmacht'];

export default function Dateien() {
  const { s, upd, go, route, toast, log } = useStore();
  const [filter, setFilter] = useState('alle');
  const [obj, setObj] = useState('');
  const [over, setOver] = useState(false);
  const ref = useRef();
  const liste = s.files.filter((f) => (filter === 'papierkorb' ? f.papierkorb : !f.papierkorb) && (filter !== 'sensibel' || f.sensibel) && (!obj || f.links.some(([a, b]) => b === obj)));
  const sel = s.files.find((f) => f.id === route.id) || liste[0];
  const hoch = async (fl) => {
    for (const f of fl) {
      const id = uid('f'); const info = await ablegen(id, f);
      // Automation „Dokumenten-Eingang“: Art und Objekt aus dem Dateinamen, Unterlagen-Ampel nachziehen
      const auto = s.autos.find((a) => a.key === 'dokumente')?.an;
      const erk = erkenneDokument(f.name, s.objects.map((o) => o.id));
      const typ = auto ? erk.typ : 'Objektunterlage';
      const ziel = obj || (auto ? erk.objektId : null);
      upd((n) => {
        if (auto) {
          const ob = ziel && n.objects.find((o) => o.id === ziel);
          const passt = ob && benoetigteUnterlagen(ob).some(([name]) => name === typ);
          if (passt) (ob.unterlagen ||= {})[typ] = { status: 'liegt vor', datum: heute() };
          n.dokEingang.unshift({ t: jetzt(), name: f.name, typ, objektId: ziel, sensibel: erk.sensibel || SENSIBEL.includes(typ), ampel: !!passt });
        }
        n.files.unshift({ id, name: f.name, typ, groesse: info.groesse, hash: info.hash, echt: true, sensibel: erk.sensibel || SENSIBEL.includes(typ), links: ziel ? [['objekt', ziel]] : [], quelle: 'Upload', freigabe: SENSIBEL.includes(typ) ? 'nur Nele' : 'intern', frist: SENSIBEL.includes(typ) ? '5 Jahre (GwG § 8)' : 'mit dem Objekt', ki: !SENSIBEL.includes(typ), erstellt: heute(), protokoll: [jetzt() + ' verschlüsselt abgelegt (AES-GCM 256), SHA-256 ' + info.hash.slice(0, 12) + '…', ...(auto && erk.erkannt ? [jetzt() + ` erkannt als ${typ}${ziel ? ' für ' + ziel : ''}`] : [])] });
      });
      log('Datei abgelegt: ' + f.name, ['dateien', id]);
      go('dateien', id);
    }
    toast(`${fl.length} Datei(en) verschlüsselt abgelegt`);
  };
  return (
    <div className="page">
      <PageHead title="Dateien" sub="Alle Unterlagen verschlüsselt an einem Ort, verknüpft mit Kontakten, Objekten und Vorgängen. Sensible Dokumente sieht nur Nele, die KI liest sie nicht.">
        <Seg value={filter} onChange={setFilter} options={[['alle', 'Alle'], ['sensibel', 'Sensibel'], ['papierkorb', 'Papierkorb']]} />
        <Select value={obj} onChange={setObj} options={[['', 'Alle Objekte'], ...s.objects.map((o) => [o.id, o.id + ' ' + o.ort])]} />
        <Btn p onClick={() => ref.current.click()}>Hochladen</Btn>
        <input ref={ref} type="file" multiple hidden onChange={(e) => { hoch([...e.target.files]); e.target.value = ''; }} />
      </PageHead>
      <div className={'drop' + (over ? ' over' : '')} onClick={() => ref.current.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); hoch([...e.dataTransfer.files]); }}>
        Dateien hierher ziehen. Sie werden im Browser mit AES-GCM verschlüsselt, bevor sie gespeichert werden{obj ? ` und an ${obj} gehängt` : ''}.
      </div>
      <div className={'split' + (route.id ? ' sel' : '')} style={{ display: 'grid', gridTemplateColumns: '1fr minmax(320px, 420px)', gap: 16, alignItems: 'start' }}>
        <div className="card pad0">
          <table className="t"><thead><tr><th>Name</th><th>Art</th><th>Verknüpft mit</th><th className="right">Größe</th><th>Datum</th></tr></thead><tbody>
            {liste.map((f) => (
              <tr key={f.id} className="click" style={sel?.id === f.id ? { background: 'var(--petrol-l)' } : null} onClick={() => go('dateien', f.id)}>
                <td><b>{f.name}</b> {f.sensibel && <Tag c="rot">sensibel</Tag>} {f.echt && <Tag c="gruen">echt</Tag>}</td><td className="small">{f.typ}</td>
                <td className="small">{f.links.map(([a, b]) => (a === 'objekt' ? b : a === 'vorgang' ? 'Vorgang' : kontakt(s, b)?.name)).filter(Boolean).join(', ')}</td>
                <td className="right small">{kb(f.groesse)}</td><td className="small">{f.erstellt}</td>
              </tr>
            ))}
          </tbody></table>
          {!liste.length && <div className="empty">Keine Dateien.</div>}
        </div>
        <div className="split-d"><button className="mback" onClick={() => go('dateien')}>‹ Alle Dateien</button>{sel ? <Detail key={sel.id} f={sel} /> : <div className="card empty">Datei wählen</div>}</div>
      </div>
    </div>
  );
}

function Detail({ f }) {
  const { s, upd, go, toast, log } = useStore();
  const [roh, setRoh] = useState(null);
  const [del, setDel] = useState(false);
  const [neu, setNeu] = useState('');
  const [vorschau, setVorschau] = useState(null);
  const u = (fn) => upd((n) => fn(n.files.find((x) => x.id === f.id)));
  const open = async () => {
    let blob = f.echt ? await oeffnen(f.id) : null;
    if (!blob) blob = new Blob([`Musterdatei „${f.name}“\n\nIm Prototyp liegt zu den Musterdaten kein Inhalt vor.\nLade eine eigene Datei hoch: Sie wird verschlüsselt gespeichert und hier entschlüsselt geöffnet.`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    setVorschau({ url, mime: blob.type, text: /^text|json/.test(blob.type) ? await blob.text() : null });
    u((x) => { x.protokoll.unshift(jetzt() + ' geöffnet von Nele'); });
  };
  const zeigeRoh = async () => setRoh(f.echt ? (await rohdaten(f.id)) || 'nicht gefunden' : 'Musterdatei ohne gespeicherten Inhalt');
  const optionen = [...s.objects.map((o) => ['objekt:' + o.id, '⌂ ' + o.id + ' ' + o.ort]), ...s.contacts.map((c) => ['kontakt:' + c.id, '☺ ' + c.name]), ...s.deals.map((d) => ['vorgang:' + d.id, '➜ ' + d.titel])];
  return (
    <div className="card col">
      <div><h2 style={{ marginBottom: 2 }}>{f.name}</h2><div className="small muted">{kb(f.groesse)} · {f.quelle} · {f.erstellt}</div></div>
      <div className="row wrap"><Btn p onClick={open}>Öffnen</Btn><Btn onClick={zeigeRoh}>Gespeicherte Bytes</Btn>{f.papierkorb ? <><Btn onClick={() => { u((x) => { x.papierkorb = false; x.protokoll.unshift(jetzt() + ' wiederhergestellt'); }); toast('Wiederhergestellt'); }}>Wiederherstellen</Btn><Btn danger ghost onClick={() => setDel(true)}>Endgültig löschen</Btn></> : <Btn ghost danger onClick={() => { u((x) => { x.papierkorb = true; x.protokoll.unshift(jetzt() + ' in den Papierkorb'); }); toast('In den Papierkorb', { label: 'Rückgängig', fn: () => u((x) => { x.papierkorb = false; }) }); }}>Papierkorb</Btn>}</div>
      {roh && <div className="note small" style={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>{f.echt ? 'Verschlüsselt gespeichert (erste 48 Byte): ' : ''}{roh}</div>}
      <div className="g2">
        <Field label="Art"><Select value={f.typ} onChange={(v) => u((x) => { x.typ = v; if (SENSIBEL.includes(v)) { x.sensibel = true; x.ki = false; } })} options={TYPEN} /></Field>
        <Field label="Freigabe"><Select value={f.freigabe} onChange={(v) => u((x) => { x.freigabe = v; x.protokoll.unshift(jetzt() + ' Freigabe: ' + v); })} options={['nur Nele', 'nur Nele und Notar', 'intern', 'Datenraum ' + (f.links.find((l) => l[0] === 'objekt')?.[1] || ''), 'öffentlich im Exposé']} /></Field>
      </div>
      <Check checked={f.sensibel} onChange={(v) => u((x) => { x.sensibel = v; if (v) x.ki = false; x.protokoll.unshift(jetzt() + (v ? ' als sensibel markiert' : ' nicht mehr sensibel')); })}>Sensibel (Ausweis, Finanzen, Erbschein)</Check>
      <Check checked={f.ki} onChange={(v) => { if (v && f.sensibel) { toast('Sensible Dateien liest die KI nicht.'); return; } u((x) => { x.ki = v; }); }}>Darf von der Assistentin gelesen werden</Check>
      <div className="small">Aufbewahrung: {f.frist}{f.hash ? <><br />Prüfsumme SHA-256: <span className="mono">{f.hash.slice(0, 24)}…</span></> : null}</div>
      <h3>Verknüpft mit</h3>
      {f.links.map(([a, b], i) => <div key={i} className="row"><Btn sm onClick={() => go(a === 'objekt' ? 'objekte' : a === 'vorgang' ? 'vorgaenge' : 'kontakte', b)}>{a === 'objekt' ? '⌂ ' + b : a === 'vorgang' ? '➜ ' + (s.deals.find((d) => d.id === b)?.titel || b) : '☺ ' + refName(s, b)}</Btn><Btn sm ghost onClick={() => u((x) => { x.links.splice(i, 1); })}>✕</Btn></div>)}
      <div className="row"><Select value={neu} onChange={setNeu} options={[['', 'Verknüpfen mit …'], ...optionen]} /><Btn disabled={!neu} onClick={() => { const [a, b] = neu.split(':'); u((x) => { if (!x.links.some((l) => l[1] === b)) x.links.push([a, b]); x.protokoll.unshift(jetzt() + ' verknüpft mit ' + b); }); setNeu(''); toast('Verknüpft'); }}>+</Btn></div>
      <h3>Protokoll</h3>
      {f.protokoll.map((p, i) => <div key={i} className="small muted">{p}</div>)}
      {vorschau && <Modal wide title={f.name + ' (entschlüsselt)'} onClose={() => { URL.revokeObjectURL(vorschau.url); setVorschau(null); }}>
        {vorschau.text != null ? <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{vorschau.text}</pre> : /^image/.test(vorschau.mime) ? <img src={vorschau.url} alt={f.name} style={{ maxWidth: '100%' }} /> : /pdf/.test(vorschau.mime) ? <iframe title={f.name} src={vorschau.url} style={{ width: '100%', height: '70vh', border: 0 }} /> : <div className="muted">Vorschau für diesen Dateityp gibt es im Prototyp nicht. Die Datei ist entschlüsselt ({kb(f.groesse)}).</div>}
      </Modal>}
      {del && <Confirm text={`„${f.name}“ endgültig löschen? Das lässt sich nicht rückgängig machen. Gesetzliche Aufbewahrungsfristen prüfen (${f.frist}).`} onClose={() => setDel(false)} onYes={async () => { if (f.echt) await loeschen(f.id); upd((n) => { n.files = n.files.filter((x) => x.id !== f.id); }); log('Datei endgültig gelöscht: ' + f.name); go('dateien'); toast('Endgültig gelöscht'); }} />}
    </div>
  );
}
