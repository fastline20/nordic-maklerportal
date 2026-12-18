import { useState } from 'react';
import { useStore, kontakt, objekt, jetzt, uid } from '../store.jsx';
import { Btn, PageHead, Tag, Tabs, Area, Check, Seg, Input } from '../ui.jsx';
import { AUTOMATIONEN, vorschlaege, morgenbriefing } from '../lib/automationen.js';
import { heute } from '../seed.js';
import { FassungZeile } from './Textbausteine.jsx';
import { WochenberichtUebersicht } from './Wochenbericht.jsx';

// Freigaben: alles, was die Automationen vorbereitet haben, wartet hier. Ohne Freigabe geht nichts nach außen.
export default function Automationen() {
  const { s, route, go } = useStore();
  const tab = route.id === 'regeln' ? 'regeln' : 'freigaben';
  return (
    <div className="page">
      <PageHead title="Freigaben und Automationen" sub="Die Automationen bereiten Nachrichten und Aufgaben vor. Nach außen geht nur, was Nele freigibt; im Prototyp wird der Versand simuliert." />
      <Tabs value={tab} onChange={(t) => go('freigaben', t === 'regeln' ? 'regeln' : null)} tabs={[['freigaben', `Zur Freigabe (${s.entwuerfe.filter((e) => e.status === 'offen').length})`], ['regeln', `Automationen (${AUTOMATIONEN.length})`]]} />
      {tab === 'freigaben' ? <Freigaben /> : <Regeln />}
    </div>
  );
}

function Freigaben() {
  const { s } = useStore();
  const [filter, setFilter] = useState('offen');
  const liste = s.entwuerfe.filter((e) => e.status === filter);
  return (
    <div className="col">
      <Seg value={filter} onChange={setFilter} options={[['offen', 'Offen'], ['freigegeben', 'Freigegeben'], ['verworfen', 'Verworfen']]} />
      {liste.map((e) => <Entwurf key={e.id} e={e} />)}
      {!liste.length && <div className="card empty">{filter === 'offen' ? 'Nichts zur Freigabe. Die Automationen laufen beim Öffnen und alle 15 Minuten.' : 'Leer'}</div>}
    </div>
  );
}

