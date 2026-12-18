import { useEffect, useState } from 'react';
import { useStore, kontakt, objekt, uid, jetzt } from '../store.jsx';
import { Btn, Field, Input, Select, Area, Check, Modal, Confirm, Tabs, Seg, Tag, PageHead, tagLabel } from '../ui.jsx';
import { heute, addTage } from '../seed.js';
import { dringlichkeit, istDringend, sortiereAufgaben } from '../lib/aufgaben.js';
import { uhrBis } from '../lib/anfragen.js';
import { UhrChip } from './Anfragen.jsx';

const TYP = { bauamt: 'Behörde', mail: 'Mail', call: 'Anruf', pruefen: 'Prüfen', allgemein: 'Allgemein' };

export default function Aufgaben() {
  const { s, upd, go, route, toast, log } = useStore();
  const [filter, setFilter] = useState('offen');
  const [obj, setObj] = useState('');
  const [neu, setNeu] = useState(route.id === 'neu');
  useEffect(() => { if (route.id === 'neu') setNeu(true); }, [route.id]);
  const h = heute();
  const anzDringend = s.tasks.filter((t) => istDringend(t, h)).length;
  const liste = sortiereAufgaben(s.tasks.filter((t) => (filter === 'offen' ? !t.erledigt : filter === 'dringend' ? istDringend(t, h) : filter === 'heute' ? !t.erledigt && t.faellig <= h : filter === 'woche' ? !t.erledigt && t.faellig <= addTage(h, 7) : t.erledigt) && (!obj || t.objektId === obj)), h);
  const sel = s.tasks.find((t) => t.id === route.id) || (route.id !== 'neu' && liste[0]);
  return (
    <div className="page">
      <PageHead title="Aufgaben" sub="Jede Aufgabe mit Lösungsweg, Arbeitsbereich und Protokoll. Die Assistentin bereitet vor, Nele prüft und gibt frei.">
        <Seg value={filter} onChange={setFilter} options={[['dringend', `⚑ Dringend${anzDringend ? ` (${anzDringend})` : ''}`], ['heute', 'Fällig'], ['woche', '7 Tage'], ['offen', 'Alle offenen'], ['erledigt', 'Erledigt']]} />
        <Select value={obj} onChange={setObj} options={[['', 'Alle Objekte'], ...s.objects.map((o) => [o.id, o.id + ' ' + o.ort])]} />
        <Btn p onClick={() => setNeu(true)}>+ Aufgabe</Btn>
      </PageHead>
      <div className={'split' + (route.id && route.id !== 'neu' ? ' sel' : '')} style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 360px) 1fr', gap: 16, alignItems: 'start' }}>
        <div className="card pad0 list">
          {liste.map((t) => { const d = dringlichkeit(t, h); return (
            <div key={t.id} className={'li' + (d ? ' flag' : '') + (sel?.id === t.id ? ' on' : '')} onClick={() => go('aufgaben', t.id)}>
              <input type="checkbox" checked={t.erledigt} onClick={(e) => e.stopPropagation()} onChange={() => { upd((n) => { const x = n.tasks.find((y) => y.id === t.id); x.erledigt = !x.erledigt; x.log.unshift({ t: jetzt(), who: 'Nele', text: x.erledigt ? 'Erledigt' : 'Wieder geöffnet' }); }); if (!t.erledigt) toast('Erledigt', { label: 'Rückgängig', fn: () => upd((n) => { n.tasks.find((y) => y.id === t.id).erledigt = false; }) }); }} aria-label="erledigt" />
              <div className="grow">
                <div className="t" style={t.erledigt ? { textDecoration: 'line-through', color: 'var(--ink-3)' } : null}>{t.titel}</div>
                <div className="small muted row" style={{ gap: 6 }}><span style={{ color: t.faellig < h && !t.erledigt ? 'var(--rot)' : undefined }}>{t.faellig === h ? 'heute' : tagLabel(t.faellig)}</span>{t.objektId && <span>· {t.objektId}</span>}<span>· {t.schritte.filter((x) => x.d).length}/{t.schritte.length}</span></div>{t.antwortBis && !t.erledigt && <UhrChip uhr={uhrBis(t.antwortBis)} />}
              </div>
              <div className="col" style={{ gap: 4, alignItems: 'flex-end' }}>
                {d && <span className="flagtag">⚑ {d === 'überfällig' ? 'Überfällig' : 'Dringend'}</span>}
                <Tag c="grau">{TYP[t.typ]}</Tag>
              </div>
            </div>
          ); })}
          {!liste.length && <div className="empty">Keine Aufgaben in dieser Ansicht.</div>}
        </div>
        <div className="split-d"><button className="mback" onClick={() => go('aufgaben')}>‹ Alle Aufgaben</button>{sel ? <Detail key={sel.id} t={sel} /> : <div className="card empty">Aufgabe wählen</div>}</div>
      </div>
      {neu && <NeueAufgabe onClose={() => { setNeu(false); if (route.id === 'neu') go('aufgaben'); }} />}
    </div>
  );
}

