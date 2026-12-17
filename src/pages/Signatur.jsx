import { useState } from 'react';
import { useStore, kontakt, objekt, jetzt, uid, neuerEntwurf, personenVonObjekt } from '../store.jsx';
import { Btn, PageHead, Tag, Select, Modal, Field } from '../ui.jsx';
import { heute, addTage } from '../seed.js';
import { DOKUMENTE, dokumentText } from '../lib/runde6.js';
import { Unterschrift } from './Uebergabe.jsx';

// 9 · E-Signatur nach Vorbild FASTLINE Sign: Link per Mail, Bestätigungscode, gezeichnete Unterschrift,
// versiegeltes Dokument mit Prüfprotokoll (Prüfwerte SHA-256). Im Prototyp läuft die Kundenseite in der App.
async function sha256(text) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const STATUS = { angelegt: ['grau', 'wartet auf Freigabe'], versendet: ['gelb', 'versendet'], 'geöffnet': ['gelb', 'geöffnet'], unterschrieben: ['gruen', 'unterschrieben'], 'zurückgezogen': ['rot', 'zurückgezogen'], abgelaufen: ['rot', 'abgelaufen'] };
const status = (sg, h) => (['versendet', 'geöffnet'].includes(sg.status) && sg.gueltigBis < h ? 'abgelaufen' : sg.status);

export default function Signatur() {
  const { s, route } = useStore();
  const sg = s.signaturen.find((x) => x.id === route.id);
  if (sg && route.sub === 'kunde') return <Kundenseite sg={sg} />;
  if (sg) return <Versiegelt sg={sg} />;
  return <Liste />;
}

function Liste() {
  const { s, go, upd } = useStore();
  const h = heute();
  const [neu, setNeu] = useState(false);
  return (
    <div className="page">
      <PageHead title="Unterschriften" sub="Maklervertrag, Reservierung und Übergabe digital unterschreiben, nach dem Vorbild von FASTLINE Sign: persönlicher Link, Code per Mail, gezeichnete Unterschrift, versiegeltes PDF mit Prüfprotokoll.">
        <Btn p onClick={() => setNeu(true)}>+ Zur Unterschrift senden</Btn>
      </PageHead>
      <div className="card pad0 tscroll"><table className="t"><thead><tr><th>Dokument</th><th>Objekt</th><th>Unterzeichner</th><th>Stand</th><th className="right">gültig bis</th><th></th></tr></thead><tbody>
        {s.signaturen.map((x) => { const st = status(x, h); const [farbe, text] = STATUS[st]; const o = objekt(s, x.objektId); return (
          <tr key={x.id}><td><b>{x.dokument}</b></td><td>{o?.id}</td><td>{kontakt(s, x.an)?.name}</td><td><Tag c={farbe}>{text}</Tag></td><td className="right mono">{new Date(x.gueltigBis + 'T12:00').toLocaleDateString('de-DE')}</td>
            <td className="right"><div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              {['versendet', 'geöffnet'].includes(st) && <Btn sm onClick={() => go('unterschriften', x.id, 'kunde')}>Kundenansicht (Demo)</Btn>}
              {st === 'unterschrieben' && <Btn sm p onClick={() => go('unterschriften', x.id)}>Dokument und Protokoll</Btn>}
              {['angelegt', 'versendet', 'geöffnet'].includes(st) && <Btn sm ghost onClick={() => upd((n) => { const y = n.signaturen.find((z) => z.id === x.id); y.status = 'zurückgezogen'; y.protokoll.push({ t: jetzt(), text: 'Zurückgezogen; der Link ist gesperrt' }); })}>Zurückziehen</Btn>}
              {['abgelaufen', 'zurückgezogen'].includes(st) && <Btn sm onClick={() => upd((n) => { const y = n.signaturen.find((z) => z.id === x.id); y.status = 'versendet'; y.gueltigBis = addTage(h, 14); y.token = uid('tk'); y.protokoll.push({ t: jetzt(), text: 'Neuer Link, gültig 14 Tage' }); })}>Neuer Link</Btn>}
            </div></td></tr>); })}
        {!s.signaturen.length && <tr><td colSpan={6} className="empty">Noch nichts zur Unterschrift</td></tr>}
      </tbody></table></div>
      <div className="card small"><b>So ist es abgesichert</b> (wie FASTLINE Sign): eigener Dienst getrennt vom Portal, Link mit Zufallstoken und Ablaufdatum, Code per Mail (6 Ziffern, 10 Minuten, 5 Versuche), keine fremden Skripte. Das Prüfprotokoll hält Mailbestätigung, Zeitpunkte, Browser und die Prüfwerte des gezeigten und des versiegelten Dokuments fest. Der Kunde bekommt das versiegelte PDF sofort per Mail.</div>
      {neu && <Neu onClose={() => setNeu(false)} />}
    </div>
  );
}

