import { useState } from 'react';
import { useStore, objekt, neuerEntwurf } from '../store.jsx';
import { Btn, PageHead, Tabs, Select, eur, num } from '../ui.jsx';
import { nebenkosten, finanzierung, kaufpreisaufteilung, NEBENKOSTEN_STANDARD } from '../lib/runde6.js';
import { sachwert } from '../lib/wert.js';
import { provisionSatz } from '../lib/dashboard.js';

// Bodenrichtwerte als Muster je Ort (€/m²); im Echtbetrieb aus BORIS-SH bzw. der Wertermittlung
const BRW = { Kiel: 520, Eckernförde: 390, Rendsburg: 160, Gettorf: 235, Büdelsdorf: 150 };
const pct = (v, d = 1) => (v * 100).toLocaleString('de-DE', { maximumFractionDigits: d }) + ' %';
const zahl = (t) => Number(String(t).replace(/\./g, '').replace(',', '.')) || 0;

function Feld({ label, value, onChange, suffix, hint }) {
  return <label className="ffeld"><span className="small muted">{label}</span><span className="row" style={{ gap: 6 }}><input className="in" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} /><span className="small muted" style={{ minWidth: 18 }}>{suffix}</span></span>{hint && <span className="tiny muted">{hint}</span>}</label>;
}

// 7 · Finanzierungsrechner mit Kaufnebenkosten und 6 · Kaufpreisaufteilung
export default function Finanzierung() {
  const { s, route, go } = useStore();
  const kandidaten = s.objects.filter((o) => o.preis);
  const o = objekt(s, route.id) || kandidaten[0];
  const [tab, setTab] = useState(route.sub === 'aufteilung' ? 'aufteilung' : 'finanzierung');
  return (
    <div className="page">
      <PageHead title="Finanzierung und Nebenkosten" sub="Für Käufer: was das Objekt insgesamt kostet und was es im Monat bedeutet. Dazu die Kaufpreisaufteilung für Steuer und Grunderwerbsteuer.">
        <Select value={o?.id} onChange={(v) => go('finanzierung', v)} options={kandidaten.map((x) => [x.id, `${x.id} · ${x.titel}`])} aria-label="Objekt" />
      </PageHead>
      <Tabs value={tab} onChange={setTab} tabs={[['finanzierung', 'Finanzierung und Nebenkosten'], ['aufteilung', 'Kaufpreisaufteilung']]} />
      {o && (tab === 'finanzierung' ? <Rechner key={o.id} o={o} /> : <Aufteilung key={o.id} o={o} />)}
    </div>
  );
}

