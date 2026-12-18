import { useState } from 'react';
import { useStore, uid } from '../store.jsx';
import { Btn, Field, Input, Select, Area, Check, Tabs, Tag, PageHead, Modal } from '../ui.jsx';
import { allesLoeschen } from '../lib/tresor.js';
import { InstallHinweis } from '../pwa.jsx';
import { AnsichtWahl } from '../Rundgang.jsx';
import { zugewieseneObjekte } from '../lib/rollen.js';
import { KONTEN_SKR03, DATEV_HINWEIS } from '../lib/datev.js';

export default function Einstellungen() {
  const { s, upd, toast, reset } = useStore();
  const [tab, setTab] = useState('ansicht');
  const [tp, setTp] = useState(null);
  return (
    <div className="page">
      <PageHead title="Einstellungen" sub="Ansicht und Rollen, Automationen, Textbausteine, Abwesenheit, Verbindungen und Konten für den Steuerberater." />
      <Tabs value={tab} onChange={setTab} tabs={[['ansicht', 'Ansicht und Rollen'], ['auto', 'Automationen'], ['text', 'Textbausteine'], ['abw', 'Abwesenheit'], ['verb', 'Verbindungen'], ['app', 'App'], ['steuer', 'Steuerberater'], ['daten', 'Daten']]} />
      {tab === 'ansicht' && <AnsichtTab />}
      {tab === 'steuer' && <KontenTab />}
      {tab === 'app' && (
        <div className="card col" style={{ maxWidth: 640 }}>
          <h2 style={{ margin: 0 }}>Auf dem Handy als App</h2>
          <p className="small muted" style={{ margin: 0 }}>Das Portal lässt sich wie eine App auf den Home-Bildschirm legen: eigenes Symbol, Vollbild ohne Browserleiste, startet auch ohne Netz. Die Daten bleiben verschlüsselt im Gerät; Wetter, Karten und Infrastruktur brauchen Netz.</p>
          <InstallHinweis />
        </div>
      )}
      {tab === 'auto' && <div className="card col">{s.autos.map((a) => <div key={a.id} className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}><div className="grow"><b>{a.name}</b><div className="small muted">{a.text}</div></div><Check checked={a.an} onChange={(v) => { upd((n) => { n.autos.find((x) => x.id === a.id).an = v; }); toast(`${a.name} ${v ? 'eingeschaltet' : 'ausgeschaltet'}`); }}>{a.an ? 'an' : 'aus'}</Check></div>)}<p className="tiny muted technik" style={{ margin: 0 }}>Laufen im Echtbetrieb als Code in Vercel (Cron und Webhooks), nicht in Make.</p></div>}
      {tab === 'text' && (
        <div className="card col">
          {s.templates.map((t) => <div key={t.id} className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}><div className="grow"><b>{t.name}</b><div className="small muted" style={{ whiteSpace: 'pre-wrap' }}>{t.text.slice(0, 120)}{t.text.length > 120 ? '…' : ''}</div></div><Btn sm onClick={() => setTp(t)}>Bearbeiten</Btn></div>)}
          <Btn onClick={() => setTp({ id: '', name: '', text: '' })}>+ Textbaustein</Btn>
        </div>
      )}
      {tab === 'abw' && (
        <div className="card col">
          <Check checked={s.settings.abwesend} onChange={(v) => { upd((n) => { n.settings.abwesend = v; }); toast(v ? 'Abwesenheit aktiv: Antworten gehen als Entwurf an die Assistentin' : 'Abwesenheit beendet'); }}>Abwesend</Check>
          <div className="g2"><Field label="Bis"><Input type="date" value={s.settings.bis} onChange={(v) => upd((n) => { n.settings.bis = v; })} /></Field><Field label="Weiterleitung dringender Fälle"><Select value={s.settings.weiterleitung} onChange={(v) => upd((n) => { n.settings.weiterleitung = v; })} options={['nur Eigentümer', 'Eigentümer und Notar', 'niemand']} /></Field></div>
          <Field label="Antworttext ({bis} wird ersetzt)"><Area rows={4} value={s.settings.text} onChange={(v) => upd((n) => { n.settings.text = v; })} /></Field>
          <div className="note small">Vorschau: {s.settings.text.replace('{bis}', new Date(s.settings.bis + 'T12:00').toLocaleDateString('de-DE'))}</div>
        </div>
      )}
      {tab === 'verb' && (
        <div className="card">
          <table className="t"><thead><tr><th>Dienst</th><th>Zweck</th><th>Status</th></tr></thead><tbody>
            {[['PropStack', 'Objekte, Kontakte, Portale (zweiter API-Schlüssel)', 'nicht verbunden (Prototyp)'], ['Google Kalender', 'Termine, buchbare Besichtigungen', 'nicht verbunden'], ['IONOS Postfach', 'Mail lesen und senden (IMAP/SMTP)', 'nicht verbunden'], ['WhatsApp Business', 'Assistentin und Kundennachrichten', 'Nummer folgt'], ['Cloud-Telefon', 'Anrufe und Transkripte', 'offen'], ['Sprengnetter', 'Vergleichspreise, Marktdaten', 'Zugang offen'], ['BORIS-SH', 'Bodenrichtwerte (öffentlich)', 'Link aktiv']].map(([a, b, c]) => <tr key={a}><td><b>{a}</b></td><td className="small">{b}</td><td><Tag c={c.includes('aktiv') ? 'gruen' : 'grau'}>{c}</Tag></td></tr>)}
          </tbody></table>
          <p className="tiny muted technik">Zugangsdaten liegen im Echtbetrieb nur in Vercel; das Portal zeigt nie Schlüssel an.</p>
        </div>
      )}
      {tab === 'daten' && (
        <div className="card col">
          <div className="small">Dieser Prototyp speichert alles nur in diesem Browser (localStorage, Dateien verschlüsselt in IndexedDB). Es gibt keinen Server und keine echten Kundendaten.</div>
          <div className="row"><Btn onClick={reset}>Musterdaten zurücksetzen</Btn><Btn danger onClick={async () => { await allesLoeschen(); upd((n) => { n.files = n.files.filter((f) => !f.echt); }); toast('Hochgeladene Dateien gelöscht'); }}>Hochgeladene Dateien löschen</Btn></div>
          <div className="row"><Btn onClick={() => { const b = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = 'nordic-prototyp-export.json'; a.click(); URL.revokeObjectURL(u); }}>Daten exportieren (JSON)</Btn></div>
        </div>
      )}
      {tp && <Modal title="Textbaustein" onClose={() => setTp(null)} footer={<>{tp.id && <Btn danger ghost onClick={() => { upd((n) => { n.templates = n.templates.filter((x) => x.id !== tp.id); }); setTp(null); }}>Löschen</Btn>}<span className="grow" /><Btn onClick={() => setTp(null)}>Abbrechen</Btn><Btn p disabled={!tp.name} onClick={() => { upd((n) => { if (tp.id) Object.assign(n.templates.find((x) => x.id === tp.id), tp); else n.templates.push({ ...tp, id: uid('tp') }); }); setTp(null); toast('Gespeichert'); }}>Speichern</Btn></>}>
        <Field label="Name"><Input value={tp.name} onChange={(v) => setTp({ ...tp, name: v })} /></Field>
        <Field label="Text ({name} wird ersetzt)"><Area rows={8} value={tp.text} onChange={(v) => setTp({ ...tp, text: v })} /></Field>
      </Modal>}
    </div>
  );
}

