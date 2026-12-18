import { useState } from 'react';
import { useStore, kontakt, uid, parteienVonKontakt, objekteVonKontakt } from '../store.jsx';
import { scoreInteressent } from '../lib/extras.js';
import { Btn, Field, Input, Select, Area, Check, Modal, Confirm, Tabs, Seg, Tag, PageHead, initials } from '../ui.jsx';
import { person, anrede, ANREDEN, ANSPRACHEN, NAEHE } from '../lib/texte.js';
import { GLUECK_MODI, glueckwunschModus } from '../lib/nachfassen.js';
import { neuFormulieren } from '../lib/automationen.js';
import { heute } from '../seed.js';

const TYPEN = ['Interessent', 'Suchkunde', 'Eigentümer', 'Käufer', 'Partner'];

export default function Kontakte() {
  const { s, go, route } = useStore();
  const [ansicht, setAnsicht] = useState(route.id?.startsWith('p') ? 'parteien' : 'kontakte');
  const [typ, setTyp] = useState('');
  const [q, setQ] = useState('');
  const [neu, setNeu] = useState(false);
  const liste = s.contacts.filter((c) => (!typ || c.typ === typ) && (c.name + c.tags.join(' ') + c.ort).toLowerCase().includes(q.toLowerCase()));
  const sel = ansicht === 'kontakte' ? (kontakt(s, route.id) || liste[0]) : null;
  return (
    <div className="page">
      <PageHead title="Kontakte und Parteien" sub="Eine Person ist ein Kontakt. Wer gemeinsam handelt (Ehepaar, Erben, Firma), ist eine Partei mit Regeln für Nachrichten und Unterschriften.">
        <Seg value={ansicht} onChange={setAnsicht} options={[['kontakte', 'Kontakte'], ['parteien', 'Parteien']]} />
        {ansicht === 'kontakte' && <Btn p onClick={() => setNeu(true)}>+ Kontakt</Btn>}
      </PageHead>
      {ansicht === 'parteien' ? <Parteien /> : (
        <div className={'split' + (route.id ? ' sel' : '')} style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 330px) 1fr', gap: 16, alignItems: 'start' }}>
          <div className="col">
            <div className="row"><Input value={q} onChange={setQ} placeholder="Filtern" /><Select value={typ} onChange={setTyp} options={[['', 'Alle'], ...TYPEN]} /></div>
            <div className="card pad0 list">{liste.map((c) => (
              <div key={c.id} className={'li' + (sel?.id === c.id ? ' on' : '')} onClick={() => go('kontakte', c.id)}><div className="av">{initials(c.name)}</div><div className="grow"><div className="t">{c.name}</div><div className="small muted">{c.typ} · {c.status}</div></div></div>
            ))}</div>
          </div>
          <div className="split-d"><button className="mback" onClick={() => go('kontakte')}>‹ Alle Kontakte</button>{sel ? <Detail key={sel.id} c={sel} /> : <div className="card empty">Kontakt wählen</div>}</div>
        </div>
      )}
      {neu && <NeuerKontakt onClose={() => setNeu(false)} />}
    </div>
  );
}

function NeuerKontakt({ onClose }) {
  const { upd, go, toast, log } = useStore();
  const [f, setF] = useState({ name: '', typ: 'Interessent', phone: '', mail: '', ort: '', quelle: 'Telefon' });
  const ok = () => { const id = uid('c'); upd((n) => { n.contacts.unshift({ id, name: f.name, typ: f.typ, status: 'neu', phones: f.phone ? [f.phone] : [], mails: f.mail ? [f.mail] : [], ort: f.ort, quelle: f.quelle, tags: [], gwg: 'offen', werbung: false, notizen: '' }); }); log('Kontakt angelegt: ' + f.name, ['kontakte', id]); toast('Kontakt angelegt'); onClose(); go('kontakte', id); };
  return (
    <Modal title="Neuer Kontakt" onClose={onClose} footer={<><Btn onClick={onClose}>Abbrechen</Btn><Btn p disabled={!f.name} onClick={ok}>Anlegen</Btn></>}>
      <div className="g2">
        <Field label="Name"><Input value={f.name} onChange={(v) => setF({ ...f, name: v })} autoFocus /></Field>
        <Field label="Art"><Select value={f.typ} onChange={(v) => setF({ ...f, typ: v })} options={TYPEN} /></Field>
        <Field label="Telefon (+49 …)"><Input value={f.phone} onChange={(v) => setF({ ...f, phone: v })} /></Field>
        <Field label="Mail"><Input value={f.mail} onChange={(v) => setF({ ...f, mail: v })} /></Field>
        <Field label="Ort"><Input value={f.ort} onChange={(v) => setF({ ...f, ort: v })} /></Field>
        <Field label="Quelle"><Select value={f.quelle} onChange={(v) => setF({ ...f, quelle: v })} options={['Telefon', 'Website', 'ImmoScout24', 'Empfehlung', 'WhatsApp', 'Social Media']} /></Field>
      </div>
      <p className="tiny muted" style={{ margin: 0 }}>Doppelte werden über Telefon und Mail erkannt. Werbung nur mit Einwilligung (Häkchen am Kontakt).</p>
    </Modal>
  );
}

