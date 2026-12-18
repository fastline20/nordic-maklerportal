import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore, SichtStore } from './store.jsx';
import { Btn, Field, Input } from './ui.jsx';
import { verstehe } from './lib/assist.js';
import { heute } from './seed.js';
import { InstallHinweis } from './pwa.jsx';
import Uebersicht from './pages/Uebersicht.jsx';
import Aufgaben from './pages/Aufgaben.jsx';
import Kommunikation from './pages/Kommunikation.jsx';
import Kalender from './pages/Kalender.jsx';
import Kontakte from './pages/Kontakte.jsx';
import Suchkunden from './pages/Suchkunden.jsx';
import Objekte from './pages/Objekte.jsx';
import Vorgaenge from './pages/Vorgaenge.jsx';
import Dateien from './pages/Dateien.jsx';
import Wertermittlung from './pages/Wertermittlung.jsx';
import Expose from './pages/Expose.jsx';
import KI from './pages/KI.jsx';
import Einstellungen from './pages/Einstellungen.jsx';
import Automationen from './pages/Automationen.jsx';
import Besichtigung from './pages/Besichtigung.jsx';
import Uebergabe from './pages/Uebergabe.jsx';
import Abschluss from './pages/Abschluss.jsx';
import Cockpit from './pages/Cockpit.jsx';
import Preisgespraech from './pages/Preisgespraech.jsx';
import Empfehlungen from './pages/Empfehlungen.jsx';
import Radar from './pages/Radar.jsx';
import Fahrtenbuch from './pages/Fahrtenbuch.jsx';
import Finanzierung from './pages/Finanzierung.jsx';
import Mitbewerber from './pages/Mitbewerber.jsx';
import Signatur from './pages/Signatur.jsx';
import Rechnungen from './pages/Rechnungen.jsx';
import Pipeline from './pages/Pipeline.jsx';
import Vertretung from './pages/Vertretung.jsx';
import Datenschutz from './pages/Datenschutz.jsx';
import Wissen from './pages/Wissen.jsx';
import { istDringend } from './lib/aufgaben.js';
import Anfragen from './pages/Anfragen.jsx';
import Erfolg from './pages/Erfolg.jsx';
import { antwortUhr, neueAnfragen } from './lib/anfragen.js';
import Aufnahme from './pages/Aufnahme.jsx';
import Unterlagen from './pages/Unterlagen.jsx';
import Textbausteine from './pages/Textbausteine.jsx';
import Wiedervorlage from './pages/Wiedervorlage.jsx';
import { BesichtigungsKopf } from './BesichtigungsModus.jsx';
import { aenderungAnwenden } from './lib/kontaktAenderung.js';
import { neuFormulieren } from './lib/automationen.js';
import { navFuerAnsicht, darf, sichtFuerRolle, ansichtLabel } from './lib/rollen.js';
import { RundgangKnopf, RundgangPanel, FeedbackKnopf, AnsichtWahl, Gesperrt, SeitenSchutz } from './Rundgang.jsx';

