import { useEffect, useRef, useState } from 'react';
import { useStore, kontakt, objekt, uid, jetzt, parteienVonKontakt, objekteVonKontakt } from '../store.jsx';
import { Btn, Field, Input, Select, Area, Modal, Seg, Tag, PageHead, initials, kb } from '../ui.jsx';
import { ablegen } from '../lib/tresor.js';
import { heute } from '../seed.js';
import { freieFenster } from '../lib/dashboard.js';
import { antwortText, fuelleBaustein, mitFassung } from '../lib/texte.js';
import { fassungFuer, bausteinFuer, FASSUNGEN } from '../lib/bausteine.js';

// Antwortentwurf: Anrede und Ton aus dem Kontakt, Zeiten aus dem echten Kalender
function entwurf(s, th) {
  const c = kontakt(s, th.contactId);
  const letzte = th.nachrichten.filter((n) => n.dir === 'in').at(-1);
  const h = heute();
  const slots = freieFenster(s.events, h, { tage: 5, dauer: 45 }).filter((x) => x.tag > h || x.von >= new Date().toTimeString().slice(0, 5));
  const o = objekt(s, th.objektId) || (/wohnung/i.test(letzte?.text || '') ? s.objects.find((x) => /wohnung/i.test(x.titel) && ['Vermarktung', 'Besichtigung'].includes(x.status)) : null);
  return antwortText({ c: c || { id: th.id, name: '' }, o, letzte: letzte?.text || '', slots, h, kanal: letzte?.kanal === 'Mail' ? 'Mail' : 'WhatsApp' });
}

export default function Kommunikation() {
  const { s, upd, go, route } = useStore();
  const [ordner, setOrdner] = useState('Posteingang');
  const liste = s.threads.filter((t) => ordner === 'Alle' || t.ordner === ordner || (ordner === 'Ungelesen' && t.ungelesen));
  const sel = s.threads.find((t) => t.id === route.id) || liste[0];
  useEffect(() => { if (sel?.ungelesen) upd((n) => { n.threads.find((t) => t.id === sel.id).ungelesen = false; }); }, [sel?.id]);
  return (
    <div className="page">
      <PageHead title="Kommunikation" sub="WhatsApp, Mail, SMS und Telefon an einem Ort. Jede Nachricht hängt am Kontakt, an der Partei und am Objekt.">
        <Seg value={ordner} onChange={setOrdner} options={['Posteingang', 'Ungelesen', 'Nicht zugeordnet', 'Alle']} />
        <Btn onClick={() => go('textbausteine')}>Textbausteine Du/Sie</Btn>
      </PageHead>
      <div className={'split' + (route.id ? ' sel' : '')} style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 330px) 1fr', gap: 16, alignItems: 'start' }}>
        <div className="card pad0 list">
          {liste.map((th) => { const c = kontakt(s, th.contactId); const last = th.nachrichten.filter((n) => n.dir !== 'sys').at(-1); return (
            <div key={th.id} className={'li' + (sel?.id === th.id ? ' on' : '')} onClick={() => go('kommunikation', th.id)}>
              <div className="av">{c ? initials(c.name) : '?'}</div>
              <div className="grow"><div className="row sp"><span className="t">{c?.name || th.nummer}</span>{th.ungelesen && <span className="dot" />}</div><div className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{last?.kanal}: {last?.text}</div></div>
            </div>); })}
          {!liste.length && <div className="empty">Leer</div>}
        </div>
        <div className="split-d"><button className="mback" onClick={() => go('kommunikation')}>‹ Alle Nachrichten</button>{sel ? <Verlauf key={sel.id} th={sel} /> : <div className="card empty">Unterhaltung wählen</div>}</div>
      </div>
    </div>
  );
}