function Neu({ onClose }) {
  const { s, upd, toast } = useStore();
  const [art, setArt] = useState('Maklervertrag');
  const [oid, setOid] = useState(s.objects[0].id);
  const o = objekt(s, oid);
  const personen = personenVonObjekt(s, o).map((p) => p.contactId).concat(s.contacts.filter((c) => ['Interessent', 'Suchkunde'].includes(c.typ)).map((c) => c.id));
  const moegl = [...new Set(personen)].map((id) => kontakt(s, id)).filter((c) => c && c.mails?.length);
  const [an, setAn] = useState(moegl[0]?.id || '');
  const ok = () => {
    const id = uid('sg');
    upd((n) => {
      n.signaturen.unshift({ id, dokument: art, objektId: oid, an, status: 'angelegt', erstellt: heute(), gueltigBis: addTage(heute(), 14), token: uid('tk'), protokoll: [{ t: jetzt(), text: 'Anfrage angelegt' }] });
      neuerEntwurf(n, { auto: 'dokumente', ref: `signatur:${id}`, kanal: 'Mail', an, objektId: oid, betreff: `${art} zur Unterschrift: ${o.titel}`, text: `Guten Tag ${kontakt(n, an)?.name},\n\nbitte unterschreiben Sie den ${art} für ${o.titel} digital. Über den Link sehen Sie das Dokument, bestätigen Ihre Mailadresse mit einem Code und unterschreiben auf dem Bildschirm:\n\nhttps://sign.[nordic-domain]/s/•••• (persönlich, gültig 14 Tage)\n\nIch frage Sie nie nach Passwörtern. Bei Fragen rufen Sie mich gern an.\n\nViele Grüße\nNele`, aktion: { art: 'signatur', id } });
    });
    toast('Einladung liegt als Entwurf unter „Freigaben“; nach dem Ja gilt sie als versendet');
    onClose();
  };
  return (
    <Modal title="Zur Unterschrift senden" onClose={onClose} footer={<><Btn onClick={onClose}>Abbrechen</Btn><Btn p disabled={!an} onClick={ok}>Anlegen</Btn></>}>
      <Field label="Dokument"><Select value={art} onChange={setArt} options={Object.keys(DOKUMENTE)} /></Field>
      <Field label="Objekt"><Select value={oid} onChange={(v) => { setOid(v); setAn(''); }} options={s.objects.map((x) => [x.id, `${x.id} · ${x.titel}`])} /></Field>
      <Field label="Unterzeichner"><Select value={an} onChange={setAn} options={[['', 'bitte wählen'], ...moegl.map((c) => [c.id, `${c.name} (${c.typ})`])]} /></Field>
      <div className="note small">{DOKUMENTE[art].hinweis}</div>
    </Modal>
  );
}