const NAV = [
  ['Arbeit'],
  ['uebersicht', 'Übersicht', '◎', Uebersicht],
  ['aufgaben', 'Aufgaben', '✓', Aufgaben],
  ['kommunikation', 'Kommunikation', '✉', Kommunikation],
  ['kalender', 'Kalender', '▦', Kalender],
  ['freigaben', 'Freigaben', '⇄', Automationen],
  ['anfragen', 'Anfragen', '✆', Anfragen],
  ['Unterwegs'],
  ['besichtigung', 'Besichtigungen', '◉', Besichtigung],
  ['uebergabe', 'Übergaben', '⚿', Uebergabe],
  ['abschluss', 'Fristen und Notar', '§', Abschluss],
  ['unterschriften', 'Unterschriften', '✍', Signatur],
  ['aufnahme', 'Objektaufnahme', '✚', Aufnahme],
  ['unterlagen', 'Unterlagen', '⎙', Unterlagen],
  ['Bestand'],
  ['kontakte', 'Kontakte und Parteien', '☺', Kontakte],
  ['suchkunden', 'Suchkunden', '⌕', Suchkunden],
  ['objekte', 'Objekte', '⌂', Objekte],
  ['vorgaenge', 'Vorgänge', '➜', Vorgaenge],
  ['dateien', 'Dateien', '▤', Dateien],
  ['Wachstum'],
  ['radar', 'Akquise-Radar', '⌖', Radar],
  ['empfehlungen', 'Empfehlungen', '★', Empfehlungen],
  ['wiedervorlage', 'Wiedervorlage Eigentümer', '✉', Wiedervorlage],
  ['mitbewerber', 'Mitbewerber', '⇅', Mitbewerber],
  ['pipeline', 'Ziele und Pipeline', '◔', Pipeline],
  ['erfolg', 'Erfolg', '↗', Erfolg],
  ['Büro'],
  ['rechnungen', 'Rechnungen', '₠', Rechnungen],
  ['fahrtenbuch', 'Kilometerbuch', '⛟', Fahrtenbuch],
  ['datenschutz', 'Datenschutz', '⛨', Datenschutz],
  ['vertretung', 'Urlaub und Vertretung', '☂', Vertretung],
  ['Werkzeuge'],
  ['wertermittlung', 'Wertermittlung', '€', Wertermittlung],
  ['expose', 'Exposé-Studio', '✎', Expose],
  ['finanzierung', 'Finanzierung', '%', Finanzierung],
  ['wissen', 'Wissensbasis', '❏', Wissen],
  ['ki', 'KI-Lösungen', '✦', KI],
  ['einstellungen', 'Einstellungen', '⚙', Einstellungen],
  // ohne eigenen Menüpunkt, erreichbar aus dem Objekt (5. Feld: versteckt, 6.: Menüpunkt, der leuchtet)
  ['cockpit', 'Verkäufer-Cockpit', '', Cockpit, true, 'objekte'],
  ['preisgespraech', 'Preisgespräch', '', Preisgespraech, true, 'objekte'],
  ['textbausteine', 'Textbausteine Du/Sie', '', Textbausteine, true, 'kommunikation']
];
const SICHTBAR = NAV.filter((n) => !n[4]);

function Login({ onLogin }) {
  const [schritt, setSchritt] = useState(1);
  const [code, setCode] = useState('');
  return (
    <div className="login">
      <div className="box">
        <div className="row"><div className="av" style={{ width: 42, height: 42, background: '#1F6F77', color: '#fff', fontSize: 16 }}>N</div><div><b>Nordic Maklerportal</b><div className="small muted">Prototyp mit Musterdaten</div></div></div>
        {schritt === 1 ? (
          <>
            <Field label="Konto"><Input value="nele@nordic-immobilien.example" onChange={() => {}} readOnly /></Field>
            <Btn p onClick={() => setSchritt(2)}>Mit Google anmelden (Simulation)</Btn>
            <p className="tiny muted" style={{ margin: 0 }}>Im Echtbetrieb: Anmeldung über Google mit zweitem Faktor, Sitzung 12 Stunden, nur freigegebene Konten.</p>
          </>
        ) : (
          <>
            <Field label="Bestätigungscode aus der Authenticator-App" hint="Im Prototyp geht jeder sechsstellige Code."><Input value={code} onChange={setCode} placeholder="123456" maxLength={6} autoFocus onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && onLogin()} /></Field>
            <Field label="Anmelden als (Simulation der Rollen)"><AnsichtWahl /></Field>
            <Btn p disabled={code.length !== 6} onClick={onLogin}>Anmelden</Btn>
          </>
        )}
      </div>
    </div>
  );
}

function Suche() {
  const { s, go } = useStore();
  const [q, setQ] = useState('');
  const res = useMemo(() => {
    const t = q.trim().toLowerCase(); if (t.length < 2) return [];
    const r = [];
    s.contacts.forEach((c) => (c.name + ' ' + c.mails.join(' ') + ' ' + c.phones.join(' ')).toLowerCase().includes(t) && r.push(['kontakte', c.id, '☺ ' + c.name, c.typ]));
    s.objects.forEach((o) => (o.id + ' ' + o.titel + ' ' + o.ort).toLowerCase().includes(t) && r.push(['objekte', o.id, '⌂ ' + o.id + ' ' + o.titel, o.ort]));
    s.tasks.forEach((x) => x.titel.toLowerCase().includes(t) && r.push(['aufgaben', x.id, '✓ ' + x.titel, x.erledigt ? 'erledigt' : 'offen']));
    s.files.forEach((f) => !f.papierkorb && f.name.toLowerCase().includes(t) && r.push(['dateien', f.id, '▤ ' + f.name, f.typ]));
    s.threads.forEach((th) => th.nachrichten.some((n) => n.text.toLowerCase().includes(t)) && r.push(['kommunikation', th.id, '✉ Nachricht', (s.contacts.find((c) => c.id === th.contactId)?.name || th.nummer)]));
    return r.slice(0, 12);
  }, [q, s]);
  return (
    <div className="search">
      <span className="ico">⌕</span>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={window.matchMedia?.("(max-width: 760px)").matches ? "Suchen" : "Suchen: Kontakt, Objekt, Aufgabe, Datei, Nachricht"} aria-label="Suche" />
      {res.length > 0 && <div className="sres">{res.map((r, i) => <div key={i} onClick={() => { go(r[0], r[1]); setQ(''); }}><b>{r[2]}</b> <span className="small muted">{r[3]}</span></div>)}</div>}
    </div>
  );
}

