import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Btn, PageHead, Seg, Select, Check, eur, num } from '../ui.jsx';
import { heute } from '../seed.js';
import { Linie } from '../charts.jsx';
import { START, zeitraum, monate, monatsZahlen, summe, jeQuelle, pruefungSaetze, erfolgCsv, monatsName, monatLang, plusMonate } from '../lib/erfolg.js';

const kurz = (m) => monatsName(m).slice(0, 3) + ' ' + m.slice(2, 4);

// Idee 1 · Erfolgs-Cockpit: Was bringt die Website? Besuche, Anfragen je Quelle, Termine, Aufträge, Provision und Ads-Kosten.
export default function Erfolg() {
  const { s, upd, toast } = useStore();
  const z = zeitraum(heute(), START);
  const alleMonate = monate(z.von, z.bis);
  const [ansicht, setAnsicht] = useState('monate');
  const [muster, setMuster] = useState(true);
  const [pruefStart, setPruefStart] = useState(START);
  const zahlen = monatsZahlen(s, { von: z.von, bis: z.bis, muster });
  const quellen = jeQuelle(zahlen);
  const ges = summe(zahlen);
  const setAds = (m, v) => upd((n) => { n.erfolg ||= {}; n.erfolg.ads ||= {}; n.erfolg.ads[m] = Number(String(v).replace(/\D/g, '')) || 0; });
  const exportieren = () => {
    const csv = erfolgCsv(zahlen, quellen.map((q) => q.quelle));
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `erfolg-${z.von}-bis-${z.bis}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('CSV gespeichert');
  };
  const maxProv = Math.max(1, ...quellen.map((q) => q.provision));
  const maxAnf = Math.max(1, ...quellen.map((q) => q.anfragen));
  return (
    <div className="page">
      <PageHead title="Erfolg der Website" sub={`Von der Website zum Auftrag, ab ${monatLang(START)}. Besuche und Rechner-Nutzungen sind Musterwerte, im Echtbetrieb kommen sie aus der Website-Statistik. Ads-Kosten tragen Sie je Monat ein.`}>
        <Seg value={ansicht} onChange={setAnsicht} options={[['monate', 'Monate'], ['pruefung', '3-Monats-Prüfung']]} />
        <Btn onClick={exportieren}>Als CSV exportieren</Btn>
      </PageHead>
      <div className="row wrap"><Check checked={muster} onChange={setMuster}>Musterdaten Januar bis März 2027 einbeziehen</Check><span className="tiny muted">Damit die Auswertung schon vor dem Start etwas zeigt. Echte Anfragen kommen aus „Website-Anfragen“, Aufträge aus den Objekten mit Herkunft.</span></div>

      {ansicht === 'monate' ? <>
        <div className="g4">
          <div className="card kpi"><span>Besuche (Muster)</span><b>{num(ges.besuche)}</b><span>{num(ges.rechner)} Rechner-Nutzungen</span></div>
          <div className="card kpi"><span>Anfragen</span><b>{ges.anfragenGesamt}</b><span>{ges.termine} Termine</span></div>
          <div className="card kpi"><span>Aufträge</span><b>{ges.auftraegeGesamt}</b><span>{eur(ges.provisionGesamt)} erwartete Provision</span></div>
          <div className="card kpi"><span>Google Ads</span><b>{eur(ges.ads)}</b><span>{ges.kostenJeAnfrage ? `${eur(ges.kostenJeAnfrage)} je Anfrage` : 'keine Ads-Anfrage'}{ges.kostenJeAuftrag ? ` · ${eur(ges.kostenJeAuftrag)} je Auftrag` : ''}</span></div>
        </div>
        <div className="g2">
          <div className="card"><h2>Anfragen je Monat</h2><Linie punkte={zahlen.map((m, i) => [i, m.anfragenGesamt])} xLabel={(i) => kurz(alleMonate[i])} label="Anfragen je Monat" /></div>
          <div className="card"><h2>Besuche je Monat (Muster)</h2><Linie punkte={zahlen.map((m, i) => [i, m.besuche || 0])} xLabel={(i) => kurz(alleMonate[i])} label="Besuche je Monat" /></div>
        </div>
        <div className="card pad0 tscroll"><table className="t erf-t"><thead><tr><th>Monat</th>{zahlen.map((m) => <th key={m.monat} className="right">{kurz(m.monat)}</th>)}<th className="right">Summe</th></tr></thead><tbody>
          <Zeile l="Besuche (Muster)" w={zahlen.map((m) => num(m.besuche))} sum={num(ges.besuche)} />
          <Zeile l="Rechner-Nutzungen (Muster)" w={zahlen.map((m) => num(m.rechner))} sum={num(ges.rechner)} />
          <Zeile l="Anfragen gesamt" w={zahlen.map((m) => m.anfragenGesamt)} sum={ges.anfragenGesamt} b />
          {quellen.map((q) => <Zeile key={q.quelle} l={'· ' + q.quelle} w={zahlen.map((m) => m.anfragen[q.quelle] || 0)} sum={q.anfragen} />)}
          <Zeile l="Termine" w={zahlen.map((m) => m.termine)} sum={ges.termine} />
          <Zeile l="Aufträge" w={zahlen.map((m) => m.auftraegeGesamt)} sum={ges.auftraegeGesamt} b />
          <Zeile l="Provision erwartet" w={zahlen.map((m) => eur(m.provisionGesamt))} sum={eur(ges.provisionGesamt)} />
          <tr><td>Ads-Kosten (Eingabe)</td>{zahlen.map((m) => <td key={m.monat} className="right"><input className="in sm erf-in" inputMode="numeric" aria-label={'Ads-Kosten ' + monatLang(m.monat)} value={m.ads ? m.ads.toLocaleString('de-DE') : ''} placeholder="0" onChange={(e) => setAds(m.monat, e.target.value)} /></td>)}<td className="right mono">{eur(ges.ads)}</td></tr>
          <Zeile l="Kosten je Ads-Anfrage" w={zahlen.map((m) => (m.kostenJeAnfrage ? eur(m.kostenJeAnfrage) : '–'))} sum={ges.kostenJeAnfrage ? eur(ges.kostenJeAnfrage) : '–'} />
          <Zeile l="Kosten je Ads-Auftrag" w={zahlen.map((m) => (m.kostenJeAuftrag ? eur(m.kostenJeAuftrag) : '–'))} sum={ges.kostenJeAuftrag ? eur(ges.kostenJeAuftrag) : '–'} />
        </tbody></table></div>
        <div className="card"><h2>Je Quelle</h2>
          <div className="tiny muted" style={{ marginBottom: 8 }}>Erwartete Provision für beide Seiten (je 3,57 % inkl. USt), aus Angebotspreis, Bewertung oder der Mitte der Online-Spanne.</div>
          <div className="mbars">{quellen.map((q) => <div key={q.quelle} className="mbar eigen"><span className="small ell" style={{ width: 150 }}>{q.quelle}</span><span className="mbar-l"><span style={{ width: (q.anfragen / maxAnf) * 100 + '%', background: '#9FD3D8' }} /></span><span className="small mono" style={{ width: 92, textAlign: 'right' }}>{q.anfragen} Anfr.</span><span className="mbar-l"><span style={{ width: (q.provision / maxProv) * 100 + '%' }} /></span><span className="small mono" style={{ width: 150, textAlign: 'right' }}>{q.auftraege} Auftr. · {eur(q.provision)}</span></div>)}</div>
          {!quellen.length && <div className="empty">Noch keine Anfragen im Zeitraum</div>}
        </div>
      </> : <Pruefung s={s} z={z} alleMonate={alleMonate} start={pruefStart} setStart={setPruefStart} muster={muster} />}
    </div>
  );
}

function Zeile({ l, w, sum, b }) {
  return <tr className={b ? 'erf-b' : ''}><td>{l}</td>{w.map((v, i) => <td key={i} className="right mono">{v}</td>)}<td className="right mono">{sum}</td></tr>;
}

function Pruefung({ s, alleMonate, start, setStart, muster }) {
  const bis = plusMonate(start, 2);
  const zahlen = monatsZahlen(s, { von: start, bis, muster });
  const { saetze, fazit } = pruefungSaetze(zahlen);
  const q = jeQuelle(zahlen);
  return (
    <div className="g2">
      <div className="card col">
        <div className="row sp wrap"><h2 style={{ margin: 0 }}>3-Monats-Prüfung</h2><Select value={start} onChange={setStart} options={alleMonate.slice(0, Math.max(1, alleMonate.length - 2)).map((m) => [m, `${monatLang(m)} bis ${monatLang(plusMonate(m, 2))}`])} aria-label="Zeitraum" style={{ width: 280 }} /></div>
        {saetze.map((t, i) => <p key={i} className="erf-satz">{t}</p>)}
        <div className="erf-fazit">{fazit.map((t, i) => <p key={i}>{t}</p>)}</div>
      </div>
      <div className="card"><h2>Quellen in diesen drei Monaten</h2>
        <table className="t"><thead><tr><th>Quelle</th><th className="right">Anfragen</th><th className="right">Aufträge</th><th className="right">Quote</th><th className="right">Provision</th></tr></thead><tbody>
          {q.map((x) => <tr key={x.quelle}><td>{x.quelle}</td><td className="right mono">{x.anfragen}</td><td className="right mono">{x.auftraege}</td><td className="right mono">{x.quote != null ? Math.round(x.quote * 100) + ' %' : '–'}</td><td className="right mono">{eur(x.provision)}</td></tr>)}
          {!q.length && <tr><td colSpan={5} className="muted">Keine Daten in diesem Zeitraum</td></tr>}
        </tbody></table>
      </div>
    </div>
  );
}