function Detail({ c }) {
  const { s, upd, go, toast, log } = useStore();
  const [tab, setTab] = useState('daten');
  const [del, setDel] = useState(false);
  const u = (fn) => upd((n) => fn(n.contacts.find((x) => x.id === c.id)));
  const set = (k) => (v) => u((x) => { x[k] = v; });
  const parteien = parteienVonKontakt(s, c.id);
  const objs = objekteVonKontakt(s, c.id);
  const th = s.threads.find((t) => t.contactId === c.id);
  const files = s.files.filter((f) => !f.papierkorb && f.links.some(([a, b]) => a === 'kontakt' && b === c.id));
  const tasks = s.tasks.filter((t) => t.contactId === c.id);
  const profile = s.suchprofile.filter((p) => p.contactId === c.id);
  const schreiben = () => { if (th) go('kommunikation', th.id); else { const id = uid('th'); upd((n) => { n.threads.unshift({ id, contactId: c.id, ordner: 'Posteingang', ungelesen: false, nachrichten: [] }); }); go('kommunikation', id); } };
  return (
    <div className="card col" style={{ gap: 14 }}>
      <div className="row sp wrap">
        <div className="row"><div className="av" style={{ width: 44, height: 44, fontSize: 15 }}>{initials(c.name)}</div><div><h2 style={{ margin: 0 }}>{c.name}</h2><div className="row wrap" style={{ gap: 4 }}><Tag>{c.typ}</Tag><Tag c="grau">{c.status}</Tag><ScoreTag c={c} />{c.tags.map((t) => <Tag key={t} c="grau">{t}</Tag>)}</div></div></div>
        <div className="row wrap">
          {c.phones[0] && <a className="btn" href={'tel:' + c.phones[0].replace(/\s/g, '')}>Anrufen</a>}
          <Btn onClick={schreiben}>Nachricht</Btn>
          <Btn onClick={() => { const id = uid('t'); upd((n) => { n.tasks.unshift({ id, titel: 'Wiedervorlage ' + c.name, typ: 'call', faellig: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), contactId: c.id, objektId: null, quelle: 'Nele', erledigt: false, ki: '', schritte: [{ l: 'Anrufen', d: false }], call: { nummer: c.phones[0] || '', leitfaden: '' }, log: [{ t: 'jetzt', who: 'Nele', text: 'Wiedervorlage angelegt' }] }); }); toast('Wiedervorlage in 7 Tagen angelegt'); }}>Wiedervorlage</Btn>
          <Btn ghost danger onClick={() => setDel(true)}>Löschen</Btn>
        </div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[['daten', 'Daten'], ['bezug', `Objekte und Parteien (${objs.length + parteien.length})`], ['dateien', `Dateien (${files.length})`], ['aufgaben', `Aufgaben (${tasks.length})`]]} />
      {tab === 'daten' && (
        <div className="col">
          <div className="g2">
            <Field label="Name"><Input value={c.name} onChange={set('name')} /></Field>
            <Field label="Art"><Select value={c.typ} onChange={set('typ')} options={TYPEN} /></Field>
            <Field label="Status"><Input value={c.status} onChange={set('status')} /></Field>
            <Field label="Ort"><Input value={c.ort} onChange={set('ort')} /></Field>
            <Field label="Telefon (mehrere mit Komma)"><Input value={c.phones.join(', ')} onChange={(v) => u((x) => { x.phones = v.split(',').map((y) => y.trim()).filter(Boolean); })} /></Field>
            <Field label="Mail (mehrere mit Komma)"><Input value={c.mails.join(', ')} onChange={(v) => u((x) => { x.mails = v.split(',').map((y) => y.trim()).filter(Boolean); })} /></Field>
            <Field label="Schlagworte (Komma)"><Input value={c.tags.join(', ')} onChange={(v) => u((x) => { x.tags = v.split(',').map((y) => y.trim()).filter(Boolean); })} /></Field>
            <Field label="Quelle"><Input value={c.quelle} onChange={set('quelle')} /></Field>
          </div>
          <div className="row wrap">
            <Check checked={c.werbung} onChange={set('werbung')}>Einwilligung Werbung (Newsletter, Angebote)</Check>
            <Field label="Geldwäsche-Prüfung"><Select value={c.gwg} onChange={(v) => { set('gwg')(v); if (v === 'geprüft') log(`GwG-Identifizierung ${c.name} erledigt`, ['kontakte', c.id]); }} options={['offen', 'geprüft', '–']} /></Field>
          </div>
          <Ansprache c={c} />
          <Field label="Notizen"><Area rows={4} value={c.notizen} onChange={set('notizen')} /></Field>
          {profile.length > 0 && <div className="note">Suchprofil: {profile.map((p) => `${p.arten.join('/')} in ${p.orte.join(', ')} bis ${p.preisMax.toLocaleString('de-DE')} €`).join('; ')} <Btn sm onClick={() => go('suchkunden')}>Abgleich</Btn></div>}
        </div>
      )}
      {tab === 'bezug' && (
        <div className="col">
          <h3>Parteien</h3>
          {parteien.map((p) => <div key={p.id} className="row" style={{ cursor: 'pointer' }} onClick={() => go('kontakte', p.id)}><Tag>{p.typ}</Tag><b>{p.name}</b><span className="small muted">{p.members.find((m) => m.contactId === c.id)?.anteil}{p.members.find((m) => m.contactId === c.id)?.sprecher ? ' · Sprecher/in' : ''}</span></div>)}
          {!parteien.length && <div className="muted small">In keiner Partei.</div>}
          <h3>Objekte</h3>
          {objs.map((o) => <div key={o.id} className="row" style={{ cursor: 'pointer' }} onClick={() => go('objekte', o.id, 'beteiligte')}><b>{o.id}</b> {o.titel}, {o.ort} <Tag c="grau">{(o.beteiligte.find((b) => b.ref === c.id || parteien.some((p) => p.id === b.ref)) || {}).rolle}</Tag></div>)}
          {!objs.length && <div className="muted small">Keinem Objekt zugeordnet.</div>}
        </div>
      )}
      {tab === 'dateien' && <div className="col">{files.map((f) => <div key={f.id} className="row" style={{ cursor: 'pointer' }} onClick={() => go('dateien', f.id)}>▤ <b>{f.name}</b><Tag c="grau">{f.typ}</Tag>{f.sensibel && <Tag c="rot">sensibel</Tag>}</div>)}{!files.length && <div className="muted small">Keine Dateien.</div>}</div>}
      {tab === 'aufgaben' && <div className="col">{tasks.map((t) => <div key={t.id} className="row" style={{ cursor: 'pointer' }} onClick={() => go('aufgaben', t.id)}>{t.erledigt ? '✓' : '○'} {t.titel} <span className="small muted">{t.faellig}</span></div>)}{!tasks.length && <div className="muted small">Keine Aufgaben.</div>}</div>}
      {del && <Confirm text={`${c.name} löschen? Verknüpfungen zu Objekten und Parteien werden entfernt. Im Echtbetrieb gelten Aufbewahrungsfristen (GwG 5 Jahre).`} onClose={() => setDel(false)} onYes={() => { upd((n) => { n.contacts = n.contacts.filter((x) => x.id !== c.id); n.parties.forEach((p) => { p.members = p.members.filter((m) => m.contactId !== c.id); }); n.objects.forEach((o) => { o.beteiligte = o.beteiligte.filter((b) => b.ref !== c.id); }); }); go('kontakte'); toast('Kontakt gelöscht'); }} />}
    </div>
  );
}