function Assistentin() {
  const { s, upd, go, toast } = useStore();
  const [auf, setAuf] = useState(false);
  const [text, setText] = useState('');
  const [hoert, setHoert] = useState(false);
  const rec = useRef(null);
  const ende = useRef(null);
  useEffect(() => { ende.current?.scrollIntoView({ block: 'end' }); }, [s.chat, auf]);
  const senden = (t = text) => {
    if (!t.trim()) return;
    const r = verstehe(t, s);
    upd((n) => { n.chat.push({ from: 'me', text: t }); if (r.aendern) r.aendern(n); n.chat.push({ from: 'bot', text: r.antwort, link: r.link, ...(r.frage ? { frage: r.frage } : {}) }); if (r.aendern) n.aktivitaeten.unshift({ t: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), text: 'Assistentin: ' + r.antwort.split('\n')[0] }); });
    setText('');
  };
  // Rückfrage bei Kontaktänderungen: erst nach „Ja“ speichern
  const antworten = (i, ja) => upd((n) => {
    const m = n.chat[i]; if (!m?.frage || m.beantwortet) return;
    m.beantwortet = ja ? 'ja' : 'nein';
    if (ja && aenderungAnwenden(n, m.frage)) {
      if (m.frage.feld === 'ansprache') neuFormulieren(n, heute(), { alt: (e) => e.an === m.frage.contactId });
      const c = n.contacts.find((x) => x.id === m.frage.contactId);
      n.chat.push({ from: 'bot', text: `Erledigt, bei ${c?.name} gespeichert.`, link: ['kontakte', m.frage.contactId] });
      n.aktivitaeten.unshift({ t: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), text: `Assistentin: Kontakt ${c?.name} geändert (${m.frage.feld}) nach Rückfrage`, ref: ['kontakte', m.frage.contactId] });
    } else n.chat.push({ from: 'bot', text: 'Gut, ich lasse es, wie es ist.' });
  });
  const mikro = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('Spracheingabe kann dieser Browser nicht. In Chrome und Safari geht es.'); return; }
    if (hoert) { rec.current?.stop(); return; }
    const r = new SR(); r.lang = 'de-DE'; r.interimResults = true;
    r.onresult = (e) => { const t = [...e.results].map((x) => x[0].transcript).join(''); setText(t); if (e.results[e.results.length - 1].isFinal) { setHoert(false); senden(t); } };
    r.onend = () => setHoert(false); r.onerror = () => { setHoert(false); toast('Mikrofon nicht verfügbar'); };
    rec.current = r; r.start(); setHoert(true);
  };
  return (
    <>
      {auf && (
        <div className="assist" role="dialog" aria-label="Assistentin">
          <div className="ah"><div className="av" style={{ background: '#1F6F77', color: '#fff' }}>A</div><div className="grow"><b>Assistentin</b><div className="tiny muted">legt Aufgaben, Termine und Notizen an · Kontaktänderungen erst nach Rückfrage · Demo ohne WhatsApp-Nummer</div></div><Btn ghost sm onClick={() => setAuf(false)}>✕</Btn></div>
          <div className="ab">
            {s.chat.map((m, i) => (
              <div key={i} className={'bub ' + (m.from === 'me' ? 'me' : 'bot')}>{m.text}{m.frage && (m.beantwortet ? <div className="tiny" style={{ marginTop: 6, opacity: 0.75 }}>{m.beantwortet === 'ja' ? '✓ Ja, geändert' : '✕ Nein, nicht geändert'}</div> : <div className="row" style={{ marginTop: 6, gap: 6 }}><button className="btn sm p" onClick={() => antworten(i, true)}>Ja, ändern</button><button className="btn sm" onClick={() => antworten(i, false)}>Nein</button></div>)}{m.link && !(m.frage && !m.beantwortet) && <div><button className="btn sm" style={{ marginTop: 6 }} onClick={() => go(...m.link)}>Öffnen</button></div>}</div>
            ))}
            <div ref={ende} />
          </div>
          <div className="row wrap" style={{ padding: '0 10px', gap: 4 }}>
            {['Was steht heute an?', 'Aufgabe: Grundbuchauszug NI-1047 anfordern bis Freitag', 'Termin morgen 11 Uhr Besichtigung NI-1042 mit Brandt'].map((v) => <button key={v} className="btn sm" onClick={() => senden(v)}>{v.length > 30 ? v.slice(0, 28) + '…' : v}</button>)}
          </div>
          <div className="af">
            <button className={'btn mic' + (hoert ? ' on' : '')} onClick={mikro} aria-label="Spracheingabe">🎙</button>
            <input className="in" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && senden()} placeholder={hoert ? 'Ich höre zu …' : 'Nachricht an die Assistentin'} />
            <Btn p onClick={() => senden()}>Senden</Btn>
          </div>
        </div>
      )}
      <button className="fab" onClick={() => setAuf(!auf)} aria-label="Assistentin öffnen">{auf ? '✕' : '✦'}</button>
    </>
  );
}

