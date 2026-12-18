import { useRef, useState } from 'react';
import { useStore, kontakt, partei, refName, uid, jetzt, neuerEntwurf, eigentuemerVon } from '../store.jsx';
import { unterlagenAmpel } from '../lib/extras.js';
import { Btn, Field, Input, Select, Area, Check, Modal, Confirm, Tabs, Tag, PageHead, eur, statusFarbe, kb } from '../ui.jsx';
import { passung } from '../lib/match.js';
import { ablegen } from '../lib/tresor.js';
import { heute, addTage } from '../seed.js';
import { unterlageText, rundgangText } from '../lib/texte.js';
import Titelbild from '../Titelbild.jsx';
import { KANAELE } from '../lib/anfragen.js';

const STATUS = ['Akquise', 'Aufbereitung', 'Vermarktung', 'Besichtigung', 'Reserviert', 'Notar', 'Verkauft'];
const ARTEN = ['Einfamilienhaus', 'Doppelhaushälfte', 'Reihenendhaus', 'Reihenmittelhaus', 'Etagenwohnung', 'Grundstück'];
const PORTALE = [['is24', 'ImmoScout24'], ['iw', 'Immowelt'], ['kleinanz', 'Kleinanzeigen'], ['web', 'Website (Webflow)'], ['social', 'Social Media']];
const ORTE = { Kiel: [54.3233, 10.1228], Eckernförde: [54.4693, 9.838], Rendsburg: [54.3044, 9.6631], Gettorf: [54.408, 9.98] };

export default function Objekte() {
  const { s, go, route } = useStore();
  const [neu, setNeu] = useState(false);
  const [status, setStatus] = useState('');
  const liste = s.objects.filter((o) => !status || o.status === status);
  const sel = s.objects.find((o) => o.id === route.id);
  return (
    <div className="page">
      <PageHead title={sel ? `${sel.id} · ${sel.titel}` : 'Objekte'} sub={sel ? `${sel.art}, ${sel.ort}` : 'Alle Objekte mit Vermarktung, Beteiligten, Abhängigkeiten und Dateien. PropStack bleibt führend; hier wird gearbeitet.'}>
        {sel ? <Btn onClick={() => go('objekte')}>‹ Alle Objekte</Btn> : <><Select value={status} onChange={setStatus} options={[['', 'Alle Status'], ...STATUS]} /><Btn p onClick={() => setNeu(true)}>+ Objekt</Btn></>}
      </PageHead>
      {sel ? <Detail key={sel.id} o={sel} tab0={route.sub} /> : (
        <div className="g3">
          {liste.map((o) => (
            <div key={o.id} className="card" style={{ cursor: 'pointer' }} onClick={() => go('objekte', o.id)}>
              <Titelbild o={o} hoehe={130} className="tb-liste" />
              <div className="row sp"><b>{o.id}</b><Tag c={statusFarbe(o.status)}>{o.status}</Tag></div>
              <div>{o.titel}</div>
              <div className="small muted">{o.ort} · {o.wf ? o.wf + ' m² · ' : ''}{o.zimmer ? o.zimmer + ' Zi. · ' : ''}{o.preis ? eur(o.preis) : o.wert ? 'Wert ' + eur(o.wert.wert) : 'Preis offen'}</div>
              <div className="row small muted" style={{ marginTop: 6 }}>{o.beteiligte.length} Beteiligte · {(o.deps || []).filter((d) => d.status !== 'erfüllt').length} offene Bedingungen</div>
            </div>
          ))}
        </div>
      )}
      {neu && <NeuesObjekt onClose={() => setNeu(false)} />}
    </div>
  );
}

