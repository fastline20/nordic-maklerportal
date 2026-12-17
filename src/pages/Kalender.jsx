import { useState } from 'react';
import { useStore, objekt, uid, jetzt } from '../store.jsx';
import { Btn, Field, Input, Select, Area, Modal, Confirm, Seg, Tag, PageHead, tagLabel } from '../ui.jsx';
import { heute, addTage, montag } from '../seed.js';
import { min } from '../lib/assist.js';

const FARBE = { Besichtigung: ['#E6F4F5', '#1F6F77'], Notar: ['#E5F4EA', '#1E6B3A'], Akquise: ['#FFF4DB', '#8A5A00'], Bewertung: ['#F1ECFA', '#5B3E99'], Partner: ['#EEF0F0', '#4A4A47'], Intern: ['#F6F6F4', '#6B6B66'] };
const START = 7, ENDE = 20, SLOT = 30;
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

function konflikte(events) {
  const ids = new Set();
  const aktiv = events.filter((e) => e.status !== 'abgesagt');
  for (const a of aktiv) for (const b of aktiv) if (a.id < b.id && a.tag === b.tag && min(a.start) < min(b.start) + b.dauer && min(b.start) < min(a.start) + a.dauer) { ids.add(a.id); ids.add(b.id); }
  return ids;
}

export default function Kalender() {
  const { s, upd, go, route, toast, log } = useStore();
  const [ansicht, setAnsicht] = useState(() => (window.matchMedia?.('(max-width: 760px)').matches ? 'tag' : 'woche'));
  const basis = route.id && /^\d{4}-/.test(route.id) ? route.id : heute();
  const tage = ansicht === 'woche' ? Array.from({ length: 6 }, (_, i) => addTage(montag(basis), i)) : [basis];
  const [neu, setNeu] = useState(null);
  const [slots, setSlots] = useState(false);
  const sel = s.events.find((e) => e.id === route.sub);
  const konf = konflikte(s.events);
  const [drag, setDrag] = useState(null);
  const verschieben = (id, tag, start) => {
    upd((n) => { const e = n.events.find((x) => x.id === id); e.tag = tag; e.start = start; });
    const e = s.events.find((x) => x.id === id);
    log(`Termin verschoben: ${e.titel} auf ${tagLabel(tag)} ${start}`, ['kalender', tag, id]);
    toast(`Verschoben auf ${tagLabel(tag)} ${start}. Teilnehmer bekommen eine Änderung (simuliert).`);
  };
  const jetztMin = new Date().getHours() * 60 + new Date().getMinutes();
  return (
    <div className="page">
      <PageHead title="Kalender" sub="Google Kalender als Ziel; Termine mit Objekt, Teilnehmern und Vorbereitung. Ziehen verschiebt, Klick in eine freie Zeit legt an.">
        <Btn onClick={() => go('kalender', addTage(basis, ansicht === 'woche' ? -7 : -1))}>‹</Btn>
        <Btn onClick={() => go('kalender', heute())}>Heute</Btn>
        <Btn onClick={() => go('kalender', addTage(basis, ansicht === 'woche' ? 7 : 1))}>›</Btn>
        <Seg value={ansicht} onChange={setAnsicht} options={[['woche', 'Woche'], ['tag', 'Tag']]} />
        <Btn onClick={() => setSlots(true)}>Buchbare Besichtigungen</Btn>
        <Btn p onClick={() => setNeu({ tag: basis, start: '10:00' })}>+ Termin</Btn>
      </PageHead>
      {konf.size > 0 && <div className="note warn">{konf.size} Termine überschneiden sich (rot umrandet).</div>}
      <div className="cal" style={{ '--days': tage.length }}>
        <div className="ch" style={{ borderLeft: 0 }} />
        {tage.map((t) => <div key={t} className={'ch' + (t === heute() ? ' today' : t < heute() ? ' past' : '')} onClick={() => { setAnsicht('tag'); go('kalender', t); }} aria-current={t === heute() ? 'date' : undefined}>
          <span className="wd">{tagLabel(t, { weekday: 'short' })}</span> <span className="dt">{tagLabel(t, { day: '2-digit', month: '2-digit' })}</span>{t === heute() && <span className="heute-badge">Heute</span>}
        </div>)}
        <div className="hrs">{Array.from({ length: ENDE - START }, (_, i) => <div key={i} className="hr">{START + i}:00</div>)}</div>
        {tage.map((t) => (
          <div key={t} className={'day' + (t === heute() ? ' today' : t < heute() ? ' past' : '')}>
            {Array.from({ length: (ENDE - START) * 60 / SLOT }, (_, i) => { const st = hhmm(START * 60 + i * SLOT); return (
              <div key={i} className="slot" onClick={() => setNeu({ tag: t, start: st })} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag) verschieben(drag, t, st); setDrag(null); }} title={`${st} frei`} />); })}
            {t === heute() && jetztMin > START * 60 && jetztMin < ENDE * 60 && <div className="nowline" style={{ top: ((jetztMin - START * 60) / SLOT) * 22 }}><span>{String(Math.floor(jetztMin / 60)).padStart(2, '0')}:{String(jetztMin % 60).padStart(2, '0')}</span></div>}
            {s.events.filter((e) => e.tag === t).map((e) => { const [bg, fg] = FARBE[e.typ] || FARBE.Intern; const top = ((min(e.start) - START * 60) / SLOT) * 22; return (
              <div key={e.id} draggable onDragStart={() => setDrag(e.id)} className={'ev' + (konf.has(e.id) ? ' conf' : '') + (e.status === 'abgesagt' ? ' abg' : '')} style={{ top, height: Math.max(20, (e.dauer / SLOT) * 22 - 2), background: bg, borderColor: fg, color: '#1D1D1B' }} onClick={() => go('kalender', t, e.id)}>
                <b>{e.start}</b> {e.titel}<div className="tiny" style={{ color: fg }}>{e.mit}</div>
              </div>); })}
          </div>
        ))}
      </div>
      <div className="row wrap small">{Object.entries(FARBE).map(([k, [bg, fg]]) => <span key={k} className="row" style={{ gap: 4 }}><i style={{ width: 12, height: 12, background: bg, borderLeft: `3px solid ${fg}`, display: 'inline-block' }} />{k}</span>)}<span className="muted">· Abgleich mit Google Kalender im Echtbetrieb alle 5 Minuten</span></div>
      {neu && <TerminForm init={neu} onClose={() => setNeu(null)} />}
      {sel && <TerminDetail e={sel} konf={konf.has(sel.id)} onClose={() => go('kalender', sel.tag)} />}
      {slots && <Slots onClose={() => setSlots(false)} />}
    </div>
  );
}