function Parteien() {
  const { s, upd, go, route, toast } = useStore();
  const sel = s.parties.find((p) => p.id === route.id) || s.parties[0];
  const [mit, setMit] = useState('');
  const neu = () => { const id = 'p' + Date.now(); upd((n) => { n.parties.push({ id, name: 'Neue Partei', typ: 'Ehepaar', regel: '', members: [] }); }); go('kontakte', id); };
  const u = (fn) => upd((n) => fn(n.parties.find((p) => p.id === sel.id)));
  return (
    <div className={'split' + (route.id?.startsWith('p') ? ' sel' : '')} style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 300px) 1fr', gap: 16, alignItems: 'start' }}>
      <div className="col"><div className="card pad0 list">{s.parties.map((p) => <div key={p.id} className={'li' + (sel?.id === p.id ? ' on' : '')} onClick={() => go('kontakte', p.id)}><div className="grow"><div className="t">{p.name}</div><div className="small muted">{p.typ} · {p.members.length} Personen</div></div></div>)}</div><Btn onClick={neu}>+ Partei</Btn></div>
      <div className="split-d"><button className="mback" onClick={() => go('kontakte')}>‹ Alle Parteien</button>{sel && (
        <div className="card col">
          <div className="g2">
            <Field label="Name"><Input value={sel.name} onChange={(v) => u((p) => { p.name = v; })} /></Field>
            <Field label="Art"><Select value={sel.typ} onChange={(v) => u((p) => { p.typ = v; })} options={['Ehepaar', 'Erbengemeinschaft', 'GbR', 'GmbH', 'Bruchteilsgemeinschaft', 'Betreuung/Vollmacht']} /></Field>
          </div>
          <Field label="Regeln für Nachrichten, Entscheidungen und Unterschrift"><Area rows={3} value={sel.regel} onChange={(v) => u((p) => { p.regel = v; })} /></Field>
          <table className="t"><thead><tr><th>Person</th><th>Anteil</th><th>Sprecher/in</th><th>Unterschrift nötig</th><th></th></tr></thead><tbody>
            {sel.members.map((m, i) => { const c = kontakt(s, m.contactId); return (
              <tr key={i}><td><a href="#" onClick={(e) => { e.preventDefault(); go('kontakte', m.contactId); }}>{c?.name}</a></td>
                <td><Input value={m.anteil} onChange={(v) => u((p) => { p.members[i].anteil = v; })} /></td>
                <td><input type="radio" name="sprecher" checked={!!m.sprecher} onChange={() => u((p) => { p.members.forEach((x, j) => { x.sprecher = j === i; }); })} /></td>
                <td><input type="checkbox" checked={!!m.unterschrift} onChange={(e) => u((p) => { p.members[i].unterschrift = e.target.checked; })} /></td>
                <td><Btn sm ghost onClick={() => u((p) => { p.members.splice(i, 1); })}>✕</Btn></td></tr>); })}
          </tbody></table>
          <div className="row"><Select value={mit} onChange={setMit} options={[['', 'Person hinzufügen'], ...s.contacts.filter((c) => !sel.members.some((m) => m.contactId === c.id)).map((c) => [c.id, c.name])]} /><Btn disabled={!mit} onClick={() => { u((p) => { p.members.push({ contactId: mit, anteil: '', sprecher: false, unterschrift: true }); }); setMit(''); toast('Person hinzugefügt'); }}>Hinzufügen</Btn></div>
          <h3>An Objekten beteiligt</h3>
          {s.objects.filter((o) => o.beteiligte.some((b) => b.ref === sel.id)).map((o) => <div key={o.id} className="row" style={{ cursor: 'pointer' }} onClick={() => go('objekte', o.id, 'beteiligte')}><b>{o.id}</b> {o.titel} <Tag c="grau">{o.beteiligte.find((b) => b.ref === sel.id).rolle}</Tag></div>)}
        </div>
      )}</div>
    </div>
  );
}