function NeuesObjekt({ onClose }) {
  const { s, upd, go, toast, log } = useStore();
  const [f, setF] = useState({ titel: '', art: 'Einfamilienhaus', ort: 'Kiel', wf: 120, zimmer: 4, grund: 500, baujahr: 1990, eigentuemer: '' });
  const ok = () => {
    const nr = Math.max(...s.objects.map((o) => Number(o.id.slice(3)))) + 1; const id = 'NI-' + nr;
    const [lat, lng] = ORTE[f.ort];
    upd((n) => {
      n.objects.unshift({ id, titel: f.titel, ort: f.ort, adresse: '[Straße Hausnr.]', art: f.art, status: 'Akquise', wf: f.wf, zimmer: f.zimmer, grund: f.grund, baujahr: f.baujahr, preis: 0, provision: '3,57 % inkl. USt', energie: 'fehlt', beschreibung: '', portals: {}, views: 0, anfragen: 0, besichtigungen: 0, seit: heute(), lat: lat + 0.004, lng: lng + 0.004, beteiligte: f.eigentuemer ? [{ ref: f.eigentuemer, rolle: 'Eigentümer', rechte: '', kanal: '' }] : [], deps: [] });
      const vid = uid('v'); n.deals.unshift({ id: vid, objektId: id, titel: f.titel + ' ' + f.ort, art: 'Verkauf', phase: 0, start: heute(), ziel: addTage(heute(), 90) });
      [['Bewertungstermin vereinbaren', 'call', 0], ['Grundbuchauszug anfordern', 'mail', 2], ['Bauunterlagen beim Bauamt anfragen', 'bauamt', 3], ['Energieausweis prüfen', 'allgemein', 5]].forEach(([t, typ, d]) => n.tasks.unshift({ id: uid('t'), titel: `${t} ${id}`, typ, faellig: addTage(heute(), d), objektId: id, vorgangId: vid, contactId: f.eigentuemer && !f.eigentuemer.startsWith('p') ? f.eigentuemer : null, quelle: 'Vorgang', erledigt: false, ki: typ === 'bauamt' ? 'Bauunterlagen beim Bauamt' : '', schritte: [{ l: t, d: false }], log: [{ t: jetzt(), who: 'Automatik', text: 'Angelegt: Phase Akquise gestartet' }] }));
    });
    log(`Objekt ${id} angelegt, Vorgang und 4 Aufgaben erzeugt`, ['objekte', id]); toast('Objekt angelegt; Vorgang und 4 Aufgaben der Phase Akquise erzeugt'); onClose(); go('objekte', id);
  };
  return (
    <Modal title="Neues Objekt" onClose={onClose} footer={<><Btn onClick={onClose}>Abbrechen</Btn><Btn p disabled={!f.titel} onClick={ok}>Anlegen</Btn></>}>
      <Field label="Titel"><Input value={f.titel} onChange={(v) => setF({ ...f, titel: v })} placeholder="Einfamilienhaus am Wald" autoFocus /></Field>
      <div className="g3">
        <Field label="Art"><Select value={f.art} onChange={(v) => setF({ ...f, art: v })} options={ARTEN} /></Field>
        <Field label="Ort"><Select value={f.ort} onChange={(v) => setF({ ...f, ort: v })} options={Object.keys(ORTE)} /></Field>
        <Field label="Baujahr"><Input type="number" value={f.baujahr} onChange={(v) => setF({ ...f, baujahr: v })} /></Field>
        <Field label="Wohnfläche"><Input type="number" value={f.wf} onChange={(v) => setF({ ...f, wf: v })} /></Field>
        <Field label="Zimmer"><Input type="number" value={f.zimmer} onChange={(v) => setF({ ...f, zimmer: v })} /></Field>
        <Field label="Grundstück"><Input type="number" value={f.grund} onChange={(v) => setF({ ...f, grund: v })} /></Field>
      </div>
      <Field label="Eigentümer (Kontakt oder Partei)"><Select value={f.eigentuemer} onChange={(v) => setF({ ...f, eigentuemer: v })} options={[['', 'später'], ...s.parties.map((p) => [p.id, p.name + ' (Partei)']), ...s.contacts.map((c) => [c.id, c.name])]} /></Field>
    </Modal>
  );
}