function TerminForm({ init, onClose, bearbeiten }) {
  const { s, upd, toast, log, go } = useStore();
  const [f, setF] = useState({ titel: '', typ: 'Besichtigung', dauer: 45, objektId: '', mit: '', ort: '', vorbereitung: '', ...init });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const kollision = s.events.find((e) => e.id !== f.id && e.status !== 'abgesagt' && e.tag === f.tag && min(e.start) < min(f.start) + Number(f.dauer) && min(f.start) < min(e.start) + e.dauer);
  const speichern = () => {
    const o = objekt(s, f.objektId);
    const titel = f.titel || f.typ + (o ? ' ' + o.ort : '');
    if (bearbeiten) upd((n) => { Object.assign(n.events.find((x) => x.id === f.id), { ...f, titel, dauer: Number(f.dauer) }); });
    else { const id = uid('e'); upd((n) => { n.events.push({ ...f, id, titel, dauer: Number(f.dauer), ort: f.ort || o?.ort || '', status: 'bestätigt', erinnert: false }); }); log('Termin angelegt: ' + titel, ['kalender', f.tag, id]); }
    toast(bearbeiten ? 'Termin gespeichert' : 'Termin angelegt' + (f.mit ? '; Einladung an Teilnehmer (simuliert)' : '')); onClose();
  };
  return (
    <Modal title={bearbeiten ? 'Termin bearbeiten' : 'Neuer Termin'} onClose={onClose} footer={<><Btn onClick={onClose}>Abbrechen</Btn><Btn p onClick={speichern}>Speichern</Btn></>}>
      <div className="g2">
        <Field label="Art"><Select value={f.typ} onChange={(v) => setF((x) => ({ ...x, typ: v, dauer: v === 'Besichtigung' ? 45 : v === 'Bewertung' ? 90 : 60 }))} options={Object.keys(FARBE)} /></Field>
        <Field label="Titel (leer = automatisch)"><Input value={f.titel} onChange={set('titel')} /></Field>
        <Field label="Tag"><Input type="date" value={f.tag} onChange={set('tag')} /></Field>
        <div className="g2"><Field label="Beginn"><Input type="time" step="900" value={f.start} onChange={set('start')} /></Field><Field label="Minuten"><Input type="number" step="15" value={f.dauer} onChange={set('dauer')} /></Field></div>
        <Field label="Objekt"><Select value={f.objektId} onChange={set('objektId')} options={[['', '–'], ...s.objects.map((o) => [o.id, o.id + ' ' + o.ort])]} /></Field>
        <Field label="Mit"><Input value={f.mit} onChange={set('mit')} list="kontakte-dl" placeholder="Name" /></Field>
      </div>
      <datalist id="kontakte-dl">{s.contacts.map((c) => <option key={c.id} value={c.name} />)}</datalist>
      <Field label="Ort"><Input value={f.ort} onChange={set('ort')} /></Field>
      <Field label="Vorbereitung"><Area rows={3} value={f.vorbereitung} onChange={set('vorbereitung')} /></Field>
      {kollision && <div className="note warn">Überschneidet sich mit „{kollision.titel}“ ({kollision.start}, {kollision.dauer} Min.).{f.objektId && kollision.ort && kollision.ort !== (objekt(s, f.objektId)?.ort) ? ' Andere Stadt: Fahrzeit einplanen.' : ''}</div>}
    </Modal>
  );
}

