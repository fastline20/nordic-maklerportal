import { useEffect, useRef, useState } from 'react';
import { useStore, kontakt, objekt, uid, jetzt, parteienVonKontakt, objekteVonKontakt } from '../store.jsx';
import { Btn, Field, Input, Select, Area, Modal, Seg, Tag, PageHead, initials, kb } from '../ui.jsx';
import { ablegen } from '../lib/tresor.js';
import { heute } from '../seed.js';

function entwurf(s, th) {
  const c = kontakt(s, th.contactId); const last = th.nachrichten.filter((n) => n.dir === 'in').at(-1)?.text?.toLowerCase() || '';
  const vor = c ? c.name.replace(/^(Dr\.\s*)?/, '').split(' ')[0] : '';
  const o = objekt(s, th.objektId);
  if (/noch zu haben|verfügbar|frei/.test(last)) return `Guten Morgen ${vor}, ja, das Haus${o ? ' in ' + o.ort : ''} ist noch verfügbar. Heute passt es um 17:30 Uhr, soll ich Sie eintragen? Viele Grüße, Nele`;
  if (/besichtigung/.test(last)) return `Guten Tag, vielen Dank für Ihr Interesse. Für eine Besichtigung habe ich Mittwoch 16:00 Uhr (Sammeltermin) oder Donnerstag 10:00 Uhr frei. Was passt Ihnen? Viele Grüße, Nele`;
  if (/preis/.test(last)) return `Hallo ${vor}, gern. Ich bereite die Rückmeldungen aus der Besichtigung auf und rufe Sie und Ihren Mann morgen Vormittag an. Viele Grüße, Nele`;
  if (/wohnung|zimmer/.test(last)) return 'Moin, danke für Ihre Nachricht. Gerade habe ich eine Altbauwohnung in Kiel (3 Zimmer, Balkon). Darf ich Sie in meine Suchkartei aufnehmen? Dann schicke ich Ihnen das Exposé. Viele Grüße, Nele';
  return `Hallo ${vor}, vielen Dank für Ihre Nachricht. Ich melde mich heute noch bei Ihnen. Viele Grüße, Nele`;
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
    setText(''); setAnh([]); toast(`${kanal} gesendet (im Prototyp simuliert)`);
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
          <Select value="" onChange={(v) => { const tp = s.templates.find((x) => x.id === v); if (tp) setText(tp.text.replace('{name}', c?.name || '')); }} options={[['', 'Textbaustein'], ...s.templates.map((x) => [x.id, x.name])]} style={{ width: 170 }} />
          <Btn onClick={() => { setText(entwurf(s, th)); toast('Entwurf der Assistentin eingefügt, bitte prüfen'); }}>✦ Antwortentwurf</Btn>
          <Btn onClick={() => fileRef.current.click()}>📎 Anhang</Btn>
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => { hochladen([...e.target.files]); e.target.value = ''; }} />
        </div>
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