function Entwurf({ e }) {
  const { s, upd, go, toast, freigeben, verwerfen, log } = useStore();
  const [text, setText] = useState(e.text);
  const c = kontakt(s, e.an); const o = objekt(s, e.objektId);
  const auto = AUTOMATIONEN.find((a) => a.key === e.auto);
  const ev = e.aktion?.eventId ? s.events.find((x) => x.id === e.aktion.eventId) : null;
  const antwort = (art, wert) => upd((n) => {
    const x = n.entwuerfe.find((y) => y.id === e.id); x.antwort = { art, wert, t: jetzt() };
    const th = n.threads.find((t) => t.contactId === e.an);
    if (art === 'erinnerung') {
      th?.nachrichten.push({ id: uid('n'), kanal: 'WhatsApp', dir: 'in', zeit: jetzt(), text: wert === 'ja' ? 'Danke für die Erinnerung, wir sind pünktlich da!' : 'Oh je, bei uns ist leider etwas dazwischengekommen. Können wir einen neuen Termin finden?', simuliert: true });
      const ev2 = n.events.find((y) => y.id === e.aktion.eventId);
      if (wert === 'nein' && ev2) { ev2.teilnehmer = (ev2.teilnehmer || []).filter((id) => id !== e.an); if (!ev2.teilnehmer.length) ev2.status = 'abgesagt'; }
      n.aktivitaeten.unshift({ t: jetzt(), text: `${c?.name}: ${wert === 'ja' ? 'bestätigt' : 'abgesagt'} (${ev2?.titel})${wert === 'nein' && ev2?.status === 'abgesagt' ? ', Termin frei' : ''}`, ref: ['kalender', ev2?.tag, ev2?.id] });
    }
    if (art === 'feedback') {
      th?.nachrichten.push({ id: uid('n'), kanal: 'WhatsApp', dir: 'in', zeit: jetzt(), text: wert.text, simuliert: true });
      const ob = n.objects.find((y) => y.id === e.objektId); (ob.feedback ||= []).unshift({ contactId: e.an, note: wert.note, text: wert.text, datum: heute() });
      n.aktivitaeten.unshift({ t: jetzt(), text: `Feedback von ${c?.name} zu ${e.objektId}: ${wert.note} von 5`, ref: ['objekte', e.objektId] });
    }
  });
  return (
    <div className="card col" style={{ gap: 8 }}>
      <div className="row wrap" style={{ gap: 6 }}>
        <Tag c="grau">{auto?.name || ({ expose: 'Exposé-Studio', wiedervorlage: 'Wiedervorlage Eigentümer' }[e.auto] || e.auto)}</Tag>{e.typ === 'aufgabe' ? <Tag c="gelb">Aufgabe</Tag> : <Tag>{e.kanal}</Tag>}
        {e.autoVersand && e.status === 'offen' && <Tag c="gruen">geht automatisch{e.sendeAb ? ' ' + new Date(e.sendeAb).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''} (Simulation)</Tag>}
        {e.automatisch && <Tag c="gruen">automatisch gesendet</Tag>}
        {c && <button className="linkbtn" style={{ margin: 0 }} onClick={() => go('kontakte', c.id)}>an {c.name}</button>}
        {o && <button className="linkbtn" style={{ margin: 0 }} onClick={() => go('objekte', o.id)}>{o.id}</button>}
        <span className="grow" /><span className="tiny muted">{e.status === 'freigegeben' ? 'freigegeben ' + e.freigegeben : 'erstellt ' + e.erstellt}</span>
      </div>
      <b>{e.betreff}</b>
      <FassungZeile e={e} onText={setText} />
      {e.anhang && <div className="tiny muted">📎 Anhang: {e.anhang} (wird beim Versand erzeugt, Simulation)</div>}
      {e.status === 'offen' ? <Area rows={Math.min(12, text.split('\n').length + 1)} value={text} onChange={setText} /> : <div className="small" style={{ whiteSpace: 'pre-line' }}>{e.text}</div>}
      {e.status === 'offen' && <div className="row wrap">
        <Btn p onClick={() => { freigeben(e.id, text); toast(e.typ === 'aufgabe' ? 'Aufgabe angelegt' : `Freigegeben: ${e.kanal} an ${c?.name} (Versand simuliert)`); }}>{e.typ === 'aufgabe' ? 'Als Aufgabe anlegen' : 'Freigeben und senden'}</Btn>
        <Btn ghost onClick={() => { verwerfen(e.id); log('Entwurf verworfen: ' + e.betreff); }}>Verwerfen</Btn>
        {e.sendeAm && <span className="tiny muted">geplant für {new Date(e.sendeAm + 'T12:00').toLocaleDateString('de-DE')}</span>}
      </div>}
      {e.status === 'freigegeben' && e.aktion?.art === 'erinnerung' && !e.antwort && <div className="row wrap"><span className="small muted">Antwort simulieren:</span><Btn sm onClick={() => antwort('erinnerung', 'ja')}>kommt</Btn><Btn sm onClick={() => antwort('erinnerung', 'nein')}>sagt ab</Btn></div>}
      {e.status === 'freigegeben' && e.aktion?.art === 'feedback' && !e.antwort && <FeedbackErfassen onOk={(w) => antwort('feedback', w)} />}
      {e.antwort && <div className="note small">Antwort: {e.antwort.art === 'erinnerung' ? (e.antwort.wert === 'ja' ? 'kommt' : 'sagt ab' + (ev?.status === 'abgesagt' ? '; Termin ist wieder frei' : '; Platz im Termin frei')) : `${e.antwort.wert.note} von 5 · ${e.antwort.wert.text}`}</div>}
    </div>
  );
}