// Was der Kunde sieht (im Echtbetrieb auf der eigenen Unterschriftsseite)
function Kundenseite({ sg }) {
  const { s, upd, go, toast } = useStore();
  const o = objekt(s, sg.objektId), c = kontakt(s, sg.an);
  const text = dokumentText(sg.dokument, { o, c, s });
  const verbraucher = DOKUMENTE[sg.dokument].verbraucherWiderruf && !['Partner'].includes(c.typ);
  const [schritt, setSchritt] = useState(sg.codeBestaetigt ? 2 : 0);
  const [code, setCode] = useState('');
  const [versuche, setVersuche] = useState(0);
  const [haken, setHaken] = useState({});
  const [f, setF] = useState({ name: c.name, ort: c.ort || '' });
  const [sig, setSig] = useState(null);
  const proto = (t) => upd((n) => { n.signaturen.find((x) => x.id === sg.id).protokoll.push({ t: jetzt(), text: t }); });
  const codeSenden = () => {
    const neu = String(Math.floor(100000 + Math.random() * 900000));
    upd((n) => { const x = n.signaturen.find((y) => y.id === sg.id); x.code = neu; x.codeAb = Date.now(); if (x.status === 'versendet') x.status = 'geöffnet'; x.protokoll.push({ t: jetzt(), text: `Dokument geöffnet, Code an ${c.mails[0]} gesendet` }); });
    setSchritt(1); toast(`Demo: Der Code lautet ${neu}`);
  };
  const pruefen = () => {
    const x = s.signaturen.find((y) => y.id === sg.id);
    if (versuche >= 4) { proto('Zu viele Fehlversuche, Link gesperrt'); upd((n) => { n.signaturen.find((y) => y.id === sg.id).status = 'zurückgezogen'; }); go('unterschriften'); return; }
    if (code === x.code && Date.now() - x.codeAb < 10 * 60000) { upd((n) => { n.signaturen.find((y) => y.id === sg.id).codeBestaetigt = true; }); proto(`Mailadresse ${c.mails[0]} mit Code bestätigt`); setSchritt(2); }
    else { setVersuche(versuche + 1); toast(`Code falsch oder abgelaufen (${4 - versuche} Versuche übrig)`); }
  };
  const BEST = [['gelesen', `Ich habe den ${sg.dokument} vollständig gelesen.`], ['berechtigt', 'Ich bin berechtigt, dieses Dokument zu unterschreiben.'], ...(verbraucher ? [['widerruf', 'Ich habe die Widerrufsbelehrung erhalten und zur Kenntnis genommen.'], ['beginn', 'Ich wünsche, dass der Makler vor Ablauf der Widerrufsfrist tätig wird; bei vollständiger Erfüllung erlischt mein Widerrufsrecht.']] : [])];
  const fertig = BEST.every(([k]) => haken[k]) && f.name && f.ort && sig;
  const unterschreiben = async () => {
    const gezeigt = await sha256(text);
    const werte = { name: f.name, ort: f.ort, bestaetigungen: BEST.filter(([k]) => haken[k]).map(([, t]) => t) };
    const versiegelt = await sha256(text + JSON.stringify(werte) + sig);
    upd((n) => {
      const x = n.signaturen.find((y) => y.id === sg.id);
      Object.assign(x, { status: 'unterschrieben', text, werte, signatur: sig, hashGezeigt: gezeigt, hashVersiegelt: versiegelt, unterschrieben: jetzt(), browser: navigator.userAgent.replace(/\s*\(.*?\)\s*/, ' ').slice(0, 80), code: null });
      for (const b of werte.bestaetigungen) x.protokoll.push({ t: jetzt(), text: 'Bestätigt: ' + b });
      x.protokoll.push({ t: jetzt(), text: `Unterschrieben von ${f.name} in ${f.ort}; Dokument versiegelt` });
      n.aktivitaeten.unshift({ t: jetzt(), text: `${sg.dokument} unterschrieben: ${c.name}`, ref: ['unterschriften', sg.id] });
    });
    toast('Unterschrieben und versiegelt; die Kopie an den Kunden geht im Echtbetrieb sofort per Mail');
    go('unterschriften', sg.id);
  };
  return (
    <div className="page bmodus">
      <button className="mback noprint" style={{ display: 'inline-flex' }} onClick={() => go('unterschriften')}>‹ Unterschriften</button>
      <div className="signkopf"><div className="ck-logo">N</div><div><div className="small muted">Nordic Immobilien · Unterschrift · Vorschau der Kundenseite</div><h1 style={{ margin: 0 }}>{sg.dokument}</h1><div className="small">{o.titel} · für {c.name}</div></div></div>
      <div className="card"><pre className="signtext">{text}</pre>{verbraucher && <details className="small"><summary>Widerrufsbelehrung (Muster)</summary><p>Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Frist beginnt mit Vertragsschluss. Den Widerruf richten Sie an Nordic Immobilien GmbH, [Anschrift], per Mail oder Brief.</p></details>}</div>
      {schritt === 0 && <Btn p onClick={codeSenden}>Weiter: Code an {c.mails[0]} senden</Btn>}
      {schritt === 1 && <div className="card col"><h2 style={{ margin: 0 }}>Mailadresse bestätigen</h2><div className="small">Wir haben einen sechsstelligen Code an {c.mails[0]} geschickt. Er gilt 10 Minuten.</div>
        <div className="row"><input className="in" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="Code" style={{ maxWidth: 160, letterSpacing: 4 }} /><Btn p disabled={code.length !== 6} onClick={pruefen}>Bestätigen</Btn><Btn ghost onClick={codeSenden}>Neuer Code</Btn></div></div>}
      {schritt === 2 && <div className="card col"><h2 style={{ margin: 0 }}>Unterschreiben</h2>
        {BEST.map(([k, t]) => <label key={k} className="bcheck"><input type="checkbox" checked={!!haken[k]} onChange={(e) => setHaken({ ...haken, [k]: e.target.checked })} /><span>{t}</span></label>)}
        <div className="fgrid"><label className="ffeld"><span className="small muted">Vor- und Nachname</span><input className="in" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label><label className="ffeld"><span className="small muted">Ort</span><input className="in" value={f.ort} onChange={(e) => setF({ ...f, ort: e.target.value })} /></label></div>
        <Unterschrift name={f.name || 'Unterzeichner'} wert={sig} set={setSig} />
        <Btn p disabled={!fertig} onClick={unterschreiben}>Verbindlich unterschreiben</Btn></div>}
    </div>
  );
}