function Verlauf({ th }) {
  const { s, upd, go, toast, log } = useStore();
  const c = kontakt(s, th.contactId);
  const [kanal, setKanal] = useState(th.nachrichten.filter((n) => n.dir === 'in').at(-1)?.kanal === 'Mail' ? 'Mail' : 'WhatsApp');
  const [text, setText] = useState('');
  const [anh, setAnh] = useState([]);
  const [bs, setBs] = useState(null); // gewählter PropStack-Baustein { anlass, fassung }
  const [zuordnen, setZuordnen] = useState(false);
  const fileRef = useRef(); const ende = useRef();
  useEffect(() => { ende.current?.scrollIntoView({ block: 'nearest' }); }, [th.nachrichten.length]);
  const parteien = c ? parteienVonKontakt(s, c.id) : [];
  const objs = c ? objekteVonKontakt(s, c.id) : [];

  const hochladen = async (files) => {
    for (const f of files) {
      const id = uid('f');
      const info = await ablegen(id, f);
      upd((n) => { n.files.unshift({ id, name: f.name, typ: 'Anhang', groesse: info.groesse, hash: info.hash, echt: true, sensibel: false, links: [['kontakt', th.contactId], ...(th.objektId ? [['objekt', th.objektId]] : [])].filter((l) => l[1]), quelle: 'Anhang an Nachricht', freigabe: 'intern', frist: 'mit dem Objekt', ki: false, erstellt: heute(), protokoll: [jetzt() + ' verschlüsselt abgelegt (AES-GCM)'] }); });
      setAnh((a) => [...a, id]);
    }
    toast('Verschlüsselt abgelegt und angehängt');
  };
  const senden = () => {
    if (!text.trim() && !anh.length) return;
    upd((n) => { const t = n.threads.find((x) => x.id === th.id); t.nachrichten.push({ id: uid('n'), kanal, dir: 'out', zeit: jetzt(), text, dateien: anh }); });
    log(`${kanal} an ${c?.name || th.nummer} gesendet (simuliert)`, ['kommunikation', th.id]);
    setText(''); setAnh([]); setBs(null); toast(`${kanal} gesendet (im Prototyp simuliert)`);
  };
  const aufgabe = (n0) => {
    const id = uid('t');
    upd((n) => { n.tasks.unshift({ id, titel: 'Antwort: ' + n0.text.slice(0, 50), typ: 'allgemein', faellig: heute(), objektId: th.objektId || null, contactId: th.contactId, quelle: 'Nachricht', erledigt: false, ki: '', schritte: [{ l: 'Antworten', d: false }], log: [{ t: jetzt(), who: 'Nele', text: 'Aus Nachricht angelegt: ' + n0.text }] }); });
    toast('Aufgabe angelegt', { label: 'Öffnen', fn: () => go('aufgaben', id) });
  };
  return (
    <div className="card col" style={{ gap: 12 }}>
      <div className="row sp wrap">
        <div className="row"><div className="av">{c ? initials(c.name) : '?'}</div><div><b style={{ cursor: c ? 'pointer' : 'default' }} onClick={() => c && go('kontakte', c.id)}>{c?.name || th.nummer}</b><div className="small muted">{c ? `${c.typ} · ${c.phones[0] || ''} ${c.mails[0] || ''}` : 'Unbekannter Absender'}</div></div></div>
        <div className="row wrap">
          {parteien.map((p) => <Tag key={p.id}>{p.name}</Tag>)}
          {objs.map((o) => <Btn key={o.id} sm onClick={() => go('objekte', o.id)}>⌂ {o.id}</Btn>)}
          {!c && <Btn p sm onClick={() => setZuordnen(true)}>Zuordnen</Btn>}
          <Btn sm onClick={() => { upd((n) => { n.threads.find((x) => x.id === th.id).ungelesen = true; }); toast('Als ungelesen markiert'); }}>Ungelesen</Btn>
        </div>
      </div>
      {parteien.some((p) => p.typ === 'Ehepaar' || p.typ === 'Erbengemeinschaft') && <div className="note small">{parteien[0].regel}</div>}
      <div className="col" style={{ maxHeight: 440, overflowY: 'auto', gap: 8, padding: 4 }}>
        {th.nachrichten.map((n) => (
          n.dir === 'sys' ? <div key={n.id} className="tiny muted" style={{ textAlign: 'center' }}>{n.zeit} · {n.text}</div> : (
            <div key={n.id} className={'bub ' + (n.dir === 'out' ? 'me' : 'bot')} style={n.dir === 'call' ? { background: '#f3f3f1', alignSelf: 'stretch', maxWidth: '100%' } : null}>
              <div className="tiny" style={{ opacity: 0.75 }}>{n.kanal} · {n.zeit}</div>
              {n.text}
              {n.zeilen && <div style={{ marginTop: 6, borderTop: '1px solid #ddd', paddingTop: 6 }}>{n.zeilen.map(([w, z], i) => <div key={i} className="small"><b>{w}:</b> {z}</div>)}</div>}
              {n.dateien?.length > 0 && <div className="row wrap" style={{ marginTop: 6 }}>{n.dateien.map((fid) => { const f = s.files.find((x) => x.id === fid); return f && <button key={fid} className="btn sm" onClick={() => go('dateien', fid)}>▤ {f.name}{f.sensibel ? ' 🔒' : ''}</button>; })}</div>}
              {n.dir === 'in' && <div style={{ marginTop: 4 }}><button className="btn sm ghost" onClick={() => aufgabe(n)}>→ Aufgabe</button></div>}
            </div>)
        ))}
        <div ref={ende} />
      </div>
      <div className="col" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
        <div className="row wrap">
          <Seg value={kanal} onChange={setKanal} options={['WhatsApp', 'Mail', 'SMS']} />
          <Select value="" onChange={(v) => {
            if (v.startsWith('ps:')) { const b = bausteinFuer(s.bausteine, v.slice(3)); const f = fassungFuer(c); if (b) { setText(fuelleBaustein(b[f].text, { c, o: objekt(s, th.objektId), kanal, werte: { link: s.settings.bewertungsLink } })); setBs({ anlass: b.anlass, fassung: f }); } return; }
            const tp = s.templates.find((x) => x.id === v); if (tp) { setText(tp.text.replace('{name}', c?.name || '')); setBs(null); }
          }} options={[['', 'Textbaustein'], ...(s.bausteine || []).map((x) => ['ps:' + x.anlass, x.name + ' (PropStack)']), ...s.templates.map((x) => [x.id, x.name])]} style={{ width: 190 }} />
          <Btn onClick={() => { setText(entwurf(s, th)); toast('Entwurf der Assistentin eingefügt, bitte prüfen'); }}>✦ Antwortentwurf</Btn>
          <Btn onClick={() => fileRef.current.click()}>📎 Anhang</Btn>
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => { hochladen([...e.target.files]); e.target.value = ''; }} />
        </div>
        {bs && (() => { const b = bausteinFuer(s.bausteine, bs.anlass); return b && <div className="km-fassung"><span>Fassung: <b>{bs.fassung === 'du' ? 'Du' : 'Sie'}</b> · PropStack-Baustein <span className="mono">{b[bs.fassung].id || 'noch ohne ID'}</span> ({b.name})</span><Seg value={bs.fassung} onChange={(f) => { setBs({ ...bs, fassung: f }); setText(fuelleBaustein(b[f].text, { c: mitFassung(c, f), o: objekt(s, th.objektId), kanal, werte: { link: s.settings.bewertungsLink } })); }} options={FASSUNGEN} /></div>; })()}
        <Area rows={3} value={text} onChange={setText} placeholder={`${kanal} an ${c?.name || th.nummer}`} />
        {anh.length > 0 && <div className="row wrap">{anh.map((fid) => { const f = s.files.find((x) => x.id === fid); return <Tag key={fid}>▤ {f?.name} · {kb(f?.groesse || 0)} <button className="btn sm ghost" onClick={() => setAnh(anh.filter((x) => x !== fid))}>✕</button></Tag>; })}</div>}
        <div className="row sp"><span className="tiny muted">Geht im Prototyp nicht hinaus. Anhänge liegen verschlüsselt und hängen an Kontakt und Objekt.</span><Btn p onClick={senden}>Senden</Btn></div>
      </div>
      {zuordnen && <Zuordnen th={th} onClose={() => setZuordnen(false)} />}
    </div>
  );
}