// P3 · Ansicht wählen; für die Muster-Rolle Mitarbeiterin die zugewiesenen Objekte
function AnsichtTab() {
  const { s, upd } = useStore();
  const zu = zugewieseneObjekte(s);
  const umschalten = (id, an) => upd((n) => { const alt = zugewieseneObjekte(n); n.settings.mitarbeiterin = { ...(n.settings.mitarbeiterin || {}), objekte: an ? [...new Set([...alt, id])] : alt.filter((x) => x !== id) }; });
  return (
    <div className="g2">
      <div className="card col"><h2 style={{ margin: 0 }}>Ansicht</h2><AnsichtWahl /><p className="tiny muted" style={{ margin: 0 }}>Im Prototyp eine Simulation: Die Ansicht lässt sich jederzeit unten im Seitenmenü zurückstellen. Im Echtbetrieb hängt sie am Konto, die Mitarbeiterin kann sie nicht selbst ändern.</p></div>
      <div className="card col"><h2 style={{ margin: 0 }}>Zugewiesene Objekte (Mitarbeiterin)</h2>
        <div className="small muted">Nur diese Objekte und was daran hängt (Aufgaben, Termine, Vorgänge) sieht die Mitarbeiterin.</div>
        {s.objects.map((o) => <Check key={o.id} checked={zu.includes(o.id)} onChange={(v) => umschalten(o.id, v)}>{o.id} {o.titel} <span className="muted small">· {o.ort}</span></Check>)}
      </div>
    </div>
  );
}

// P21 · Platzhalter-Konten für den DATEV-nahen Export
function KontenTab() {
  const { s, upd } = useStore();
  const k = { ...KONTEN_SKR03, ...(s.settings.datevKonten || {}) };
  const setze = (feld) => (v) => upd((n) => { n.settings.datevKonten = { ...KONTEN_SKR03, ...(n.settings.datevKonten || {}), [feld]: v }; });
  return (
    <div className="card col" style={{ maxWidth: 640 }}>
      <h2 style={{ margin: 0 }}>Konten für den Steuerberater-Export</h2>
      <div className="bu-hinweis">{DATEV_HINWEIS}</div>
      <div className="g2">
        <Field label="Kontenrahmen"><Select value={k.kontenrahmen} onChange={setze('kontenrahmen')} options={['SKR03', 'SKR04']} /></Field>
        <Field label="Erlöskonto 19 % USt" hint="SKR03-Vorschlag 8400, SKR04 wäre 4400"><Input value={k.erloese} onChange={setze('erloese')} /></Field>
        <Field label="Forderungen / Debitor" hint="Vorschlag Sammeldebitor 10000"><Input value={k.forderung} onChange={setze('forderung')} /></Field>
        <Field label="Bank" hint="SKR03-Vorschlag 1200, SKR04 wäre 1800"><Input value={k.bank} onChange={setze('bank')} /></Field>
        <Field label="BU-Schlüssel Erlöse" hint="leer bei Automatikkonto"><Input value={k.buErloese} onChange={setze('buErloese')} /></Field>
      </div>
      <div><Btn sm onClick={() => upd((n) => { n.settings.datevKonten = { ...KONTEN_SKR03 }; })}>Vorschlag wiederherstellen</Btn></div>
    </div>
  );
}