// 5 · Interessenten-Scoring mit Begründung
// Wie Nele den Kontakt anspricht; alle Texte der Assistentin und der Automationen richten sich danach
function Ansprache({ c }) {
  const { upd } = useStore();
  const p = person(c);
  // offene Entwürfe an diesen Kontakt gleich in der neuen Ansprache formulieren
  const aendern = (fn) => upd((n) => { fn(n.contacts.find((x) => x.id === c.id)); neuFormulieren(n, heute(), { alt: (e) => e.an === c.id }); });
  const setz = (k) => (v) => aendern((x) => { x[k] = v; });
  const setP = (k) => (v) => aendern((x) => { x.persoenlich = { ...(x.persoenlich || {}), [k]: v }; });
  const pers = c.persoenlich || {};
  return (
    <div className="card col" style={{ gap: 10, background: 'var(--petrol-ll)' }}>
      <div className="row sp wrap"><b>Ansprache und Nähe</b><span className="small muted">So beginnt eine Nachricht: <b>{anrede(c)}</b></span></div>
      <div className="g4">
        <Field label="Anrede"><Select value={c.anrede || p.anrede} onChange={setz('anrede')} options={ANREDEN} /></Field>
        <Field label="Titel"><Select value={c.titel ?? p.titel} onChange={setz('titel')} options={[['', 'kein'], 'Dr.', 'Prof.']} /></Field>
        <Field label="Vorname"><Input value={c.vorname ?? p.vorname} onChange={setz('vorname')} /></Field>
        <Field label="Nachname"><Input value={c.nachname ?? p.nachname} onChange={setz('nachname')} /></Field>
      </div>
      <div className="g3">
        <Field label="Ansprache"><Select value={c.ansprache || 'sie'} onChange={setz('ansprache')} options={ANSPRACHEN} /></Field>
        <Field label="Wie gut kennt Nele den Kontakt?"><Select value={c.naehe || 'neu'} onChange={setz('naehe')} options={NAEHE} /></Field>
        <Field label="Glückwünsche und Erinnerungen" hint="Geburtstag, Kauf-Jubiläum, Terminerinnerung 24 Std. vorher"><Select value={glueckwunschModus(c)} onChange={setz('glueckwunsch')} options={GLUECK_MODI} /></Field>
      </div>
      <div className="g4">
        <Field label="Partner/in (Vorname)"><Input value={pers.partner || ''} onChange={setP('partner')} /></Field>
        <Field label="Partner/in ist"><Select value={pers.partnerRolle || ''} onChange={setP('partnerRolle')} options={[['', 'offen'], ['Frau', 'Ehefrau'], ['Mann', 'Ehemann'], ['Partnerin', 'Partnerin'], ['Partner', 'Partner']]} /></Field>
        <Field label="Kinder"><Input value={pers.kinder || ''} onChange={setP('kinder')} placeholder="z. B. zwei, Ida und Paul" /></Field>
        <Field label="Interessen, Gesprächsthemen"><Input value={pers.interessen || ''} onChange={setP('interessen')} placeholder="z. B. segelt, Hund, Garten" /></Field>
      </div>
      <div className="g2">
        <Field label="Beruf"><Input value={c.beruf || ''} onChange={setz('beruf')} placeholder="z. B. Ärztin, Lehrer" /></Field>
        <Field label="Geburtstag"><Input type="date" value={c.geburtstag || ''} onChange={setz('geburtstag')} /></Field>
      </div>
      <div className="tiny muted">Die Assistentin nutzt das nur für Texte an diesen Kontakt, nie für andere. Änderungen per Chat („wir sind jetzt per Du“) speichert sie erst nach Rückfrage.</div>
    </div>
  );
}

function ScoreTag({ c }) {
  const { s } = useStore();
  const [auf, setAuf] = useState(false);
  if (!['Interessent', 'Suchkunde'].includes(c.typ)) return null;
  const r = scoreInteressent(s, c.id);
  return (
    <span className="score-w">
      <button className={'tag score ' + (r.stufe === 'heiß' ? 'gruen' : r.stufe === 'warm' ? 'gelb' : 'grau')} onClick={() => setAuf(!auf)} aria-expanded={auf}>Score {r.punkte} · {r.stufe}</button>
      {auf && <div className="score-pop" role="dialog"><b>So entsteht der Score</b>{r.teile.map((x, i) => <div key={i} className="row sp small"><span>{x[0]}</span><b className="mono">{x[1] > 0 ? '+' : ''}{x[1]}</b></div>)}</div>}
    </span>
  );
}
