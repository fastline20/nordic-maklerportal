import { useStore } from '../store.jsx';
import { PageHead, eur } from '../ui.jsx';
import { heute } from '../seed.js';
import { pipeline, PHASEN } from '../lib/runde6.js';
import { zielStand, zielSatz } from '../lib/ziele.js';
import { CHANCE } from '../lib/dashboard.js';

// 11 · Jahresziele und Pipeline-Analyse
export default function Pipeline() {
  const { s, upd } = useStore();
  const p = pipeline(s, heute());
  const z = zielStand(s, heute());
  const anteil = p.ziel.provision ? Math.min(1, p.provIst / p.ziel.provision) : 0;
  const sollAnteil = p.ziel.provision ? Math.min(1, p.soll / p.ziel.provision) : 0;
  const setZiel = (k, v) => upd((n) => { n.settings.ziele[k] = Number(String(v).replace(/\D/g, '')) || 0; });
  const maxDauer = Math.max(...p.dauer.map((d) => d.tage || 0), 1);
  const jePhase = PHASEN.map((ph) => ({ ph, n: s.objects.filter((o) => o.status === ph).length }));
  return (
    <div className="page">
      <PageHead title={`Ziele und Pipeline ${p.jahr}`} sub="Provision aus beurkundeten Verkäufen (beide Seiten), Zahlungseingang aus den Rechnungen, Herkunft der Aufträge und Dauer je Phase." />
      <div className="g2">
        <div className="card">
          <h2>Jahresziel Provision</h2>
          <div className="zielbar" role="img" aria-label={`${Math.round(anteil * 100)} % des Ziels`}><span style={{ width: anteil * 100 + '%' }} /><i style={{ left: sollAnteil * 100 + '%' }} title="Soll heute" /></div>
          <div className="row sp small" style={{ marginTop: 6 }}><span><b>{eur(p.provIst)}</b> beurkundet</span><span className="muted">Soll heute {eur(p.soll)} · Ziel {eur(p.ziel.provision)}</span></div>
          <div className="small" style={{ marginTop: 6 }}>{p.imPlan ? 'Im Plan.' : `Es fehlen ${eur(p.soll - p.provIst)} zum Soll von heute.`} Zahlungseingang {p.jahr}: {eur(p.eingang)}.</div>
          <div className="row wrap" style={{ marginTop: 12 }}>
            <label className="small">Ziel Provision <input className="in sm" style={{ width: 110 }} inputMode="numeric" value={p.ziel.provision.toLocaleString('de-DE')} onChange={(e) => setZiel('provision', e.target.value)} /> €</label>
            <label className="small">Ziel Verkäufe <input className="in sm" style={{ width: 60 }} inputMode="numeric" value={p.ziel.abschluesse} onChange={(e) => setZiel('abschluesse', e.target.value)} /></label>
          </div>
        </div>
        <div className="card">
          <h2>Kennzahlen</h2>
          <div className="g2">
            <div className="kpi"><span>Verkauft {p.jahr}</span><b>{p.abschluesse} / {p.ziel.abschluesse}</b></div>
            <div className="kpi"><span>Bewertung → Auftrag</span><b>{p.quoteBewertung != null ? Math.round(p.quoteBewertung * 100) + ' %' : '–'}</b><span>{p.bewertungen.auftraege} von {p.bewertungen.anzahl} Bewertungen (Muster)</span></div>
          </div>
          <div className="small muted" style={{ marginTop: 10 }}>Objekte je Phase</div>
          <div className="phasen-zahl">{jePhase.map((x) => <div key={x.ph}><b>{x.n}</b><span>{x.ph}</span></div>)}</div>
        </div>
      </div>
      <div className="g2">
        <div className="card">
          <h2>Ziel-Zähler</h2>
          <div className="ziel-zaehler"><b>{z.verkauft}</b><span>von {z.ziel.verkaeufe} Verkäufen in {z.jahr}</span></div>
          <div className="zielbar" role="img" aria-label={`${z.verkauft} von ${z.ziel.verkaeufe} verkauft`}><span style={{ width: z.anteilVerkauft * 100 + '%' }} /></div>
          <div className="small">Erwartet mit gewichteter Pipeline: rund {z.erwarteteVerkaeufe.toLocaleString('de-DE')} Verkäufe.</div>
          <div className="small muted" style={{ marginTop: 10 }}>Provision</div>
          <div className="zielbar" role="img" aria-label="Provision beurkundet und Hochrechnung"><span style={{ width: z.anteilProvision * 100 + '%' }} /><em style={{ left: z.anteilProvision * 100 + '%', width: Math.max(0, z.anteilHochrechnung - z.anteilProvision) * 100 + '%' }} /></div>
          <div className="row sp small"><span><b>{eur(z.provIst)}</b> beurkundet + {eur(z.gewichtet)} gewichtet</span><span className="muted">Hochrechnung {eur(z.hochrechnung)}</span></div>
          <p className="small" style={{ marginBottom: 0 }}>{zielSatz(z)}</p>
        </div>
        <div className="card pad0"><div style={{ padding: '16px 16px 6px' }}><h2 style={{ margin: 0 }}>Provisionsprognose nach Phase</h2><div className="tiny muted">Beide Seiten je 3,57 % inkl. USt, gewichtet mit der Abschlusschance der Phase. Ohne Preis zählt der Wert aus der Wertermittlung.</div></div>
          <div className="tscroll"><table className="t"><thead><tr><th>Objekt</th><th>Phase</th><th className="right">Chance</th><th className="right">Provision</th><th className="right">gewichtet</th></tr></thead><tbody>
            {z.zeilen.map((r) => <tr key={r.o.id}><td><b>{r.o.id}</b> {r.o.ort}{r.geschaetzt && <span className="tiny muted"> (Wert)</span>}</td><td>{r.o.status}</td><td className="right mono">{Math.round(r.chance * 100)} %</td><td className="right mono">{eur(r.brutto)}</td><td className="right mono">{eur(r.gewichtet)}</td></tr>)}
            <tr className="erf-b"><td colSpan={4}>Summe gewichtet</td><td className="right mono">{eur(z.gewichtet)}</td></tr>
          </tbody></table></div>
          {z.ohneWert.length > 0 && <div className="tiny muted" style={{ padding: '6px 16px 12px' }}>Ohne Preis und Bewertung, daher nicht gerechnet: {z.ohneWert.map((o) => o.id).join(', ')}</div>}
          <div className="tiny muted" style={{ padding: '0 16px 12px' }}>Chancen: {Object.entries(CHANCE).filter(([k]) => k !== 'Verkauft').map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(' · ')}</div>
        </div>
      </div>
      <div className="g2">
        <div className="card"><h2>Woher die Aufträge kommen</h2>
          <table className="t"><thead><tr><th>Herkunft</th><th className="right">Objekte</th><th className="right">Abschlüsse</th></tr></thead><tbody>
            {Object.entries(p.herkunft).sort((a, b) => b[1].objekte - a[1].objekte).map(([k, v]) => <tr key={k}><td>{k}</td><td className="right mono">{v.objekte}</td><td className="right mono">{v.abschluesse}</td></tr>)}
          </tbody></table></div>
        <div className="card"><h2>Durchschnittliche Dauer je Phase</h2>
          {p.dauer.map((d) => <div key={d.phase} className="mbar"><span className="small" style={{ width: 100 }}>{d.phase}</span><span className="mbar-l"><span style={{ width: ((d.tage || 0) / maxDauer) * 100 + '%', background: 'var(--petrol-d)' }} /></span><span className="small mono" style={{ width: 90, textAlign: 'right' }}>{d.tage != null ? `${d.tage} Tage` : '–'}<span className="muted"> ({d.n})</span></span></div>)}
          <div className="tiny muted" style={{ marginTop: 6 }}>In Klammern: Zahl der Objekte, die die Phase durchlaufen haben.</div>
        </div>
      </div>
    </div>
  );
}