function TitelbildKopf({ o, u }) {
  const { upd, toast, log } = useStore();
  const ref = useRef();
  const hochladen = async (f) => {
    if (!f) return;
    const id = uid('f');
    const info = await ablegen(id, f);
    u((x) => { x.titelbild = id; });
    upd((n) => { n.files.unshift({ id, name: f.name, typ: 'Foto', groesse: info.groesse, hash: info.hash, echt: true, sensibel: false, links: [['objekt', o.id]], quelle: 'Titelbild', freigabe: 'öffentlich im Exposé', frist: 'mit dem Objekt', ki: false, erstellt: heute(), protokoll: [jetzt() + ' als Titelbild abgelegt'] }); });
    log(`${o.id}: Titelbild gesetzt`, ['objekte', o.id]);
    toast('Titelbild verschlüsselt abgelegt');
  };
  return (
    <div className="okopf-bild">
      <Titelbild o={o} hoehe={120} />
      <button className="tb-aendern" onClick={() => ref.current.click()}>{o.titelbild ? 'Titelbild ändern' : 'Titelbild hochladen'}</button>
      <input ref={ref} type="file" accept="image/*" hidden onChange={(ev) => { hochladen(ev.target.files[0]); ev.target.value = ''; }} />
    </div>
  );
}

function Detail({ o, tab0 }) {
  const { s, upd, go, toast, log } = useStore();
  const [tab, setTab] = useState(tab0 || 'daten');
  const [del, setDel] = useState(false);
  const u = (fn) => upd((n) => fn(n.objects.find((x) => x.id === o.id)));
  const set = (k) => (v) => u((x) => { x[k] = v; });
  const statusWechsel = (v) => {
    u((x) => { x.status = v; });
    log(`${o.id}: Status ${o.status} → ${v}`, ['objekte', o.id]);
    if (v === 'Vermarktung' && o.preis) { const n0 = s.suchprofile.filter((p) => p.aktiv && passung(p, o)?.punkte >= 60).length; toast(`Suchkunden-Abgleich: ${n0} passende Suchkunden`, { label: 'Ansehen', fn: () => go('suchkunden', o.id) }); }
    else if (v === 'Notar' && /fehlt/.test(o.energie)) { upd((n) => { n.tasks.unshift({ id: uid('t'), titel: `Energieausweis ${o.id} vor Notartermin`, typ: 'mail', faellig: heute(), objektId: o.id, quelle: 'Automatik', erledigt: false, ki: 'Energieausweis bei Zabel', schritte: [{ l: 'Anfrage an Zabel senden', d: false }], mail: { an: 'info@zabel-energie.example', betreff: `Energieausweis ${o.titel} (${o.id})`, text: 'Hallo Herr Zabel,\n\nfür dieses Objekt brauche ich kurzfristig einen Energieausweis.\n\nViele Grüße\nNele', gesendet: false }, log: [{ t: jetzt(), who: 'Automatik', text: 'Energieausweis fehlt beim Wechsel zu Notar' }] }); }); toast('Energieausweis fehlt: Aufgabe für Zabel angelegt'); }
    else if (v === 'Verkauft') { u((x) => { Object.keys(x.portals).forEach((k) => { x.portals[k] = false; }); }); toast('Verkauft: Anzeigen deaktiviert (simuliert), Nachbetreuung geplant'); }
    else toast('Status geändert');
  };
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="card row wrap sp okopf">
        <TitelbildKopf o={o} u={u} />
        <div className="row wrap grow"><Field label="Status"><Select value={o.status} onChange={statusWechsel} options={STATUS} /></Field>
          <div className="kpi"><span>Preis</span><b>{o.preis ? eur(o.preis) : '–'}</b></div>
          {o.wert && <div className="kpi"><span>Marktwert (Bewertung)</span><b style={{ fontSize: 18 }}>{eur(o.wert.wert)}</b><span>{eur(o.wert.von)}–{eur(o.wert.bis)}</span></div>}
        </div>
        <div className="row wrap"><Btn onClick={() => go('wertermittlung', s.bewertungen[o.id] ? o.id : undefined)}>€ Wertermittlung</Btn><Btn onClick={() => go('expose', o.id)}>✎ Exposé</Btn><Btn onClick={() => go('suchkunden', o.id)}>⌕ Suchkunden</Btn><Btn onClick={() => go('preisgespraech', o.id)}>Preisgespräch</Btn><Btn onClick={() => go('mitbewerber', o.id)}>Mitbewerber</Btn><Btn onClick={() => go('finanzierung', o.id)}>Finanzierung und Nebenkosten</Btn><Btn onClick={() => go('cockpit', o.id)}>Verkäufer-Cockpit</Btn><Btn onClick={() => go('aufnahme', 'neu', o.id)}>✚ Objektaufnahme</Btn><Btn onClick={() => go('unterlagen', o.id)}>⎙ Maklerauftrag und Vollmacht</Btn>{['Reserviert', 'Notar', 'Verkauft'].includes(o.status) && <><Btn onClick={() => go('abschluss', o.id)}>Notar und Fristen</Btn><Btn onClick={() => go('uebergabe', o.id)}>Übergabe</Btn></>}<Btn ghost danger onClick={() => setDel(true)}>Löschen</Btn></div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[['daten', 'Daten'], ['vermarktung', 'Vermarktung'], ['beteiligte', `Beteiligte und Bedingungen (${o.beteiligte.length})`], ['unterlagen', `Unterlagen (${unterlagenAmpel(o, heute()).vor}/${unterlagenAmpel(o, heute()).gesamt})`], ['dateien', 'Dateien'], ['aufgaben', 'Aufgaben']]} />
      {tab === 'daten' && (
        <div className="card col">
          <div className="g3">
            <Field label="Titel"><Input value={o.titel} onChange={set('titel')} /></Field>
            <Field label="Art"><Select value={o.art} onChange={set('art')} options={ARTEN} /></Field>
            <Field label="Adresse (intern)"><Input value={o.adresse} onChange={set('adresse')} /></Field>
            <Field label="Wohnfläche m²"><Input type="number" value={o.wf} onChange={set('wf')} /></Field>
            <Field label="Zimmer"><Input type="number" value={o.zimmer} onChange={set('zimmer')} /></Field>
            <Field label="Grundstück m²"><Input type="number" value={o.grund} onChange={set('grund')} /></Field>
            <Field label="Baujahr"><Input type="number" value={o.baujahr} onChange={set('baujahr')} /></Field>
            <Field label="Kaufpreis €" hint={o.preisVorschlag && !o.preis ? `Vorschlag aus Bewertung: ${eur(o.preisVorschlag)}` : null}><Input type="number" value={o.preis} onChange={set('preis')} /></Field>
            <Field label="Provision Käufer"><Input value={o.provision} onChange={set('provision')} /></Field>
            <Field label="Energieausweis"><Input value={o.energie} onChange={set('energie')} /></Field>
            <Field label="Herkunft des Auftrags (Kanal)" hint="Für das Erfolgs-Cockpit"><Select value={o.quelle || ''} onChange={(v) => upd((n) => { const x = n.objects.find((y) => y.id === o.id); x.quelle = v || undefined; if (v && !x.auftragAm) x.auftragAm = heute(); n.deals.filter((d) => d.objektId === o.id).forEach((d) => { d.quelle = v || undefined; }); })} options={[['', 'unbekannt'], ...KANAELE]} /></Field>
          </div>
          {o.preisVorschlag && !o.preis && <div className="row"><Btn sm onClick={() => { u((x) => { x.preis = x.preisVorschlag; }); toast('Angebotspreis übernommen'); }}>Vorschlag {eur(o.preisVorschlag)} übernehmen</Btn></div>}
          <Field label="Beschreibung"><Area rows={4} value={o.beschreibung} onChange={set('beschreibung')} /></Field>
          <Field label="Interne Notizen"><Area rows={3} value={o.notizen} onChange={set('notizen')} /></Field>
        </div>
      )}
      {tab === 'vermarktung' && (
        <div className="g2">
          <div className="card col"><h2>Portale</h2>
            {PORTALE.map(([k, l]) => <div key={k} className="row sp"><Check checked={o.portals[k]} onChange={(v) => { if (v && !o.preis) { toast('Erst einen Kaufpreis eintragen'); return; } if (v && /fehlt|unbekannt/.test(o.energie) && o.art !== 'Grundstück') { toast('Ohne Energiekennwerte ist eine Anzeige ein Bußgeldrisiko (GEG § 87). Bitte erst Ausweis klären.'); return; } u((x) => { x.portals[k] = v; }); log(`${o.id} ${v ? 'veröffentlicht auf' : 'entfernt von'} ${l}`, ['objekte', o.id]); toast(`${v ? 'Veröffentlicht' : 'Deaktiviert'}: ${l} (simuliert über PropStack)`); }}>{l}</Check>{o.portals[k] && <Tag c="gruen">online</Tag>}</div>)}
            <p className="tiny muted" style={{ margin: 0 }}>Veröffentlichung läuft im Echtbetrieb über PropStack; die Website zieht weiter über den bestehenden Make-Abgleich.</p>
          </div>
          <div className="card col"><h2>Zahlen</h2>
            <div className="g3"><div className="kpi"><span>Aufrufe</span><b>{o.views}</b></div><div className="kpi"><span>Anfragen</span><b>{o.anfragen}</b></div><div className="kpi"><span>Besichtigungen</span><b>{o.besichtigungen}</b></div></div>
            <div className="small">Anfragequote {o.views ? ((o.anfragen / o.views) * 100).toFixed(1) : 0} % · {Math.round((Date.now() - new Date(o.seit)) / 864e5)} Tage am Markt</div>
            <Btn onClick={() => { u((x) => { x.views += Math.round(40 + Math.random() * 80); x.anfragen += Math.round(Math.random() * 2); }); toast('Portalzahlen aktualisiert (Muster)'); }}>Zahlen abrufen</Btn>
            <Btn onClick={() => { upd((n) => { n.events.push({ id: uid('e'), tag: addTage(heute(), 4), start: '15:00', dauer: 15, typ: 'Intern', titel: 'Eigentümerbericht ' + o.id, objektId: o.id, mit: o.beteiligte.filter((b) => b.rolle === 'Eigentümer').map((b) => refName(s, b.ref)).join(', '), ort: 'Büro', vorbereitung: `Aufrufe ${o.views}, Anfragen ${o.anfragen}, Besichtigungen ${o.besichtigungen}.`, status: 'bestätigt', erinnert: false }); }); toast('Eigentümerbericht als Entwurf geplant (an alle Eigentümer der Partei)'); }}>Eigentümerbericht planen</Btn>
          </div>
        </div>
      )}
      {tab === 'vermarktung' && <Rundgang o={o} />}
      {tab === 'beteiligte' && <Beteiligte o={o} u={u} />}
      {tab === 'unterlagen' && <Unterlagen o={o} />}
      {tab === 'dateien' && <ObjDateien o={o} />}
      {tab === 'aufgaben' && <div className="card col">{s.tasks.filter((t) => t.objektId === o.id).map((t) => <div key={t.id} className="row" style={{ cursor: 'pointer' }} onClick={() => go('aufgaben', t.id)}>{t.erledigt ? '✓' : '○'} {t.titel} <span className="small muted">{t.faellig}</span></div>)}</div>}
      {del && <Confirm text={`${o.id} löschen? Aufgaben, Termine und Dateien bleiben erhalten, verlieren aber die Verknüpfung.`} onClose={() => setDel(false)} onYes={() => { upd((n) => { n.objects = n.objects.filter((x) => x.id !== o.id); }); go('objekte'); toast('Objekt gelöscht'); }} />}
    </div>
  );
}

