import { useState } from 'react';
import { useStore, kontakt, objekt, uid, jetzt } from '../store.jsx';
import { Btn, Field, Input, Modal, Seg, Tag, PageHead, Check, eur } from '../ui.jsx';
import { passung, treffer } from '../lib/match.js';
import { suchkundenText } from '../lib/texte.js';
import { sammelEmpfaenger, kanalFuer } from '../lib/einwilligung.js';

const ARTEN = ['Einfamilienhaus', 'Doppelhaushälfte', 'Reihenendhaus', 'Reihenmittelhaus', 'Etagenwohnung', 'Grundstück'];
const ORTE = ['Kiel', 'Eckernförde', 'Rendsburg', 'Gettorf'];

export default function Suchkunden() {
  const { s, upd, go, route, toast, log } = useStore();
  const [ansicht, setAnsicht] = useState(objekt(s, route.id) ? 'objekt' : 'kunden');
  const [edit, setEdit] = useState(null);
  const [sammel, setSammel] = useState(false);
  const objId = objekt(s, route.id) ? route.id : 'NI-1042';
  const o = objekt(s, objId);
  const senden = (c, ob) => {
    upd((n) => { let th = n.threads.find((t) => t.contactId === c.id); if (!th) { th = { id: uid('th'), contactId: c.id, ordner: 'Posteingang', ungelesen: false, objektId: ob.id, nachrichten: [] }; n.threads.unshift(th); } th.nachrichten.push({ id: uid('n'), kanal: 'Mail', dir: 'out', zeit: jetzt(), text: suchkundenText({ c, o: ob, profil: n.suchprofile.find((p) => p.contactId === c.id) }) }); (n.angebote ||= []).push(c.id + ':' + ob.id); });
    log(`Angebot ${ob.id} an ${c.name} (simuliert)`, ['suchkunden', ob.id]); toast(`Angebot an ${c.name} gesendet (simuliert)`);
  };
  const angeboten = (cid, oid) => (s.angebote || []).includes(cid + ':' + oid);
  return (
    <div className="page">
      <PageHead title="Suchkunden" sub="Suchprofile mit Abgleich gegen alle Objekte. Jeder Treffer zeigt, warum er passt.">
        <Seg value={ansicht} onChange={setAnsicht} options={[['kunden', 'Nach Suchkunde'], ['objekt', 'Nach Objekt']]} />
        <Btn p onClick={() => setEdit({ id: '', contactId: s.contacts.find((c) => c.typ === 'Suchkunde')?.id, arten: ['Einfamilienhaus'], orte: ['Kiel'], preisMax: 450000, wfMin: 100, zimmerMin: 4, aktiv: true })}>+ Suchprofil</Btn>
      </PageHead>
      {ansicht === 'kunden' ? (
        <div className="col">
          {s.suchprofile.map((p) => { const c = kontakt(s, p.contactId); const t = treffer(s, p); return (
            <div key={p.id} className="card">
              <div className="row sp wrap"><div><b style={{ cursor: 'pointer' }} onClick={() => go('kontakte', c?.id)}>{c?.name}</b> <span className="small muted">{p.arten.join(', ')} · {p.orte.join(', ')} · bis {eur(p.preisMax)} · ab {p.wfMin} m² · ab {p.zimmerMin} Zi.</span></div>
                <div className="row"><Check checked={p.aktiv} onChange={(v) => upd((n) => { n.suchprofile.find((x) => x.id === p.id).aktiv = v; })}>aktiv</Check><Btn sm onClick={() => setEdit(p)}>Bearbeiten</Btn></div></div>
              <div className="col" style={{ marginTop: 8, gap: 6 }}>
                {t.map(({ o: ob, p: pa }) => (
                  <div key={ob.id} className="row wrap" style={{ borderTop: '1px solid var(--line)', paddingTop: 6 }}>
                    <b style={{ width: 44 }} className="mono">{pa.punkte}%</b>
                    <div className="grow"><span style={{ cursor: 'pointer' }} onClick={() => go('objekte', ob.id)}><b>{ob.id}</b> {ob.titel}, {ob.ort}, {eur(ob.preis)}</span>
                      <div className="row wrap" style={{ gap: 4 }}>{pa.gruende.map(([g, ok]) => <Tag key={g} c={ok ? 'gruen' : ok === null ? 'gelb' : 'rot'}>{g}</Tag>)}</div></div>
                    {angeboten(c.id, ob.id) ? <Tag c="grau">angeboten</Tag> : <Btn sm disabled={!p.aktiv} onClick={() => senden(c, ob)}>Angebot senden</Btn>}
                  </div>
                ))}
                {!t.length && <div className="small muted">Kein passendes Objekt. Neue Objekte werden automatisch abgeglichen.</div>}
              </div>
            </div>); })}
        </div>
      ) : (
        <div className="card col">
          <div className="row wrap">{s.objects.filter((x) => x.preis).map((x) => <Btn key={x.id} sm p={x.id === objId} onClick={() => go('suchkunden', x.id)}>{x.id} {x.ort}</Btn>)}</div>
          {o && <>
            <h2>{o.titel}, {o.ort} · {eur(o.preis)}</h2>
            <table className="t"><thead><tr><th>Suchkunde</th><th>Passung</th><th>Gründe</th><th></th></tr></thead><tbody>
              {s.suchprofile.map((p) => ({ p, c: kontakt(s, p.contactId), pa: passung(p, o) })).filter((x) => x.pa).sort((a, b) => b.pa.punkte - a.pa.punkte).map(({ p, c, pa }) => (
                <tr key={p.id}><td>{c?.name}</td><td><div className="progress" style={{ width: 90 }}><div style={{ width: pa.punkte + '%' }} /></div><span className="small">{pa.punkte} %</span></td><td>{pa.gruende.map(([g, ok]) => <Tag key={g} c={ok ? 'gruen' : ok === null ? 'gelb' : 'rot'}>{g}</Tag>)}</td>
                  <td>{angeboten(c.id, o.id) ? <Tag c="grau">angeboten</Tag> : !kanalFuer(c).ok ? <span title={kanalFuer(c).grund}><Tag c="grau">ohne Einwilligung</Tag></span> : <Btn sm disabled={pa.punkte < 40 || !p.aktiv} onClick={() => senden(c, o)}>Angebot senden</Btn>}</td></tr>
              ))}
            </tbody></table>
            <div className="row wrap"><Btn p onClick={() => setSammel(true)}>An alle ab 60 % anbieten</Btn><span className="tiny muted">Nur Kontakte mit gültiger Einwilligung für Mail oder WhatsApp; ein gemeinsamer Freigabeschritt.</span></div>
          </>}
        </div>
      )}
      {edit && <ProfilForm p={edit} onClose={() => setEdit(null)} />}
      {sammel && o && <Sammelversand o={o} onClose={() => setSammel(false)} />}
    </div>
  );
}

