import { useState } from 'react';
import { useStore, uid } from '../store.jsx';
import { PageHead, Btn, Modal, Field, Input, Select, eur, num } from '../ui.jsx';
import { heute } from '../seed.js';
import { aufwandJeObjekt } from '../lib/extras.js';
import { kilometerbuch, jahresSumme, kilometerCsv, startorte, standardStart, UMWEGFAKTOR } from '../lib/kilometer.js';
import { adresseSuchen } from '../lib/geo.js';

const monatsGrenzen = (ym) => { const [y, m] = ym.split('-').map(Number); const ende = new Date(y, m, 0).getDate(); return [`${ym}-01`, `${ym}-${String(ende).padStart(2, '0')}`]; };
const monatName = (ym) => new Date(ym + '-15T12:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
const faktor = String(UMWEGFAKTOR).replace('.', ',');

function herunterladen(text, name) {
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// P22 · Kilometerbuch aus dem Kalender: Startort je Tag, Strecke in Terminreihenfolge, Rückfahrt, Jahressumme
export default function Fahrtenbuch() {
  const { s, upd, toast } = useStore();
  const h = heute();
  const jahr = Number(h.slice(0, 4));
  // Vorjahr und laufendes Jahr, damit die Jahressumme im Januar noch für das Vorjahr erreichbar ist
  const monate = [jahr - 1, jahr].flatMap((y) => Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`)).reverse();
  const [ym, setYm] = useState(h.slice(0, 7));
  const [orte, setOrte] = useState(false);
  const [von, bis] = monatsGrenzen(ym);
  const kb = kilometerbuch(s, von, bis);
  const js = jahresSumme(s, Number(ym.slice(0, 4)));
  const pauschale = s.settings.kmPauschale ?? 0.3;
  const aufwand = aufwandJeObjekt(s, von, bis).sort((a, b) => b.stunden - a.stunden);
  const liste = startorte(s);
  const tagSetzen = (datum, feld, wert) => upd((n) => { n.settings.kmTage ||= {}; n.settings.kmTage[datum] = { ...(n.settings.kmTage[datum] || {}), [feld]: wert }; });
  const alleBestaetigen = () => { upd((n) => { n.settings.kmTage ||= {}; for (const f of kb.fahrten) n.settings.kmTage[f.datum] = { ...(n.settings.kmTage[f.datum] || {}), ok: true }; }); toast(`${kb.offen} Tage bestätigt`); };
  return (
    <div className="page">
      <PageHead title="Kilometerbuch" sub={`Aus dem Kalender: Startort → Termine des Tages in ihrer Reihenfolge → zurück zum Startort. Video-, Telefon- und Bürotermine zählen nicht.`}>
        <select className="in" style={{ width: 170 }} value={ym} onChange={(e) => setYm(e.target.value)} aria-label="Monat">{monate.map((m) => <option key={m} value={m}>{monatName(m)}</option>)}</select>
        <Btn onClick={() => setOrte(true)}>Startorte</Btn>
        <Btn onClick={() => herunterladen(kilometerCsv(kb.fahrten, pauschale), `kilometerbuch-${ym}.csv`)} disabled={!kb.fahrten.length}>CSV Monat</Btn>
        <Btn onClick={() => herunterladen(kilometerCsv(kilometerbuch(s, `${js.jahr}-01-01`, `${js.jahr}-12-31`).fahrten, pauschale), `kilometerbuch-${js.jahr}.csv`)} disabled={!js.fahrten}>CSV Jahr {js.jahr}</Btn>
      </PageHead>
      <div className="bu-hinweis">Entfernungen sind <b>Schätzungen</b>: Luftlinie × {faktor} (Umwegfaktor). Für das Finanzamt zählen die tatsächlich gefahrenen Kilometer; im Echtbetrieb kommen die Strecken aus einem Routendienst. Standard-Startort: {standardStart(s).name}.</div>
      <div className="g4">
        <div className="kpi"><span>Fahrten im {monatName(ym).split(' ')[0]}</span><b>{kb.fahrten.length}</b>{kb.offen > 0 && <span>{kb.offen} Tage noch nicht bestätigt</span>}</div>
        <div className="kpi"><span>Kilometer im Monat <span className="bu-schaetz">geschätzt</span></span><b>{num(kb.km, 1)}</b></div>
        <div className="kpi"><span>Pauschale</span><b>{eur(kb.km * pauschale, 2)}</b><span>
          <input className="in sm" style={{ width: 64 }} inputMode="decimal" aria-label="Pauschale je km" value={String(pauschale).replace('.', ',')} onChange={(e) => upd((n) => { const v = Number(e.target.value.replace(',', '.')); if (!isNaN(v)) n.settings.kmPauschale = v; })} /> € je km</span></div>
        <div className="kpi"><span>Jahressumme {js.jahr} <span className="bu-schaetz">geschätzt</span></span><b>{num(js.km, 1)} km</b><span>{js.fahrten} Fahrten · {eur(js.km * pauschale, 0)}</span></div>
      </div>
      <div className="card pad0 tscroll">
        <div className="row sp wrap" style={{ padding: '12px 16px 0' }}><h2 style={{ margin: 0 }}>Fahrten im {monatName(ym)}</h2>{kb.offen > 0 && <Btn sm onClick={alleBestaetigen}>Alle Startorte bestätigen</Btn>}</div>
        <table className="t"><thead><tr><th>Datum</th><th>Startort</th><th>Strecke</th><th className="right">km</th><th>geprüft</th></tr></thead><tbody>
          {kb.fahrten.map((f) => <tr key={f.datum}>
            <td className="mono">{new Date(f.datum + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}</td>
            <td><select className="in sm" value={f.start.id} onChange={(e) => tagSetzen(f.datum, 'start', e.target.value)} aria-label={`Startort am ${f.datum}`}>{liste.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>{f.abweichend && <div className="tiny muted">abweichend</div>}</td>
            <td className="bu-strecke">{f.etappen.map((e, i) => <span key={i}>{i === 0 ? e.von : ''} → {e.nach} <i>{num(e.km, 1)} km</i>{' '}</span>)}<div className="tiny muted">{f.halte.map((x) => `${x.zeit} ${x.name}`).join(' · ')}</div></td>
            <td className="right mono">{num(f.km, 1)} <span className="bu-schaetz">geschätzt</span></td>
            <td><label className="chk"><input type="checkbox" checked={f.bestaetigt} onChange={(e) => tagSetzen(f.datum, 'ok', e.target.checked)} />{f.bestaetigt ? 'bestätigt' : 'prüfen'}</label></td>
          </tr>)}
          {!kb.fahrten.length && <tr><td colSpan={5} className="empty">Keine Außentermine in diesem Monat</td></tr>}
        </tbody></table>
      </div>
      <div className="card"><h2>Jahr {js.jahr} je Monat</h2>
        <div className="row wrap">{Object.entries(js.monate).map(([m, k]) => <button key={m} className={'btn sm' + (m === ym ? ' p' : '')} onClick={() => setYm(m)}>{monatName(m).split(' ')[0]}: {num(k, 1)} km</button>)}{!js.fahrten && <span className="small muted">Noch keine Fahrten in diesem Jahr</span>}</div>
      </div>
      <div className="card pad0 tscroll"><div style={{ padding: '14px 16px 0' }}><h2 style={{ margin: 0 }}>Aufwand je Objekt</h2><div className="small muted">Termine plus anteilige Fahrzeit. Die Provision ist die erwartete bei Verkauf zum Angebotspreis.</div></div>
        <table className="t"><thead><tr><th>Objekt</th><th className="right">Stunden</th><th className="right">km</th><th className="right">Provision</th><th className="right">€ je Std.</th></tr></thead><tbody>
          {aufwand.map((a) => <tr key={a.o.id}><td><b>{a.o.id}</b> {a.o.titel}</td><td className="right mono">{num(a.stunden, 1)}</td><td className="right mono">{a.km}</td><td className="right mono">{a.provision ? eur(a.provision) : '–'}</td><td className="right mono">{a.jeStunde ? eur(a.jeStunde) : '–'}</td></tr>)}
          {!aufwand.length && <tr><td colSpan={5} className="empty">Kein Aufwand erfasst</td></tr>}
        </tbody></table></div>
      {orte && <Startorte onClose={() => setOrte(false)} />}
    </div>
  );
}

function Startorte({ onClose }) {
  const { s, upd, toast } = useStore();
  const liste = startorte(s);
  const std = standardStart(s);
  const [name, setName] = useState('');
  const [adresse, setAdresse] = useState('');
  const [treffer, setTreffer] = useState(null);
  const [sucht, setSucht] = useState(false);
  const suchen = async () => {
    setSucht(true);
    try { const r = await adresseSuchen(adresse); setTreffer(r); if (!r.length) toast('Keine Adresse gefunden'); } catch { toast('Adresssuche nicht erreichbar (braucht Netz)'); }
    setSucht(false);
  };
  const anlegen = (t) => {
    upd((n) => { n.settings.kmStartorte = [...startorte(n), { id: uid('so'), name: name.trim() || t.name.split(',')[0], adresse: t.name, lat: t.lat, lng: t.lng }]; });
    setName(''); setAdresse(''); setTreffer(null); toast('Startort angelegt');
  };
  return (
    <Modal title="Startorte" onClose={onClose} footer={<Btn onClick={onClose}>Fertig</Btn>}>
      <Field label="Standard-Startort" hint="Gilt für jeden Tag, an dem nichts anderes gewählt ist."><Select value={std.id} onChange={(v) => upd((n) => { n.settings.kmStandardStart = v; })} options={liste.map((o) => [o.id, o.name])} /></Field>
      <div className="col" style={{ gap: 6 }}>
        {liste.map((o) => <div key={o.id} className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 6 }}><div className="grow"><b className="small">{o.name}</b><div className="tiny muted">{o.adresse || `${o.lat.toFixed(4)}, ${o.lng.toFixed(4)}`}</div></div>{o.id !== 'buero' && o.id !== std.id && <Btn sm ghost onClick={() => upd((n) => { n.settings.kmStartorte = startorte(n).filter((x) => x.id !== o.id); })}>Entfernen</Btn>}</div>)}
      </div>
      <h3 style={{ marginTop: 10 }}>Weiteren Startort anlegen</h3>
      <div className="g2"><Field label="Bezeichnung"><Input value={name} onChange={setName} placeholder="z. B. Zuhause" /></Field><Field label="Adresse"><Input value={adresse} onChange={setAdresse} placeholder="Straße, Ort" onKeyDown={(e) => e.key === 'Enter' && adresse.length > 3 && suchen()} /></Field></div>
      <div><Btn sm disabled={adresse.length < 4 || sucht} onClick={suchen}>{sucht ? 'Suche …' : 'Adresse suchen'}</Btn></div>
      {treffer?.map((t, i) => <div key={i} className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 6 }}><span className="grow small">{t.name}</span><Btn sm p onClick={() => anlegen(t)}>Übernehmen</Btn></div>)}
      <p className="tiny muted" style={{ margin: 0 }}>Die Adresssuche fragt OpenStreetMap (Nominatim) nur auf Klick.</p>
    </Modal>
  );
}