function Beteiligte({ o, u }) {
  const { s, go, toast } = useStore();
  const [neu, setNeu] = useState(null);
  const [dep, setDep] = useState(null);
  return (
    <div className="g2">
      <div className="card col"><div className="row sp"><h2 style={{ margin: 0 }}>Beteiligte</h2><Btn sm onClick={() => setNeu({ ref: s.contacts[0].id, rolle: 'Kaufinteressent', rechte: '', kanal: '' })}>+ Beteiligte</Btn></div>
        {o.beteiligte.map((b, i) => { const p = b.ref.startsWith('p') ? partei(s, b.ref) : null; return (
          <div key={i} style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>
            <div className="row sp"><div><b style={{ cursor: 'pointer' }} onClick={() => go('kontakte', b.ref)}>{refName(s, b.ref)}</b> <Tag>{b.rolle}</Tag>{p && <Tag c="grau">{p.typ}</Tag>}</div><Btn sm ghost onClick={() => { u((x) => { x.beteiligte.splice(i, 1); }); toast('Entfernt'); }}>✕</Btn></div>
            <div className="small muted">{b.rechte}{b.kanal ? ' · ' + b.kanal : ''}</div>
            {p && <div className="small" style={{ marginLeft: 12 }}>{p.members.map((m) => <div key={m.contactId}>· {kontakt(s, m.contactId)?.name} {m.anteil}{m.sprecher ? ' (Sprecher/in)' : ''}{m.unterschrift ? ', unterschreibt' : ''}</div>)}</div>}
          </div>); })}
      </div>
      <div className="card col"><div className="row sp"><h2 style={{ margin: 0 }}>Bedingungen und Abhängigkeiten</h2><Btn sm onClick={() => setDep({ art: 'Bedingung', text: '', status: 'offen' })}>+ Bedingung</Btn></div>
        {(o.deps || []).map((d, i) => (
          <div key={d.id} className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>
            <Tag c={d.art === 'Kette' ? 'gelb' : d.art === 'Querverbindung' ? '' : 'grau'}>{d.art}</Tag><div className="grow small">{d.text}</div>
            <Select value={d.status} onChange={(v) => { u((x) => { x.deps[i].status = v; }); if (v === 'erfüllt') toast('Bedingung erfüllt; abhängige Schritte sind frei'); }} options={['offen', '2 von 3', 'aktiv', 'erfüllt']} style={{ width: 110 }} />
          </div>
        ))}
        <p className="tiny muted" style={{ margin: 0 }}>Beispiele: Kaufkette (Käufer muss erst verkaufen), Zustimmung aller Erben, Löschungsbewilligung, Querverbindung zu anderen Objekten desselben Eigentümers.</p>
      </div>
      {neu && (
        <Modal title="Beteiligte hinzufügen" onClose={() => setNeu(null)} footer={<><Btn onClick={() => setNeu(null)}>Abbrechen</Btn><Btn p onClick={() => { u((x) => { x.beteiligte.push(neu); }); setNeu(null); toast('Hinzugefügt'); }}>Hinzufügen</Btn></>}>
          <Field label="Person oder Partei"><Select value={neu.ref} onChange={(v) => setNeu({ ...neu, ref: v })} options={[...s.parties.map((p) => [p.id, p.name + ' (Partei)']), ...s.contacts.map((c) => [c.id, c.name])]} /></Field>
          <div className="g2"><Field label="Rolle"><Select value={neu.rolle} onChange={(v) => setNeu({ ...neu, rolle: v })} options={['Eigentümer', 'Miteigentümer', 'Erbe', 'Bevollmächtigte', 'Betreuer', 'Kaufinteressent', 'Käufer', 'Mieter', 'Notar', 'Hausverwaltung', 'Partner Finanzierung', 'Partner Foto', 'Gutachter']} /></Field>
            <Field label="Kanal"><Input value={neu.kanal} onChange={(v) => setNeu({ ...neu, kanal: v })} placeholder="WhatsApp, Mail …" /></Field></div>
          <Field label="Rechte / Anteil / Hinweis"><Input value={neu.rechte} onChange={(v) => setNeu({ ...neu, rechte: v })} /></Field>
        </Modal>
      )}
      {dep && (
        <Modal title="Bedingung" onClose={() => setDep(null)} footer={<><Btn onClick={() => setDep(null)}>Abbrechen</Btn><Btn p disabled={!dep.text} onClick={() => { u((x) => { (x.deps ||= []).push({ ...dep, id: uid('d') }); }); setDep(null); }}>Speichern</Btn></>}>
          <Field label="Art"><Select value={dep.art} onChange={(v) => setDep({ ...dep, art: v })} options={['Bedingung', 'Kette', 'Querverbindung', 'Frist']} /></Field>
          <Field label="Beschreibung"><Area value={dep.text} onChange={(v) => setDep({ ...dep, text: v })} /></Field>
        </Modal>
      )}
    </div>
  );
}