function ProfilForm({ p, onClose }) {
  const { s, upd, toast } = useStore();
  const [f, setF] = useState(structuredClone(p));
  const tog = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const ok = () => { upd((n) => { if (f.id) Object.assign(n.suchprofile.find((x) => x.id === f.id), f); else n.suchprofile.push({ ...f, id: uid('s') }); }); toast('Suchprofil gespeichert; Abgleich läuft'); onClose(); };
  return (
    <Modal title="Suchprofil" onClose={onClose} footer={<>{f.id && <Btn danger ghost onClick={() => { upd((n) => { n.suchprofile = n.suchprofile.filter((x) => x.id !== f.id); }); onClose(); }}>Löschen</Btn>}<span className="grow" /><Btn onClick={onClose}>Abbrechen</Btn><Btn p onClick={ok}>Speichern</Btn></>}>
      <Field label="Kontakt"><select className="in" value={f.contactId} onChange={(e) => setF({ ...f, contactId: e.target.value })}>{s.contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Objektarten"><div className="row wrap">{ARTEN.map((a) => <Check key={a} checked={f.arten.includes(a)} onChange={() => tog('arten', a)}>{a}</Check>)}</div></Field>
      <Field label="Orte"><div className="row wrap">{ORTE.map((a) => <Check key={a} checked={f.orte.includes(a)} onChange={() => tog('orte', a)}>{a}</Check>)}</div></Field>
      <div className="g3"><Field label="Preis bis €"><Input type="number" value={f.preisMax} onChange={(v) => setF({ ...f, preisMax: v })} /></Field><Field label="Wohnfläche ab m²"><Input type="number" value={f.wfMin} onChange={(v) => setF({ ...f, wfMin: v })} /></Field><Field label="Zimmer ab"><Input type="number" value={f.zimmerMin} onChange={(v) => setF({ ...f, zimmerMin: v })} /></Field></div>
    </Modal>
  );
}

// Sammelversand „an alle ab 60 %“: nur mit gültiger Einwilligung, ein gemeinsamer Freigabeschritt
function Sammelversand({ o, onClose }) {
  const { s, upd, toast, log } = useStore();
  const [wunsch, setWunsch] = useState('Mail');
  const angeboten = (cid) => (s.angebote || []).includes(cid + ':' + o.id);
  const kandidaten = s.suchprofile.filter((p) => p.aktiv).map((p) => ({ p, c: kontakt(s, p.contactId), pa: passung(p, o) }))
    .filter((x) => x.c && x.pa && x.pa.punkte >= 60 && !angeboten(x.c.id)).sort((a, b) => b.pa.punkte - a.pa.punkte);
  const liste = sammelEmpfaenger(kandidaten, wunsch);
  const [aus, setAus] = useState([]);
  const [zeige, setZeige] = useState(null);
  const gehen = liste.filter((x) => x.ok && !aus.includes(x.c.id));
  const text = (x) => suchkundenText({ c: x.c, o, profil: x.p });
  const freigeben = () => {
    upd((n) => {
      for (const x of gehen) {
        let th = n.threads.find((t) => t.contactId === x.c.id);
        if (!th) { th = { id: uid('th'), contactId: x.c.id, ordner: 'Posteingang', ungelesen: false, objektId: o.id, nachrichten: [] }; n.threads.unshift(th); }
        th.nachrichten.push({ id: uid('n'), kanal: x.kanal, dir: 'out', zeit: jetzt(), text: (x.kanal === 'Mail' ? `Passend zu Ihrer Suche: ${o.titel} in ${o.ort}\n\n` : '') + text(x), simuliert: true });
        (n.angebote ||= []).push(x.c.id + ':' + o.id);
      }
    });
    log(`Sammelversand ${o.id}: ${gehen.length} Angebote freigegeben (Versand simuliert)`, ['suchkunden', o.id]);
    toast(`${gehen.length} Angebote gemeinsam freigegeben und gesendet (Simulation)`); onClose();
  };
  return (
    <Modal wide title={`An alle ab 60 % anbieten: ${o.titel}`} onClose={onClose} footer={<><span className="tiny muted grow">Jede Nachricht ist persönlich formuliert (Anrede, Du/Sie). Versand simuliert.</span><Btn onClick={onClose}>Abbrechen</Btn><Btn p disabled={!gehen.length} onClick={freigeben}>{gehen.length} gemeinsam freigeben und senden</Btn></>}>
      <div className="row wrap"><span className="small">Bevorzugter Kanal:</span><Seg value={wunsch} onChange={setWunsch} options={['Mail', 'WhatsApp']} /><span className="tiny muted">Ohne Einwilligung für diesen Kanal wird der andere genommen, wenn dafür eine vorliegt.</span></div>
      <table className="t"><thead><tr><th></th><th>Suchkunde</th><th>Passung</th><th>Kanal</th><th>Einwilligung</th><th></th></tr></thead><tbody>
        {liste.map((x) => <tr key={x.c.id} className={x.ok ? '' : 'km-aus'}>
          <td><input type="checkbox" disabled={!x.ok} checked={x.ok && !aus.includes(x.c.id)} onChange={(e) => setAus(e.target.checked ? aus.filter((y) => y !== x.c.id) : [...aus, x.c.id])} aria-label={`${x.c.name} einschließen`} /></td>
          <td><b>{x.c.name}</b></td><td className="mono">{x.pa.punkte} %</td><td>{x.ok ? <Tag>{x.kanal}</Tag> : '–'}</td>
          <td className="small">{x.ok ? x.grund : <span>gesperrt: {x.grund}</span>}</td>
          <td>{x.ok && <Btn sm ghost onClick={() => setZeige(zeige === x.c.id ? null : x.c.id)}>{zeige === x.c.id ? 'Text zu' : 'Text'}</Btn>}</td>
        </tr>)}
        {!liste.length && <tr><td colSpan={6} className="empty">Keine weiteren passenden Suchkunden ab 60 %.</td></tr>}
      </tbody></table>
      {zeige && <pre className="km-vorschau">{text(liste.find((x) => x.c.id === zeige))}</pre>}
    </Modal>
  );
}