function Rechner({ o }) {
  const { s, upd, toast } = useStore();
  const [f, setF] = useState({ preis: String(o.preis), inventar: String(o.kaufvertrag?.inventar?.match(/[\d.]+/)?.[0] || 0), ek: String(Math.round(o.preis * 0.2 / 1000) * 1000), zins: '3,6', tilgung: '2', jahre: '10',
    grest: String(NEBENKOSTEN_STANDARD.grest * 100).replace('.', ','), notar: '1,5', grundbuch: '0,5', makler: String((provisionSatz(o.provision) || 0.0357) * 100).replace('.', ',') });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const preis = zahl(f.preis), inventar = zahl(f.inventar);
  const nk = nebenkosten({ preis, inventar, grest: zahl(f.grest) / 100, notar: zahl(f.notar) / 100, grundbuch: zahl(f.grundbuch) / 100, makler: zahl(f.makler) / 100 });
  const fin = finanzierung({ kaufpreis: preis, nebenkosten: nk.summe, eigenkapital: zahl(f.ek), zins: zahl(f.zins) / 100, tilgung: zahl(f.tilgung) / 100, jahre: Math.max(1, Math.min(40, zahl(f.jahre))) });
  const anKlein = () => {
    const klein = s.contacts.find((c) => c.tags.includes('Finanzierung') && c.typ === 'Partner');
    if (!klein) return;
    upd((n) => neuerEntwurf(n, { auto: 'anfrage', ref: `finanzierung:${o.id}:${Date.now()}`, kanal: 'Mail', an: klein.id, objektId: o.id, betreff: `Finanzierungsanfrage ${o.titel}`, text: `Hallo,\n\nfür einen Interessenten an ${o.titel} (${o.ort}) bitte ich um ein Finanzierungsangebot:\n\nKaufpreis ${eur(preis)}, Nebenkosten ${eur(nk.summe)}, Eigenkapital ${eur(zahl(f.ek))}\nDarlehen ${eur(fin.darlehen)}, Wunsch: ${f.jahre} Jahre Zinsbindung, ${f.tilgung} % Tilgung\n\nKontaktdaten des Interessenten folgen nach dessen Einwilligung.\n\nViele Grüße\nNele` }));
    toast('Anfrage an Dr. Klein liegt als Entwurf unter „Freigaben“');
  };
  return (
    <div className="g2">
      <div className="card col">
        <h2 style={{ margin: 0 }}>Eingaben</h2>
        <div className="fgrid">
          <Feld label="Kaufpreis" value={f.preis} onChange={set('preis')} suffix="€" />
          <Feld label="davon Inventar (Küche, Möbel)" value={f.inventar} onChange={set('inventar')} suffix="€" hint="ohne Grunderwerbsteuer, wenn im Vertrag ausgewiesen" />
          <Feld label="Eigenkapital" value={f.ek} onChange={set('ek')} suffix="€" />
          <Feld label="Sollzins" value={f.zins} onChange={set('zins')} suffix="%" hint="Beispielwert, tagesaktuell bei Dr. Klein" />
          <Feld label="Anfängliche Tilgung" value={f.tilgung} onChange={set('tilgung')} suffix="%" />
          <Feld label="Zinsbindung" value={f.jahre} onChange={set('jahre')} suffix="J." />
        </div>
        <h3 style={{ margin: '6px 0 0' }}>Sätze der Nebenkosten</h3>
        <div className="fgrid">
          <Feld label="Grunderwerbsteuer SH" value={f.grest} onChange={set('grest')} suffix="%" hint="6,5 % (Stand Jan. 2026)" />
          <Feld label="Notar" value={f.notar} onChange={set('notar')} suffix="%" />
          <Feld label="Grundbuch" value={f.grundbuch} onChange={set('grundbuch')} suffix="%" />
          <Feld label="Provision Käufer" value={f.makler} onChange={set('makler')} suffix="%" />
        </div>
      </div>
      <div className="col" style={{ gap: 14 }}>
        <div className="card">
          <h2>Kaufnebenkosten</h2>
          <table className="t"><tbody>
            {nk.zeilen.map(([l, q, b, hint]) => <tr key={l}><td>{l}<div className="tiny muted">{hint}</div></td><td className="right mono">{pct(q, 2)}</td><td className="right mono">{eur(b)}</td></tr>)}
            <tr className="sum"><td><b>Nebenkosten gesamt</b></td><td className="right mono">{pct(nk.quote)}</td><td className="right mono"><b>{eur(nk.summe)}</b></td></tr>
            <tr><td colSpan={2}><b>Gesamtkosten</b></td><td className="right mono"><b>{eur(nk.gesamt)}</b></td></tr>
          </tbody></table>
        </div>
        <div className="card">
          <h2>Finanzierung</h2>
          <div className="g3">
            <div className="kpi"><span>Monatliche Rate</span><b>{eur(fin.rate)}</b></div>
            <div className="kpi"><span>Darlehen</span><b>{eur(fin.darlehen)}</b><span>Beleihung {pct(fin.beleihung, 0)}</span></div>
            <div className="kpi"><span>Restschuld nach {f.jahre} J.</span><b>{eur(fin.restschuld)}</b><span>Zinsen gesamt {eur(fin.zinsen)}</span></div>
          </div>
          {fin.ekQuote < nk.quote / (1 + nk.quote) && <div className="note small" style={{ marginTop: 10 }}>Das Eigenkapital deckt die Nebenkosten nicht. Banken finanzieren Nebenkosten selten; mit Dr. Klein klären.</div>}
          <div className="tscroll" style={{ marginTop: 10 }}><table className="t"><thead><tr><th>Jahr</th><th className="right">Zinsen</th><th className="right">Tilgung</th><th className="right">Restschuld</th></tr></thead><tbody>
            {fin.plan.map((p) => <tr key={p.jahr}><td>{p.jahr}</td><td className="right mono">{eur(p.zinsen)}</td><td className="right mono">{eur(p.tilgung)}</td><td className="right mono">{eur(p.rest)}</td></tr>)}
          </tbody></table></div>
          <div className="row wrap noprint" style={{ marginTop: 10 }}><Btn onClick={() => window.print()}>Für Käufer drucken</Btn><Btn p onClick={anKlein}>Anfrage an Dr. Klein (Entwurf)</Btn></div>
          <div className="tiny muted" style={{ marginTop: 6 }}>Beispielrechnung ohne Gewähr; kein Finanzierungsangebot. Notar und Grundbuch sind Erfahrungswerte.</div>
        </div>
      </div>
    </div>
  );
}