function TerminDetail({ e, konf, onClose }) {
  const { s, upd, toast, go, log } = useStore();
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);
  const o = objekt(s, e.objektId);
  const u = (fn) => upd((n) => fn(n.events.find((x) => x.id === e.id)));
  if (edit) return <TerminForm init={e} bearbeiten onClose={() => setEdit(false)} />;
  return (
    <Modal title={e.titel} onClose={onClose} footer={<><Btn danger ghost onClick={() => setDel(true)}>Löschen</Btn><span className="grow" /><Btn onClick={() => setEdit(true)}>Bearbeiten</Btn><Btn p onClick={onClose}>Schließen</Btn></>}>
      <div className="row wrap"><Tag>{e.typ}</Tag><Tag c={e.status === 'abgesagt' ? 'rot' : 'gruen'}>{e.status}</Tag>{konf && <Tag c="rot">Überschneidung</Tag>}{e.erinnert && <Tag c="grau">Erinnerung gesendet</Tag>}</div>
      <div><b>{tagLabel(e.tag, { weekday: 'long', day: 'numeric', month: 'long' })}</b>, {e.start} Uhr, {e.dauer} Minuten · {e.ort}</div>
      <div>Mit: {e.mit || '–'}</div>
      {o && <div className="row">Objekt: <Btn sm onClick={() => go('objekte', o.id)}>⌂ {o.id} {o.titel}</Btn></div>}
      <div className="note"><b>Vorbereitung</b><br />{e.vorbereitung || '–'}</div>
      <div className="row wrap">
        <Btn onClick={() => { u((x) => { x.erinnert = true; }); toast('Erinnerung an Teilnehmer gesendet (simuliert)'); }}>Erinnerung senden</Btn>
        <Btn onClick={() => { u((x) => { x.status = x.status === 'abgesagt' ? 'bestätigt' : 'abgesagt'; }); log(`Termin ${e.status === 'abgesagt' ? 'wieder bestätigt' : 'abgesagt'}: ${e.titel}`); toast(e.status === 'abgesagt' ? 'Wieder bestätigt' : 'Abgesagt; Absage an Teilnehmer (simuliert)'); }}>{e.status === 'abgesagt' ? 'Wieder bestätigen' : 'Absagen'}</Btn>
        {e.typ === 'Besichtigung' && <Btn p onClick={() => { onClose(); go('besichtigung', e.id); }}>Besichtigungsmodus</Btn>}
        {e.typ === 'Besichtigung' && <Btn onClick={() => { const id = uid('t'); upd((n) => { n.tasks.unshift({ id, titel: 'Rückmeldung nach ' + e.titel, typ: 'call', faellig: addTage(e.tag, 1), objektId: e.objektId, contactId: s.contacts.find((c) => e.mit.includes(c.name.split(' ').at(-1)))?.id || null, quelle: 'Kalender', erledigt: false, ki: 'Gesprächsleitfaden', schritte: [{ l: 'Anrufen', d: false }, { l: 'Rückmeldung notieren', d: false }], call: { nummer: '', leitfaden: '1. Eindruck\n2. Finanzierung\n3. Nächster Schritt' }, log: [{ t: jetzt(), who: 'Nele', text: 'Aus Termin angelegt' }] }); }); toast('Nachfass-Aufgabe für den Folgetag angelegt', { label: 'Öffnen', fn: () => go('aufgaben', id) }); }}>Nachfassen planen</Btn>}
        <Btn onClick={() => { u((x) => { x.tag = addTage(x.tag, 1); }); toast('Auf morgen verschoben'); onClose(); }}>+1 Tag</Btn>
      </div>
      {del && <Confirm text="Termin löschen? Teilnehmer bekommen eine Absage (simuliert)." onClose={() => setDel(false)} onYes={() => { upd((n) => { n.events = n.events.filter((x) => x.id !== e.id); }); toast('Termin gelöscht'); onClose(); }} />}
    </Modal>
  );
}