function NeueAufgabe({ onClose }) {
  const { s, upd, go, log } = useStore();
  const [f, setF] = useState({ titel: '', typ: 'allgemein', faellig: heute(), objektId: '', contactId: '', vorlage: '', dringend: false });
  const vorlagen = { '': [], grundbuch: ['Flurstück und Eigentümer prüfen', 'Vollmacht anhängen', 'Antrag an Grundbuchamt senden', 'Auszug ins Objekt laden'], energie: ['Objektdaten zusammenstellen', 'Anfrage an Zabel', 'Begehung eintragen', 'Ausweis ins Objekt laden'], besichtigung: ['Termine anbieten', 'Bestätigung senden', 'Unterlagen vorbereiten', 'Rückmeldung einholen'] };
  const speichern = () => {
    const id = uid('t');
    const schritte = (vorlagen[f.vorlage] || []).map((l) => ({ l, d: false }));
    upd((n) => { n.tasks.unshift({ id, titel: f.titel, typ: f.typ, faellig: f.faellig, dringend: f.dringend, objektId: f.objektId || null, contactId: f.contactId || null, vorgangId: f.objektId ? n.deals.find((d) => d.objektId === f.objektId)?.id : null, quelle: 'Nele', erledigt: false, ki: '', schritte: schritte.length ? schritte : [{ l: f.titel, d: false }], log: [{ t: jetzt(), who: 'Nele', text: 'Angelegt' }], ...(f.typ === 'mail' ? { mail: { an: kontakt(s, f.contactId)?.mails[0] || '', betreff: f.titel, text: '', gesendet: false } } : {}), ...(f.typ === 'call' ? { call: { nummer: kontakt(s, f.contactId)?.phones[0] || '', leitfaden: '' } } : {}) }); });
    log('Aufgabe angelegt: ' + f.titel, ['aufgaben', id]); onClose(); go('aufgaben', id);
  };
  return (
    <Modal title="Neue Aufgabe" onClose={onClose} footer={<><Btn onClick={onClose}>Abbrechen</Btn><Btn p disabled={!f.titel} onClick={speichern}>Anlegen</Btn></>}>
      <Field label="Titel"><Input value={f.titel} onChange={(v) => setF({ ...f, titel: v })} autoFocus placeholder="Was ist zu tun?" /></Field>
      <div className="g2">
        <Field label="Art"><Select value={f.typ} onChange={(v) => setF({ ...f, typ: v })} options={Object.entries(TYP)} /></Field>
        <Field label="Fällig"><Input type="date" value={f.faellig} onChange={(v) => setF({ ...f, faellig: v })} /></Field>
        <Field label="Objekt"><Select value={f.objektId} onChange={(v) => setF({ ...f, objektId: v })} options={[['', '–'], ...s.objects.map((o) => [o.id, o.id + ' ' + o.titel])]} /></Field>
        <Field label="Kontakt"><Select value={f.contactId} onChange={(v) => setF({ ...f, contactId: v })} options={[['', '–'], ...s.contacts.map((c) => [c.id, c.name])]} /></Field>
      </div>
      <Field label="Lösungsweg aus Vorlage"><Select value={f.vorlage} onChange={(v) => setF({ ...f, vorlage: v })} options={[['', 'ohne'], ['grundbuch', 'Grundbuchauszug'], ['energie', 'Energieausweis'], ['besichtigung', 'Besichtigung']]} /></Field>
      <Check checked={f.dringend} onChange={(v) => setF({ ...f, dringend: v })}>⚑ Dringend, in der Liste oben und rot markieren</Check>
    </Modal>
  );
}