export default function App() {
  const { s, route, go, reset } = useStore();
  const [drin, setDrin] = useState(() => { try { return sessionStorage.getItem('nordic-login') === '1'; } catch { return false; } });
  // Ansicht und Rollen (lib/rollen.js), Rundgang (Rundgang.jsx)
  const ansicht = s.settings.ansicht || 'nele';
  const sichtFilter = useCallback((x) => sichtFuerRolle(x, ansicht), [ansicht]);
  const [rundgang, setRundgang] = useState(false);
  const [mehrAuf, setMehrAuf] = useState(false);
  if (!drin) return <Login onLogin={() => { try { sessionStorage.setItem('nordic-login', '1'); } catch { /* ohne Speicher */ } setDrin(true); }} />;
  const eintrag = NAV.find((n) => n[0] === route.page) || NAV[1];
  const Seite = eintrag[3];
  const aktiv = eintrag[5] || eintrag[0];
  const zaehler = { freigaben: (s.entwuerfe || []).filter((e) => e.status === 'offen').length, aufgaben: s.tasks.filter((t) => !t.erledigt && (t.faellig <= heute() || istDringend(t, heute()))).length, kommunikation: s.threads.filter((t) => t.ungelesen).length, ki: s.ki.luecken.filter((l) => l.status === 'entworfen').length, anfragen: neueAnfragen(s).length };
  const warn = { aufgaben: s.tasks.filter((t) => istDringend(t, heute())).length, anfragen: neueAnfragen(s).filter((a) => antwortUhr(a).stufe === 'rot').length };
  const nav = navFuerAnsicht(NAV, ansicht);
  const labels = Object.fromEntries(NAV.filter((n) => n.length > 1).map((n) => [n[0], n[1]]));
  const mehrAktiv = nav.mehr.some((n) => n[0] === aktiv);
  const navKnopf = (n) => <button key={n[0]} className={'nav' + (aktiv === n[0] ? ' on' : '')} onClick={() => go(n[0])}><span className="ic">{n[2]}</span>{n[1]}{zaehler[n[0]] > 0 && <span className={'cnt' + (warn[n[0]] ? ' rot' : '')} title={warn[n[0]] ? `${warn[n[0]]} dringend` : undefined}>{zaehler[n[0]]}</span>}</button>;
  const abmelden = () => { try { sessionStorage.removeItem('nordic-login'); } catch { /* ohne Speicher */ } setDrin(false); };
  return (
    <div className={'shell ansicht-' + ansicht}>
      <aside className="side">
        <div className="brand"><div className="logo">N</div><div><b>NORDIC</b><span>Maklerportal</span></div></div>
        {nav.haupt.map((n) => n.length === 1 ? <div key={n[0]} className="navsec">{n[0]}</div> : navKnopf(n))}
        {nav.mehr.length > 0 && <>
          <button className="navsec rl-mehr" onClick={() => setMehrAuf(!mehrAuf)} aria-expanded={mehrAuf || mehrAktiv}>{mehrAuf || mehrAktiv ? '▾' : '▸'} Mehr ({nav.mehr.length})</button>
          {(mehrAuf || mehrAktiv) && nav.mehr.map(navKnopf)}
        </>}
        <div className="foot">
          <div>{ansicht === 'mitarbeiterin' ? 'Mitarbeiterin (Muster)' : 'Nele'} · Nordic Immobilien</div>
          <div className="rl-foot"><span className="tiny">Ansicht (Simulation)</span><AnsichtWahl kompakt dunkel /></div>
          <div className="col" style={{ marginTop: 8, gap: 6 }}>
            <button className="btn sm" style={{ background: '#2b2b29', color: '#ddd', borderColor: '#444' }} onClick={reset}>Musterdaten zurücksetzen</button>
            <button className="btn sm" style={{ background: '#2b2b29', color: '#ddd', borderColor: '#444' }} onClick={abmelden}>Abmelden</button>
            <a className="tiny" href="/entwicklung/" target="_blank" rel="noopener" style={{ color: '#8a8f8f', textAlign: 'center', marginTop: 2 }}>Entwicklerbereich ↗</a>
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="top"><div className="mlogo" aria-hidden>N</div><Suche /><BesichtigungsKopf />{s.settings.vertretung?.aktiv && <button className="demo vtr" onClick={() => go('vertretung')}>Urlaub bis {new Date(s.settings.vertretung.bis + 'T12:00').toLocaleDateString('de-DE')}</button>}<RundgangKnopf offen={rundgang} onClick={() => setRundgang(!rundgang)} />{ansicht !== 'nele' && <span className="demo rl-ansicht" title="Ansicht wechseln: Seitenmenü unten oder Einstellungen">{ansichtLabel(ansicht)}</span>}<span className="demo">Prototyp · Musterdaten · nichts geht nach außen</span></div>
        <SichtStore filter={sichtFilter}>
          <SeitenSchutz key={eintrag[0] + ansicht} ansicht={ansicht}>{darf(eintrag[0], ansicht) ? <Seite key={eintrag[0]} /> : <Gesperrt seite={eintrag[0]} label={eintrag[1]} />}</SeitenSchutz>
        </SichtStore>
        <FeedbackKnopf key={eintrag[0]} seite={eintrag[0]} label={eintrag[1]} />
        {rundgang && <SichtStore filter={sichtFilter}><RundgangPanel navIds={NAV.filter((n) => n.length > 1).map((n) => n[0])} erlaubt={nav.erlaubt} labels={labels} onClose={() => setRundgang(false)} /></SichtStore>}
      </main>
      <MobilNav aktiv={aktiv} zaehler={zaehler} warn={warn} abmelden={abmelden} liste={[...nav.haupt, ...nav.mehr]} />
      <Assistentin />
    </div>
  );
}