function Slots({ onClose }) {
  const { s, upd, toast, log } = useStore();
  const [objektId, setObjektId] = useState('NI-1042');
  const [tag, setTag] = useState(addTage(heute(), 2));
  const [von, setVon] = useState('15:00'); const [bis, setBis] = useState('18:00'); const [dauer, setDauer] = useState(30);
  const liste = []; for (let m = min(von); m + dauer <= min(bis); m += dauer) liste.push(hhmm(m));
  const frei = liste.filter((st) => !s.events.some((e) => e.tag === tag && e.status !== 'abgesagt' && min(e.start) < min(st) + dauer && min(st) < min(e.start) + e.dauer));
  const [link, setLink] = useState('');
  const buchen = (st) => {
    const interessent = s.contacts.find((c) => c.typ === 'Interessent' && !s.events.some((e) => e.mit.includes(c.name)))?.name || 'Interessent (Muster)';
    upd((n) => { n.events.push({ id: uid('e'), tag, start: st, dauer, typ: 'Besichtigung', titel: 'Besichtigung ' + (objekt(s, objektId)?.ort || ''), objektId, mit: interessent, ort: objekt(s, objektId)?.ort || '', vorbereitung: 'Über Buchungslink gebucht; Bestätigung und Widerrufsbelehrung gesendet.', status: 'bestätigt', erinnert: false }); });
    log(`${interessent} hat ${st} für ${objektId} gebucht`, ['kalender', tag]); toast(`${interessent} hat ${st} gebucht (simuliert)`);
  };
  return (
    <Modal title="Buchbare Besichtigungszeiten" onClose={onClose} wide>
      <p className="muted small" style={{ margin: 0 }}>Nele gibt Zeitfenster frei, Interessenten buchen über einen Link. Belegte Zeiten aus dem Kalender werden ausgelassen.</p>
      <div className="g4">
        <Field label="Objekt"><Select value={objektId} onChange={setObjektId} options={s.objects.map((o) => [o.id, o.id + ' ' + o.ort])} /></Field>
        <Field label="Tag"><Input type="date" value={tag} onChange={setTag} /></Field>
        <div className="g2"><Field label="von"><Input type="time" value={von} onChange={setVon} /></Field><Field label="bis"><Input type="time" value={bis} onChange={setBis} /></Field></div>
        <Field label="Minuten je Termin"><Select value={String(dauer)} onChange={(v) => setDauer(Number(v))} options={['20', '30', '45', '60']} /></Field>
      </div>
      <div className="row wrap">{liste.map((st) => <Btn key={st} sm disabled={!frei.includes(st)} onClick={() => buchen(st)} title={frei.includes(st) ? 'Buchung simulieren' : 'belegt'}>{st}{!frei.includes(st) ? ' belegt' : ''}</Btn>)}</div>
      <div className="row"><Btn p onClick={() => { setLink(`https://termine.nordic-immobilien.example/${objektId.toLowerCase()}/${tag}`); toast('Buchungslink erzeugt'); }}>Buchungslink erzeugen</Btn>{link && <><code className="small">{link}</code><Btn sm onClick={() => { navigator.clipboard?.writeText(link); toast('Kopiert'); }}>Kopieren</Btn></>}</div>
      <p className="tiny muted" style={{ margin: 0 }}>Klick auf eine freie Zeit simuliert eine Buchung durch einen Interessenten.</p>
    </Modal>
  );
}