function ObjDateien({ o }) {
  const { s, upd, go, toast } = useStore();
  const ref = useRef();
  const files = s.files.filter((f) => !f.papierkorb && f.links.some(([a, b]) => a === 'objekt' && b === o.id));
  const hoch = async (fl) => { for (const f of fl) { const id = uid('f'); const info = await ablegen(id, f); upd((n) => { n.files.unshift({ id, name: f.name, typ: 'Objektunterlage', groesse: info.groesse, hash: info.hash, echt: true, sensibel: false, links: [['objekt', o.id]], quelle: 'Upload', freigabe: 'intern', frist: 'mit dem Objekt', ki: true, erstellt: heute(), protokoll: [jetzt() + ' verschlüsselt abgelegt'] }); }); } toast(`${fl.length} Datei(en) verschlüsselt abgelegt`); };
  return (
    <div className="card col">
      <div className="drop" onClick={() => ref.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); hoch([...e.dataTransfer.files]); }}>Dateien hierher ziehen oder klicken · werden verschlüsselt und an {o.id} gehängt</div>
      <input ref={ref} type="file" multiple hidden onChange={(e) => { hoch([...e.target.files]); e.target.value = ''; }} />
      {files.map((f) => <div key={f.id} className="row" style={{ cursor: 'pointer' }} onClick={() => go('dateien', f.id)}>▤ <b>{f.name}</b><Tag c="grau">{f.typ}</Tag>{f.sensibel && <Tag c="rot">sensibel</Tag>}<span className="small muted">{kb(f.groesse)}</span></div>)}
    </div>
  );
}