// Untere Leiste auf dem Handy: die vier Bereiche des Alltags und „Mehr“ für alles andere.
const TABS = [['uebersicht', 'Heute', '◎'], ['aufgaben', 'Aufgaben', '✓'], ['kommunikation', 'Nachrichten', '✉'], ['kalender', 'Kalender', '▦']];
function MobilNav({ aktiv, zaehler, warn = {}, abmelden, liste = SICHTBAR }) {
  const { go, reset } = useStore();
  const [mehr, setMehr] = useState(false);
  const inTabs = TABS.some((t) => t[0] === aktiv);
  useEffect(() => { setMehr(false); }, [aktiv]);
  return (
    <>
      <nav className="tabbar" aria-label="Hauptnavigation">
        {TABS.map(([k, l, ic]) => <button key={k} className={aktiv === k ? 'on' : ''} onClick={() => go(k)}><span className="ic">{ic}{zaehler[k] > 0 && <i className={warn[k] ? 'rot' : ''}>{zaehler[k]}</i>}</span>{l}</button>)}
        <button className={!inTabs || mehr ? 'on' : ''} onClick={() => setMehr(!mehr)} aria-expanded={mehr}><span className="ic">☰{zaehler.ki + zaehler.freigaben > 0 && <i>{zaehler.ki + zaehler.freigaben}</i>}</span>Mehr</button>
      </nav>
      {mehr && <div className="sheet-ov" onClick={(e) => e.target === e.currentTarget && setMehr(false)}>
        <div className="sheet" role="dialog" aria-label="Alle Bereiche">
          <div className="sheet-grip" />
          {liste.filter((n) => n.length > 1 && !TABS.some((t) => t[0] === n[0])).map((n) => <button key={n[0]} className={'nav' + (aktiv === n[0] ? ' on' : '')} onClick={() => go(n[0])}><span className="ic">{n[2]}</span>{n[1]}{zaehler[n[0]] > 0 && <span className="cnt">{zaehler[n[0]]}</span>}</button>)}
          <InstallHinweis kompakt />
          <div className="row wrap" style={{ padding: '12px 4px 0', borderTop: '1px solid var(--line)', marginTop: 8 }}><AnsichtWahl kompakt /><button className="btn sm" onClick={reset}>Musterdaten zurücksetzen</button><button className="btn sm" onClick={abmelden}>Abmelden</button></div>
        </div>
      </div>}
    </>
  );
}