function Detail({ t }) {
  const { s, upd, go, toast, log } = useStore();
  const [tab, setTab] = useState(t.mail ? 'mail' : t.call ? 'anruf' : 'weg');
  const [kommentar, setKommentar] = useState('');
  const [neuerSchritt, setNeuerSchritt] = useState('');
  const [del, setDel] = useState(false);
  const [anruf, setAnruf] = useState(null);
  const [notiz, setNotiz] = useState('');
  useEffect(() => { if (!anruf) return; const i = setInterval(() => setAnruf((a) => a && { ...a, sek: a.sek + 1 }), 1000); return () => clearInterval(i); }, [!!anruf]);
  const u = (fn) => upd((n) => fn(n.tasks.find((x) => x.id === t.id)));
  const o = objekt(s, t.objektId); const c = kontakt(s, t.contactId);
  const fortschritt = t.schritte.filter((x) => x.d).length / (t.schritte.length || 1);

  const mailSenden = () => {
    u((x) => { x.mail.gesendet = true; x.log.unshift({ t: jetzt(), who: 'Nele', text: `Mail an ${x.mail.an} gesendet (simuliert): ${x.mail.betreff}` }); const st = x.schritte.find((y) => !y.d && /send|anfrage/i.test(y.l)); if (st) st.d = true; });
    upd((n) => { let th = n.threads.find((h) => h.contactId === t.contactId && t.contactId); if (!th && t.contactId) { th = { id: uid('th'), contactId: t.contactId, ordner: 'Posteingang', ungelesen: false, objektId: t.objektId, nachrichten: [] }; n.threads.unshift(th); } if (th) th.nachrichten.push({ id: uid('n'), kanal: 'Mail', dir: 'out', zeit: jetzt(), text: t.mail.betreff + '\n\n' + t.mail.text }); });
    log(`Mail gesendet: ${t.mail.betreff}`, ['aufgaben', t.id]);
    toast('Gesendet (im Prototyp nur simuliert) und im Verlauf abgelegt');
  };
  const anrufEnde = () => {
    const dauer = `${Math.floor(anruf.sek / 60)}:${String(anruf.sek % 60).padStart(2, '0')}`;
    u((x) => { x.log.unshift({ t: jetzt(), who: 'Nele', text: `Anruf ${dauer} Min.: ${notiz || 'ohne Notiz'}` }); const st = x.schritte.find((y) => !y.d && /anruf|anrufen/i.test(y.l)); if (st) st.d = true; });
    upd((n) => { const th = n.threads.find((h) => h.contactId === t.contactId); if (th) th.nachrichten.push({ id: uid('n'), kanal: 'Telefon', dir: 'call', zeit: jetzt() + ' · ' + dauer + ' Min.', text: notiz || 'Gespräch', zeilen: [['Transkript', 'Im Echtbetrieb kommt hier das Transkript der Cloud-Telefonanlage.']] }); });
    setAnruf(null); setNotiz(''); toast('Gespräch im Protokoll und im Verlauf gespeichert');
  };

  const d = dringlichkeit(t, heute());
  const dringendUmschalten = () => u((x) => {
    const war = istDringend(x, heute());
    x.dringend = !war;
    if (war) x.titel = x.titel.replace(/^Frist (dringend|überfällig): /, 'Frist: ');
    x.log.unshift({ t: jetzt(), who: 'Nele', text: war ? 'Markierung „dringend“ entfernt' : 'Als dringend markiert' });
  });
  return (
    <div className={'card col' + (d ? ' flagcard' : '')} style={{ gap: 14 }}>
      {d && <div className="flagbar">⚑ {d === 'überfällig' ? `Überfällig seit ${tagLabel(t.faellig)}` : 'Dringend'}{d === 'dringend' && <span className="small"> · zuerst erledigen</span>}</div>}
      <div className="row sp wrap">
        <input className="in" style={{ fontSize: 18, fontWeight: 600, border: 0, padding: 0, flex: '1 1 260px', minWidth: 0 }} value={t.titel} onChange={(e) => u((x) => { x.titel = e.target.value; })} aria-label="Titel" />
        <div className="row wrap">
          <Btn p={!t.erledigt} onClick={() => { u((x) => { x.erledigt = !x.erledigt; x.log.unshift({ t: jetzt(), who: 'Nele', text: x.erledigt ? 'Erledigt' : 'Wieder geöffnet' }); }); toast(t.erledigt ? 'Wieder geöffnet' : 'Erledigt'); }}>{t.erledigt ? 'Wieder öffnen' : '✓ Erledigt'}</Btn>
          {!t.erledigt && d !== 'überfällig' && <Btn onClick={dringendUmschalten}>{d ? 'Nicht mehr dringend' : '⚑ Als dringend markieren'}</Btn>}
          <Btn ghost danger onClick={() => setDel(true)}>Löschen</Btn>
        </div>
      </div>
      <div className="row wrap small">
        <Field label="Fällig"><Input type="date" value={t.faellig} onChange={(v) => u((x) => { x.faellig = v; x.log.unshift({ t: jetzt(), who: 'Nele', text: 'Fällig verschoben auf ' + v }); })} /></Field>
        <Btn sm onClick={() => u((x) => { x.faellig = addTage(x.faellig, 1); })}>+1 Tag</Btn>
        <Btn sm onClick={() => u((x) => { x.faellig = addTage(x.faellig, 7); })}>+1 Woche</Btn>
        {o && <Btn sm onClick={() => go('objekte', o.id)}>⌂ {o.id} {o.ort}</Btn>}
        {c && <Btn sm onClick={() => go('kontakte', c.id)}>☺ {c.name}</Btn>}
        {t.vorgangId && <Btn sm onClick={() => go('vorgaenge', t.vorgangId)}>➜ Vorgang</Btn>}
        {t.ki && <Tag>KI-Lösung: {t.ki}</Tag>}<Tag c="grau">Quelle: {t.quelle}</Tag>
      </div>
      <div className="progress"><div style={{ width: fortschritt * 100 + '%' }} /></div>
      <Tabs value={tab} onChange={setTab} tabs={[['weg', 'Lösungsweg'], ...(t.mail ? [['mail', 'Mail']] : []), ...(t.call ? [['anruf', 'Anruf']] : []), ...(t.pruefpunkte ? [['pruef', 'Prüfpunkte']] : []), ['protokoll', `Protokoll (${t.log.length})`]]} />
      {tab === 'weg' && (
        <div className="col">
          {t.schritte.map((st, i) => (
            <div key={i} className="row">
              <Check checked={st.d} onChange={(v) => u((x) => { x.schritte[i].d = v; x.log.unshift({ t: jetzt(), who: 'Nele', text: (v ? 'Schritt erledigt: ' : 'Schritt offen: ') + st.l }); })}><span style={st.d ? { textDecoration: 'line-through', color: 'var(--ink-3)' } : null}>{st.l}</span></Check>
              {st.who && <Tag c="grau">{st.who}</Tag>}
              <span className="grow" />
              <Btn sm ghost onClick={() => u((x) => { x.schritte.splice(i, 1); })} aria-label="Schritt entfernen">✕</Btn>
            </div>
          ))}
          <div className="row"><Input value={neuerSchritt} onChange={setNeuerSchritt} placeholder="Schritt hinzufügen" onKeyDown={(e) => { if (e.key === 'Enter' && neuerSchritt) { u((x) => { x.schritte.push({ l: neuerSchritt, d: false }); }); setNeuerSchritt(''); } }} /><Btn onClick={() => { if (neuerSchritt) { u((x) => { x.schritte.push({ l: neuerSchritt, d: false }); }); setNeuerSchritt(''); } }}>+</Btn></div>
          {t.recherche && <div className="note"><b>Recherche der Assistentin:</b> {t.recherche}</div>}
          {t.unterlagen && <div><h3>Unterlagen</h3>{t.unterlagen.map(([l, d], i) => <Check key={i} checked={d} onChange={(v) => u((x) => { x.unterlagen[i][1] = v; })}>{l}</Check>)}</div>}
        </div>
      )}
      {tab === 'mail' && t.mail && (
        <div className="col">
          {t.mail.gesendet && <div className="note">Gesendet. Antwort wird dem Vorgang zugeordnet; Wiedervorlage läuft.</div>}
          <Field label="An"><Input value={t.mail.an} onChange={(v) => u((x) => { x.mail.an = v; })} /></Field>
          <Field label="Betreff"><Input value={t.mail.betreff} onChange={(v) => u((x) => { x.mail.betreff = v; })} /></Field>
          <Field label="Text"><Area rows={9} value={t.mail.text} onChange={(v) => u((x) => { x.mail.text = v; })} /></Field>
          <div className="row wrap">
            <Select value="" onChange={(v) => { const tp = s.templates.find((x) => x.id === v); if (tp) u((x) => { x.mail.text = tp.text.replace('{name}', c?.name || ''); }); }} options={[['', 'Textbaustein einfügen'], ...s.templates.map((x) => [x.id, x.name])]} />
            <Btn onClick={() => { u((x) => { x.mail.text = x.mail.text.replace(/\n\nMit freundlichen Grüßen[\s\S]*$/, '') + '\n\nMit freundlichen Grüßen\nNele\nNordic Immobilien GmbH'; }); toast('Signatur eingefügt'); }}>Signatur</Btn>
            <span className="grow" />
            <Btn p onClick={mailSenden}>{t.mail.gesendet ? 'Erneut senden' : 'Senden'}</Btn>
          </div>
          <p className="tiny muted" style={{ margin: 0 }}>Im Prototyp geht keine Mail hinaus. Im Echtbetrieb über das IONOS-Postfach, abgelegt im Verlauf des Kontakts.</p>
        </div>
      )}
      {tab === 'anruf' && t.call && (
        <div className="col">
          <div className="row"><b className="mono" style={{ fontSize: 18 }}>{t.call.nummer}</b>{!anruf ? <Btn p onClick={() => setAnruf({ sek: 0 })}>Anrufen</Btn> : <><Tag c="rot">läuft {Math.floor(anruf.sek / 60)}:{String(anruf.sek % 60).padStart(2, '0')}</Tag><Btn p onClick={anrufEnde}>Auflegen und speichern</Btn></>}</div>
          {t.call.leitfaden && <div className="note" style={{ whiteSpace: 'pre-wrap' }}><b>Leitfaden</b>{'\n'}{t.call.leitfaden}</div>}
          <Field label="Notiz zum Gespräch"><Area value={notiz} onChange={setNotiz} placeholder="Ergebnis, Zusagen, nächste Schritte" /></Field>
          <p className="tiny muted" style={{ margin: 0 }}>Im Echtbetrieb über die Cloud-Telefonanlage; das Transkript landet automatisch beim Kontakt.</p>
        </div>
      )}
      {tab === 'pruef' && t.pruefpunkte && <div className="col">{t.pruefpunkte.map(([l, d], i) => <Check key={i} checked={d} onChange={(v) => u((x) => { x.pruefpunkte[i][1] = v; })}>{l}</Check>)}</div>}
      {tab === 'protokoll' && (
        <div className="col">
          <div className="row"><Input value={kommentar} onChange={setKommentar} placeholder="Kommentar" onKeyDown={(e) => { if (e.key === 'Enter' && kommentar) { u((x) => { x.log.unshift({ t: jetzt(), who: 'Nele', text: '💬 ' + kommentar }); }); setKommentar(''); } }} /><Btn onClick={() => { if (kommentar) { u((x) => { x.log.unshift({ t: jetzt(), who: 'Nele', text: '💬 ' + kommentar }); }); setKommentar(''); } }}>Kommentieren</Btn></div>
          {t.log.map((l, i) => <div key={i} className="row small" style={{ borderBottom: '1px solid var(--line)', padding: '5px 0' }}><span className="muted mono" style={{ width: 100 }}>{l.t}</span><Tag c="grau">{l.who}</Tag><span className="grow">{l.text}</span></div>)}
        </div>
      )}
      {del && <Confirm text={`Aufgabe „${t.titel}“ löschen?`} onClose={() => setDel(false)} onYes={() => { upd((n) => { n.tasks = n.tasks.filter((x) => x.id !== t.id); }); go('aufgaben'); toast('Aufgabe gelöscht'); }} />}
    </div>
  );
}