// 3 · Unterlagen-Ampel: was je Objektart gebraucht wird, was angefordert ist und seit wann
function Unterlagen({ o }) {
  const { s, upd, toast } = useStore();
  const h = heute();
  const a = unterlagenAmpel(o, h);
  const setU = (name, wert) => upd((n) => { const ob = n.objects.find((x) => x.id === o.id); (ob.unterlagen ||= {})[name] = { ...(ob.unterlagen[name] || {}), ...wert }; });
  const anfordern = (z) => {
    const an = z.quelle === 'Eigentümer' ? eigentuemerVon(s, o)[0] : z.quelle === 'Hausverwaltung' ? o.beteiligte.find((b) => b.rolle === 'Hausverwaltung')?.ref : null;
    setU(z.name, { status: 'angefordert', angefordert: h });
    if (an) {
      upd((n) => neuerEntwurf(n, { auto: 'dokumente', ref: `unterlage:${o.id}:${z.name}:${h}`, kanal: 'Mail', an, objektId: o.id, betreff: `Unterlage für ${o.titel}: ${z.name}`, text: unterlageText({ c: kontakt(n, an), o, was: z.name }) }));
      toast('Anforderung liegt als Entwurf unter „Freigaben“');
    } else toast(`${z.name}: beim ${z.quelle} beantragen; als angefordert vermerkt`);
  };
  return (
    <div className="card">
      <div className="row sp wrap"><h2 style={{ margin: 0 }}>Unterlagen <Tag c={a.farbe}>{a.vor} von {a.gesamt} liegen vor</Tag></h2><span className="small muted">Angefordertes, das nach 14 Tagen fehlt, wird rot und erinnert.</span></div>
      <div className="list" style={{ marginTop: 8 }}>{a.zeilen.map((z) => (
        <div key={z.name} className="li" style={{ cursor: 'default' }}>
          <span className={'hdot ' + z.farbe} />
          <div className="grow"><div className="t">{z.name}</div><div className="tiny muted">{z.quelle} · {z.status === 'liegt vor' ? 'liegt vor' : z.status === 'angefordert' ? `angefordert vor ${z.tage} Tagen${z.ueberfaellig ? ', überfällig' : ''}` : 'fehlt'}</div></div>
          {z.status !== 'liegt vor' && <Btn sm onClick={() => anfordern(z)}>{z.status === 'angefordert' ? 'Erinnern' : 'Anfordern'}</Btn>}
          {z.status !== 'liegt vor' ? <Btn sm p onClick={() => setU(z.name, { status: 'liegt vor', datum: h })}>Liegt vor</Btn> : <Btn sm ghost onClick={() => setU(z.name, { status: 'fehlt' })}>zurück</Btn>}
        </div>))}</div>
    </div>
  );
}