function FeedbackErfassen({ onOk }) {
  const [note, setNote] = useState(4); const [text, setText] = useState('');
  return (
    <div className="row wrap"><span className="small muted">Antwort erfassen, Interesse nach Ihrem Eindruck:</span>
      <Seg value={String(note)} onChange={(v) => setNote(Number(v))} options={['1', '2', '3', '4', '5']} />
      <input className="in" style={{ maxWidth: 260 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="z. B. Garten toll, Küche alt" />
      <Btn sm disabled={!text} onClick={() => onOk({ note, text })}>Speichern</Btn>
    </div>
  );
}

function Regeln() {
  const { s, upd, toast, automatikLauf } = useStore();
  const h = heute();
  const zahl = (k) => s.entwuerfe.filter((e) => e.auto === k).length;
  return (
    <div className="col">
      {AUTOMATIONEN.map((a) => {
        const st = s.autos.find((x) => x.key === a.key) || { an: false };
        const jetztAusfuehren = () => {
          if (a.key === 'briefing' || a.key === 'dokumente') { automatikLauf(a.key); toast(a.key === 'briefing' ? 'Morgenbriefing an die Assistentin geschickt' : 'Dokumenten-Eingang läuft beim Ablegen'); return; }
          const n = vorschlaege(s, a.key, h, { erzwingen: true }).length;
          automatikLauf(a.key, { erzwingen: true });
          toast(n ? `${n} neue Entwürfe zur Freigabe` : 'Nichts Neues: alles schon vorbereitet oder kein Anlass');
        };
        return (
          <div key={a.key} className="card">
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div className="grow"><div className="row wrap" style={{ gap: 6 }}><b>{a.name}</b><Tag c="grau">{a.wann}</Tag></div><div className="small muted">{a.text}</div>
                <div className="tiny muted" style={{ marginTop: 4 }}>{a.key === 'dokumente' ? `${(s.dokEingang || []).length} Dokumente erkannt` : a.key === 'briefing' ? `zuletzt ${s.autoLauf.briefing || '–'}` : `${zahl(a.key)} Entwürfe bisher · zuletzt ${s.autoLauf[a.key] || '–'}`}</div></div>
              <Check checked={st.an} onChange={(v) => upd((n) => { const x = n.autos.find((y) => y.key === a.key); if (x) x.an = v; })}>an</Check>
              <Btn sm onClick={jetztAusfuehren} disabled={!st.an}>Jetzt ausführen</Btn>
            </div>
 {a.key === 'bericht' && <WochenberichtUebersicht />}
            {a.key === 'bewertung' && <div className="row small" style={{ marginTop: 8, gap: 8 }}><span>Entwurf</span><Input type="number" min={0} style={{ width: 70 }} value={s.settings.bewertungNachTagen ?? 7} onChange={(v) => upd((n) => { n.settings.bewertungNachTagen = Math.max(0, Number(v) || 0); })} /><span>Tage nach dem Notartermin, einmal je Partei</span></div>}
            {a.key === 'briefing' && <div className="note small" style={{ marginTop: 8, whiteSpace: 'pre-line' }}>{morgenbriefing(s, h).join('\n')}</div>}
            {a.key === 'dokumente' && (s.dokEingang || []).slice(0, 4).map((d, i) => <div key={i} className="tiny muted">{d.t} · {d.name} → {d.typ}{d.objektId ? ' · ' + d.objektId : ''}{d.sensibel ? ' · sensibel' : ''}</div>)}
          </div>);
      })}
      <p className="tiny muted">Im Echtbetrieb laufen die Regeln als Vercel Cron Jobs und über die Webhooks von WhatsApp, Mail und PropStack. Im Prototyp laufen sie im Browser beim Öffnen und alle 15 Minuten.</p>
    </div>
  );
}