function Versiegelt({ sg }) {
  const { s, go } = useStore();
  const o = objekt(s, sg.objektId), c = kontakt(s, sg.an);
  return (
    <div className="page bmodus">
      <div className="row sp noprint"><button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('unterschriften')}>‹ Unterschriften</button><Btn onClick={() => window.print()}>Als PDF speichern</Btn></div>
      {sg.status !== 'unterschrieben' ? <div className="card">Noch nicht unterschrieben. Stand: {sg.status}.</div> : <>
        <div className="card"><pre className="signtext">{sg.text}</pre>
          <div className="row wrap" style={{ marginTop: 12, alignItems: 'flex-end' }}><img src={sg.signatur} alt="Unterschrift" style={{ height: 80, borderBottom: '1px solid var(--ink)' }} /><div className="small">{sg.werte.name}, {sg.werte.ort}<br />{sg.unterschrieben}</div></div></div>
        <div className="card pbreak"><h2>Prüfprotokoll</h2>
          <table className="t small doc"><tbody>
            <tr><td>Dokument</td><td>{sg.dokument} · {o.id} {o.titel}</td></tr>
            <tr><td>Unterzeichner</td><td>{sg.werte.name} · Mail bestätigt: {c.mails[0]}</td></tr>
            <tr><td>Browser</td><td>{sg.browser}</td></tr>
            <tr><td>IP-Adresse</td><td className="muted">im Echtbetrieb serverseitig erfasst</td></tr>
            <tr><td>Prüfwert gezeigtes Dokument</td><td className="mono hash">{sg.hashGezeigt}</td></tr>
            <tr><td>Prüfwert versiegeltes Dokument</td><td className="mono hash">{sg.hashVersiegelt}</td></tr>
          </tbody></table>
          <h3 style={{ marginTop: 12 }}>Verlauf</h3>
          {sg.protokoll.map((p, i) => <div key={i} className="row small" style={{ gap: 10, padding: '2px 0' }}><span className="mono muted" style={{ width: 110, flex: 'none' }}>{p.t}</span><span>{p.text}</span></div>)}
        </div>
      </>}
    </div>
  );
}