// 360°-Rundgang: Einbindung und wer wie lange geschaut hat (über persönliche Links)
const ANBIETER = ['Ogulo', 'Matterport', 'Giraffe360', 'anderer'];
function Rundgang({ o }) {
  const { s, upd, toast } = useStore();
  const r = o.rundgang || { anbieter: 'Ogulo', url: '', aufrufe: [] };
  const setR = (fn) => upd((n) => { const ob = n.objects.find((x) => x.id === o.id); ob.rundgang ||= { anbieter: 'Ogulo', url: '', aufrufe: [] }; fn(ob.rundgang); });
  const gueltig = /^https:\/\/[^\s]+$/.test(r.url || '');
  const jePerson = {};
  for (const a of r.aufrufe) { const k = a.contactId || 'anonym'; const x = (jePerson[k] ||= { besuche: 0, minuten: 0, raeume: 0, zuletzt: '' }); x.besuche++; x.minuten += a.minuten; x.raeume = Math.max(x.raeume, a.raeume); if (a.datum > x.zuletzt) x.zuletzt = a.datum; }
  const interessenten = [...new Set([...s.threads.filter((t) => t.objektId === o.id).map((t) => t.contactId), ...s.events.filter((e) => e.objektId === o.id).flatMap((e) => e.teilnehmer || [])])].filter(Boolean).map((id) => kontakt(s, id)).filter((c) => c && ['Interessent', 'Suchkunde'].includes(c.typ));
  const senden = (c) => {
    upd((n) => neuerEntwurf(n, { auto: 'anfrage', ref: `rundgang:${o.id}:${c.id}`, kanal: 'WhatsApp', an: c.id, objektId: o.id, betreff: `360°-Rundgang ${o.titel}`, text: rundgangText({ c, o, link: `${r.url || 'https://[rundgang-link]'}?v=${o.id.toLowerCase()}-${c.id}` }) }));
    toast('Persönlicher Link liegt als Entwurf unter „Freigaben“');
  };
  return (
    <div className="g2">
      <div className="card col"><h2 style={{ margin: 0 }}>360°-Rundgang</h2>
        <div className="row wrap"><Select value={r.anbieter} onChange={(v) => setR((x) => { x.anbieter = v; })} options={ANBIETER} /><input className="in" style={{ flex: 1, minWidth: 180 }} value={r.url} onChange={(e) => setR((x) => { x.url = e.target.value.trim(); })} placeholder="https://… Link zum Rundgang" /></div>
        {gueltig ? <iframe title="360°-Rundgang" src={r.url} className="rundgang" sandbox="allow-scripts allow-same-origin allow-popups" referrerPolicy="no-referrer" allow="fullscreen; xr-spatial-tracking" />
          : <div className="rundgang leer"><span>360°</span><div className="small">Link des Anbieters eintragen, dann erscheint der Rundgang hier eingebettet.</div></div>}
        <div className="tiny muted">Jeder Interessent bekommt einen persönlichen Link; so sieht der Anbieter, wer wie lange geschaut hat. Im Prototyp sind die Zahlen Muster.</div>
      </div>
      <div className="card col"><h2 style={{ margin: 0 }}>Wer hat geschaut</h2>
        {Object.keys(jePerson).length ? <table className="t"><thead><tr><th>Person</th><th className="right">Besuche</th><th className="right">Minuten</th><th className="right">Räume</th><th className="right">zuletzt</th></tr></thead><tbody>
          {Object.entries(jePerson).sort((a, b) => b[1].minuten - a[1].minuten).map(([k, x]) => <tr key={k}><td>{k === 'anonym' ? <span className="muted">ohne persönlichen Link</span> : kontakt(s, k)?.name}</td><td className="right mono">{x.besuche}</td><td className="right mono">{x.minuten}</td><td className="right mono">{x.raeume}</td><td className="right mono">{new Date(x.zuletzt + 'T12:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</td></tr>)}
        </tbody></table> : <div className="small muted">Noch keine Aufrufe.</div>}
        {interessenten.length > 0 && <div><div className="small muted" style={{ marginBottom: 4 }}>Link schicken</div><div className="row wrap">{interessenten.map((c) => <Btn sm key={c.id} onClick={() => senden(c)}>{c.name}</Btn>)}</div></div>}
      </div>
    </div>
  );
}
