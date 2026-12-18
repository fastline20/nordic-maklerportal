import { useState } from 'react';
import { useStore, uid } from '../store.jsx';
import { Btn, PageHead, Tag, Seg, Modal, Field, Select } from '../ui.jsx';
import { findeWissen, wissenPunkte } from '../lib/runde6.js';
import { startlisteStand, WISSEN_KATEGORIEN } from '../lib/buero.js';

const ARTEN = ['Textbaustein', 'Standardantwort', 'Handwerker', 'Behörde', 'Partner', 'Notar', 'Notiz'];

// Telefonnummern im Format +49 als anklickbare tel:-Links
const mitTel = (t) => t.split(/(\+49[\d ]{6,})/).map((x, i) => i % 2 ? <a key={i} href={'tel:' + x.replace(/\s/g, '')} onClick={(e) => e.stopPropagation()}>{x.trim()}</a> : x);

// 14 · Wissensbasis: Textbausteine, Standardantworten, Handwerker; die Assistentin nutzt sie mit
export default function Wissen() {
  const { s, upd, toast } = useStore();
  const [art, setArt] = useState('alle');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  // Wortlaut-Treffer oder passende Stichworte (für ganze Fragen), beste zuerst
  const liste = s.wissen.map((w) => ({ w, p: (w.titel + w.text + w.stichworte).toLowerCase().includes(q.toLowerCase()) ? 1000 : wissenPunkte(w, q) }))
    .filter(({ w, p }) => (art === 'alle' || w.art === art) && (!q || p > 0)).sort((a, b) => b.p - a.p).map(({ w }) => w);
  const treffer = q.length > 3 ? findeWissen(s.wissen, q) : null;
  const speichern = () => { const { start, hinweis, ...eintrag } = edit; upd((n) => { const i = n.wissen.findIndex((x) => x.id === eintrag.id); if (i >= 0) n.wissen[i] = eintrag; else n.wissen.unshift(eintrag); if (start) (n.wissenStart ||= {})[start] = eintrag.id; }); setEdit(null); toast(start ? 'Gespeichert und auf der Startliste abgehakt' : 'Gespeichert'); };
  return (
    <div className="page">
      <PageHead title="Wissensbasis" sub="Neles Textbausteine, Standardantworten und Lieblingshandwerker. Die Assistentin antwortet damit und schlägt sie beim Schreiben vor.">
        <Btn p onClick={() => setEdit({ id: uid('w'), art: 'Textbaustein', titel: '', stichworte: '', text: '' })}>+ Eintrag</Btn>
      </PageHead>
      <div className="row wrap"><input className="in" style={{ flex: 1, minWidth: 200 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen oder eine Frage stellen, z. B. „Wer zahlt die Provision?“" /><Seg value={art} onChange={setArt} options={[['alle', 'Alle'], ...ARTEN.map((a) => [a, a])]} /></div>
      <Startliste onFill={(x) => setEdit({ id: uid('w'), art: x.art, titel: x.titel, stichworte: x.titel.toLowerCase(), text: '', start: x.id, hinweis: x.hinweis })} onOpen={(wid) => { const w = s.wissen.find((y) => y.id === wid); if (w) setEdit({ ...w }); }} />
      {treffer && <div className="note small"><b>Passende Antwort:</b> {treffer.titel}. {mitTel(treffer.text)}</div>}
      <div className="card pad0 list">{liste.map((w) => <div key={w.id} className="li" onClick={() => setEdit({ ...w })}><Tag c={['Handwerker', 'Partner'].includes(w.art) ? 'gelb' : w.art === 'Standardantwort' ? 'gruen' : ['Behörde', 'Notar'].includes(w.art) ? 'grau' : ''}>{w.art}</Tag><div className="grow"><div className="t">{w.titel}</div><div className="small muted ell">{w.text}</div></div><Btn sm ghost onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(w.text).then(() => toast('Kopiert')); }}>Kopieren</Btn></div>)}{!liste.length && <div className="empty">Nichts gefunden</div>}</div>
      {edit && <Modal title={edit.titel || 'Neuer Eintrag'} onClose={() => setEdit(null)} footer={<><Btn ghost danger onClick={() => { upd((n) => { n.wissen = n.wissen.filter((x) => x.id !== edit.id); }); setEdit(null); }}>Löschen</Btn><span className="grow" /><Btn onClick={() => setEdit(null)}>Abbrechen</Btn><Btn p disabled={!edit.titel || !edit.text} onClick={speichern}>Speichern</Btn></>}>
        <Field label="Art"><Select value={edit.art} onChange={(v) => setEdit({ ...edit, art: v })} options={ARTEN} /></Field>
        <Field label="Titel"><input className="in" value={edit.titel} onChange={(e) => setEdit({ ...edit, titel: e.target.value })} /></Field>
        <Field label="Stichworte" hint="Woran die Assistentin den Eintrag erkennt"><input className="in" value={edit.stichworte} onChange={(e) => setEdit({ ...edit, stichworte: e.target.value })} /></Field>
        <Field label="Text" hint={edit.hinweis ? 'Gedacht für: ' + edit.hinweis : undefined}><textarea className="in" rows={5} value={edit.text} placeholder={edit.hinweis || ''} onChange={(e) => setEdit({ ...edit, text: e.target.value })} /></Field>
      </Modal>}
    </div>
  );
}

// P25 · Erste 20 Einträge: Checkliste mit leeren Platzhaltern, die Nele füllt
function Startliste({ onFill, onOpen }) {
  const { s } = useStore();
  const st = startlisteStand(s);
  const [auf, setAuf] = useState(st.fertig < st.gesamt);
  return (
    <div className="card pad0">
      <div className="row sp wrap" style={{ padding: '12px 14px' }}>
        <div><h2 style={{ margin: 0 }}>Erste 20 Einträge</h2><div className="small muted">Damit die Assistentin von Anfang an hilft: je Zeile Name, Telefon und wofür gut. {st.fertig} von {st.gesamt} ausgefüllt.</div></div>
        <Btn sm onClick={() => setAuf(!auf)}>{auf ? 'Einklappen' : 'Startliste zeigen'}</Btn>
      </div>
      <div className="rg-balken" style={{ margin: '0 14px 10px' }}><span style={{ width: Math.round((st.fertig / st.gesamt) * 100) + '%' }} /></div>
      {auf && WISSEN_KATEGORIEN.map(([kat]) => <div key={kat}>
        <div className="bu-kat">{kat}</div>
        {st.liste.filter((x) => x.kat === kat).map((x) => <div key={x.id} className={'bu-check' + (x.wissenId ? ' fertig' : '')}>
          <input type="checkbox" checked={!!x.wissenId} onChange={() => (x.wissenId ? onOpen(x.wissenId) : onFill(x))} aria-label={x.titel} />
          <div className="grow"><div className="t small"><b>{x.titel}</b></div><div className="tiny muted">{x.wissenId ? 'ausgefüllt' : x.hinweis}</div></div>
          <Btn sm ghost={!!x.wissenId} onClick={() => (x.wissenId ? onOpen(x.wissenId) : onFill(x))}>{x.wissenId ? 'Ansehen' : 'Ausfüllen'}</Btn>
        </div>)}
      </div>)}
    </div>
  );
}