function Aufteilung({ o }) {
  const { s } = useStore();
  const b = s.bewertungen?.[o.id];
  const sw = b && b.typ !== 'residual' ? sachwert(b, s.markt) : null;
  const ort = Object.keys(BRW).find((k) => o.ort.includes(k));
  const startBoden = sw ? Math.round(sw.bw) : o.art === 'Etagenwohnung' ? Math.round((BRW[ort] || 300) * 650 * (o.wf / 1100)) : Math.round((BRW[ort] || 250) * (o.grund || 0));
  const alter = Math.max(0, new Date().getFullYear() - (o.baujahr || 1990));
  const startGeb = sw ? Math.round(sw.gebaeude + sw.aussen) : Math.round(o.wf * 1.8 * 1050 * 1.83 * Math.max(0.25, 1 - alter / 80));
  const [f, setF] = useState({ preis: String(o.kaufvertrag?.preis || o.preis), inventar: String(o.kaufvertrag?.inventar?.match(/[\d.]+/)?.[0]?.replace('.', '') || 0), boden: String(startBoden), gebaeude: String(startGeb) });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const r = kaufpreisaufteilung({ preis: zahl(f.preis), inventar: zahl(f.inventar), boden: zahl(f.boden), gebaeude: zahl(f.gebaeude), baujahr: o.baujahr });
  return (
    <div className="g2">
      <div className="card col">
        <h2 style={{ margin: 0 }}>Grundlagen</h2>
        <div className="fgrid">
          <Feld label="Kaufpreis" value={f.preis} onChange={set('preis')} suffix="€" />
          <Feld label="Inventar" value={f.inventar} onChange={set('inventar')} suffix="€" hint="Zeitwert, im Kaufvertrag gesondert ausweisen" />
          <Feld label="Bodenwert" value={f.boden} onChange={set('boden')} suffix="€" hint={sw ? 'aus der Wertermittlung' : o.art === 'Etagenwohnung' ? `BRW ${BRW[ort] || 300} €/m² × Miteigentumsanteil (Muster)` : `BRW ${BRW[ort] || 250} €/m² × ${o.grund} m² (Muster)`} />
          <Feld label="Gebäudesachwert" value={f.gebaeude} onChange={set('gebaeude')} suffix="€" hint={sw ? 'aus der Wertermittlung (Gebäude + Außenanlagen)' : 'vereinfacht: Wohnfläche × NHK × Alterswertminderung'} />
        </div>
        <div className="tiny muted">Aufteilung nach dem Verhältnis der Verkehrswerte (BFH IX R 86/97), wie die Arbeitshilfe des BMF (Stand Feb. 2026). Für die Steuererklärung prüft das die Steuerberatung.</div>
      </div>
      <div className="card">
        <h2>Ergebnis</h2>
        <div className="kpa-bar"><span style={{ width: (r.inventar / zahl(f.preis)) * 100 + '%' }} className="inv" /><span style={{ width: (r.aufBoden / zahl(f.preis)) * 100 + '%' }} className="bod" /><span style={{ flex: 1 }} className="geb" /></div>
        <table className="t" style={{ marginTop: 10 }}><tbody>
          <tr><td><span className="kpa-dot inv" />Inventar</td><td className="right mono">{eur(r.inventar)}</td></tr>
          <tr><td><span className="kpa-dot bod" />Grund und Boden ({pct(r.anteilBoden)})</td><td className="right mono">{eur(r.aufBoden)}</td></tr>
          <tr><td><span className="kpa-dot geb" />Gebäude ({pct(r.anteilGebaeude)})</td><td className="right mono">{eur(r.aufGebaeude)}</td></tr>
        </tbody></table>
        <div className="g2" style={{ marginTop: 12 }}>
          <div className="kpi"><span>Ersparnis Grunderwerbsteuer</span><b>{eur(r.grestErsparnis)}</b><span>durch ausgewiesenes Inventar</span></div>
          <div className="kpi"><span>AfA bei Vermietung</span><b>{eur(r.afaJahr)}</b><span>{pct(r.afaSatz)} im Jahr auf das Gebäude (Baujahr {o.baujahr})</span></div>
        </div>
        <div className="row noprint" style={{ marginTop: 12 }}><Btn onClick={() => window.print()}>Als PDF für den Käufer</Btn></div>
      </div>
    </div>
  );
}