function Zuordnen({ th, onClose }) {
  const { s, upd, toast, log } = useStore();
  const [modus, setModus] = useState('neu');
  const [cid, setCid] = useState(s.contacts[0].id);
  const [name, setName] = useState('');
  const [typ, setTyp] = useState('Suchkunde');
  const ok = () => {
    let id = cid;
    upd((n) => {
      if (modus === 'neu') { id = uid('c'); n.contacts.unshift({ id, name, typ, status: 'neu', phones: [th.nummer], mails: [], ort: '', quelle: 'WhatsApp', tags: ['neu'], gwg: 'offen', werbung: false, notizen: '' }); }
      else { const k = n.contacts.find((x) => x.id === id); if (th.nummer && !k.phones.includes(th.nummer)) k.phones.push(th.nummer); }
      const t = n.threads.find((x) => x.id === th.id); t.contactId = id; t.ordner = 'Posteingang';
      t.nachrichten.push({ id: uid('n'), kanal: 'System', dir: 'sys', zeit: jetzt(), text: 'Zugeordnet; Nummer am Kontakt gespeichert.' });
      if (modus === 'neu' && typ === 'Suchkunde') n.suchprofile.push({ id: uid('s'), contactId: id, arten: ['Etagenwohnung'], orte: ['Kiel'], preisMax: 400000, wfMin: 70, zimmerMin: 3, aktiv: true });
    });
    log('Absender zugeordnet', ['kommunikation', th.id]);
    toast(modus === 'neu' && typ === 'Suchkunde' ? 'Kontakt angelegt, Suchprofil aus der Nachricht erzeugt (3 Zimmer, Kiel, bis 400.000 €)' : 'Zugeordnet'); onClose();
  };
  return (
    <Modal title={`Absender ${th.nummer} zuordnen`} onClose={onClose} footer={<><Btn onClick={onClose}>Abbrechen</Btn><Btn p disabled={modus === 'neu' && !name} onClick={ok}>Zuordnen</Btn></>}>
      <Seg value={modus} onChange={setModus} options={[['neu', 'Neuer Kontakt'], ['vorhanden', 'Vorhandener Kontakt']]} />
      {modus === 'neu' ? <div className="g2"><Field label="Name"><Input value={name} onChange={setName} placeholder="Name" /></Field><Field label="Art"><Select value={typ} onChange={setTyp} options={['Suchkunde', 'Interessent', 'Eigentümer', 'Partner']} /></Field></div>
        : <Field label="Kontakt" hint="Zum Beispiel, wenn sich ein Ehepartner oder Erbe mit neuer Nummer meldet."><Select value={cid} onChange={setCid} options={s.contacts.map((c) => [c.id, c.name + ' · ' + c.typ])} /></Field>}
    </Modal>
  );
}
