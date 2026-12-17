import { useState } from 'react';
import { useStore } from '../store.jsx';
import { PageHead, Btn, eur, num } from '../ui.jsx';
import { heute, addTage } from '../seed.js';
import { fahrtenbuch, aufwandJeObjekt, UMWEG } from '../lib/extras.js';

const monatsGrenzen = (ym) => { const [y, m] = ym.split('-').map(Number); const ende = new Date(y, m, 0).getDate(); return [`${ym}-01`, `${ym}-${String(ende).padStart(2, '0')}`]; };

// 10 · Zeit- und Kilometerbuch aus dem Kalender, Aufwand je Objekt
export default function Fahrtenbuch() {
  const { s, upd } = useStore();
  const h = heute();
  const monate = [...new Set([addTage(h, -40), addTage(h, -10), h, addTage(h, 20)].map((d) => d.slice(0, 7)))];
  const [ym, setYm] = useState(h.slice(0, 7));
  const [von, bis] = monatsGrenzen(ym);
  const fb = fahrtenbuch(s, von, bis);
  const aufwand = aufwandJeObjekt(s, von, bis).sort((a, b) => b.stunden - a.stunden);
  const csv = () => {
    const z = [['Datum', 'Start', 'Ziele', 'km', 'Fahrzeit (Min.)', 'Pauschale (€)'], ...fb.fahrten.map((f) => [f.datum, s.settings.buero.name, f.ziele.join(' / '), String(f.km).replace('.', ','), f.minuten, (f.km * fb.pauschale).toFixed(2).replace('.', ',')])];
    const blob = new Blob(['\ufeff' + z.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `fahrtenbuch-${ym}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <div className="page">
      <PageHead title="Zeit- und Kilometerbuch" sub={`Aus dem Kalender: ${s.settings.buero.name} → Termine des Tages → zurück. Straßen-km geschätzt (Luftlinie × ${String(UMWEG).replace('.', ',')}); im Echtbetrieb über einen Routendienst. Video-, Telefon- und Bürotermine zählen nicht.`}>
        <select className="in" style={{ width: 160 }} value={ym} onChange={(e) => setYm(e.target.value)} aria-label="Monat">{monate.map((m) => <option key={m} value={m}>{new Date(m + '-15').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</option>)}</select>
        <Btn onClick={csv} disabled={!fb.fahrten.length}>CSV für die Steuer</Btn>
      </PageHead>
      <div className="g4">
        <div className="kpi"><span>Fahrten</span><b>{fb.fahrten.length}</b></div>
        <div className="kpi"><span>Kilometer</span><b>{num(fb.km, 1)}</b></div>
        <div className="kpi"><span>Pauschale</span><b>{eur(fb.km * fb.pauschale, 2)}</b><span>
          <input className="in sm" style={{ width: 64 }} inputMode="decimal" aria-label="Pauschale je km" value={String(fb.pauschale).replace('.', ',')} onChange={(e) => upd((n) => { const v = Number(e.target.value.replace(',', '.')); if (!isNaN(v)) n.settings.kmPauschale = v; })} /> € je km</span></div>
        <div className="kpi"><span>Fahrzeit</span><b>{num(fb.fahrten.reduce((a, f) => a + f.minuten, 0) / 60, 1)} Std.</b></div>
      </div>
      <div className="card pad0 tscroll"><table className="t"><thead><tr><th>Datum</th><th>Ziele</th><th className="right">km</th><th className="right">Min.</th></tr></thead><tbody>
        {fb.fahrten.map((f) => <tr key={f.datum}><td className="mono">{new Date(f.datum + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}</td><td style={{ whiteSpace: 'normal' }}>{f.ziele.join(' → ')}</td><td className="right mono">{num(f.km, 1)}</td><td className="right mono">{f.minuten}</td></tr>)}
        {!fb.fahrten.length && <tr><td colSpan={4} className="empty">Keine Außentermine in diesem Monat</td></tr>}
      </tbody></table></div>
      <div className="card pad0 tscroll"><div style={{ padding: '14px 16px 0' }}><h2 style={{ margin: 0 }}>Aufwand je Objekt</h2><div className="small muted">Termine plus anteilige Fahrzeit. Die Provision ist die erwartete bei Verkauf zum Angebotspreis.</div></div>
        <table className="t"><thead><tr><th>Objekt</th><th className="right">Stunden</th><th className="right">km</th><th className="right">Provision</th><th className="right">€ je Std.</th></tr></thead><tbody>
          {aufwand.map((a) => <tr key={a.o.id}><td><b>{a.o.id}</b> {a.o.titel}</td><td className="right mono">{num(a.stunden, 1)}</td><td className="right mono">{a.km}</td><td className="right mono">{a.provision ? eur(a.provision) : '–'}</td><td className="right mono">{a.jeStunde ? eur(a.jeStunde) : '–'}</td></tr>)}
          {!aufwand.length && <tr><td colSpan={5} className="empty">Kein Aufwand erfasst</td></tr>}
        </tbody></table></div>
    </div>
  );
}
