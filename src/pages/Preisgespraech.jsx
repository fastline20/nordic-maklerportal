import { useState } from 'react';
import { useStore, objekt } from '../store.jsx';
import { Btn, PageHead, Tag, eur } from '../ui.jsx';
import { preisSzenarien, km } from '../lib/extras.js';
import { bewerten } from '../lib/wert.js';
import { provisionSatz } from '../lib/dashboard.js';

// 4 · Preisfindungs-Gespräch mit dem Eigentümer: drei Szenarien um den ermittelten Marktwert
export default function Preisgespraech() {
  const { s, route, go, upd, log, toast } = useStore();
  const o = objekt(s, route.id);
  const [wahl, setWahl] = useState('markt');
  const [eigen, setEigen] = useState('');
  if (!o) { go('objekte'); return null; }
  // Wert aus dem Objekt, sonst live aus der gespeicherten Bewertung (Vergleichsobjekte im Umkreis von 5 km)
  const b = s.bewertungen?.[o.id];
  const r = !o.wert && b && b.typ !== 'residual' ? bewerten(b, s.vergleiche.filter((c) => km(c, b) <= 5), s.markt) : null;
  const w = o.wert || (r && { wert: r.verkehrswert, von: r.von, bis: r.bis });
  const wert = w?.wert;
  if (!wert) return (
    <div className="page"><button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('objekte', o.id)}>‹ {o.id}</button>
      <PageHead title={`Preisgespräch · ${o.titel}`} /><div className="card"><p>Für dieses Objekt gibt es noch keine Wertermittlung. Die Szenarien bauen auf dem Marktwert auf.</p><Btn p onClick={() => go('wertermittlung', o.id)}>Zur Wertermittlung</Btn></div></div>
  );
  const satz = provisionSatz(o.provision) || 0.0357;
  const sz = preisSzenarien(wert, satz);
  const max = sz.at(-1).wochen[1];
  const eigenPreis = Number(eigen.replace(/\D/g, '')) || null;
  const eigenAbw = eigenPreis ? eigenPreis / wert - 1 : null;
  const gewaehlt = eigenPreis || sz.find((z) => z.k === wahl).preis;
  const uebernehmen = () => { upd((n) => { const ob = n.objects.find((x) => x.id === o.id); ob.preisAlt = ob.preis || null; ob.preis = gewaehlt; ob.preisGespraech = { datum: new Date().toISOString().slice(0, 10), szenario: eigenPreis ? 'eigen' : wahl }; }); log(`Angebotspreis ${o.id}: ${eur(gewaehlt)} (Preisgespräch)`, ['objekte', o.id]); toast('Angebotspreis übernommen'); };
  return (
    <div className="page">
      <div className="row sp wrap noprint"><button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('objekte', o.id)}>‹ {o.id}</button><Btn onClick={() => window.print()}>Als PDF mitgeben</Btn></div>
      <PageHead title={`Preisgespräch · ${o.titel}`} sub={`Marktwert laut Wertermittlung ${eur(wert)} (Spanne ${eur(w.von)} bis ${eur(w.bis)}${r ? ', aus der laufenden Bewertung' : ''}). Die Vermarktungszeiten sind Erfahrungswerte für die Region und keine Zusage.`} />
      <div className="g3">
        {sz.map((z) => <button key={z.k} className={'card pszen' + (wahl === z.k && !eigenPreis ? ' an' : '')} onClick={() => { setWahl(z.k); setEigen(''); }}>
          <div className="row sp"><b>{z.titel}</b><Tag c={z.k === 'markt' ? 'gruen' : z.k === 'ambitioniert' ? 'gelb' : ''}>{z.abweichung > 0 ? '+' : ''}{Math.round(z.abweichung * 100)} %</Tag></div>
          <div className="pszen-preis">{eur(z.preis)}</div>
          <div className="small">{z.wochen[0]} bis {z.wochen[1]} Wochen</div>
          <div className="pszen-bar"><span style={{ left: (z.wochen[0] / max) * 100 + '%', width: ((z.wochen[1] - z.wochen[0]) / max) * 100 + '%' }} /></div>
          <div className="small muted" style={{ marginTop: 8 }}>{z.text}</div>
        </button>)}
      </div>
      <div className="card">
        <div className="row wrap" style={{ gap: 12 }}>
          <label className="small" style={{ flex: '1 1 220px' }}>Wunschpreis des Eigentümers<input className="in" inputMode="numeric" value={eigen} onChange={(e) => setEigen(e.target.value)} placeholder="z. B. 349.000" /></label>
          {eigenPreis && <div className="small" style={{ flex: '2 1 260px' }}>{eur(eigenPreis)} liegt {Math.abs(Math.round(eigenAbw * 1000) / 10).toLocaleString('de-DE')} % {eigenAbw >= 0 ? 'über' : 'unter'} dem Marktwert. {eigenAbw > 0.08 ? 'Das entspricht dem ambitionierten Szenario: mit längerer Vermarktung und späterer Preisanpassung rechnen.' : eigenAbw > 0 ? 'Gut vertretbar mit Verhandlungsspielraum.' : 'Zügiger Verkauf wahrscheinlich.'}</div>}
        </div>
        <div className="row sp wrap" style={{ marginTop: 12 }}>
          <div className="small">Gewählt: <b>{eur(gewaehlt)}</b> · Provision {(satz * 100).toLocaleString('de-DE', { maximumFractionDigits: 2 })} % je Seite: {eur(Math.round(gewaehlt * satz))}{o.preis ? ` · bisher ${eur(o.preis)}` : ''}</div>
          <Btn p className="noprint" onClick={uebernehmen} disabled={gewaehlt === o.preis}>Als Angebotspreis übernehmen</Btn>
        </div>
      </div>
    </div>
  );
}
