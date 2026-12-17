import { useStore, objekt, uid } from '../store.jsx';
import { Btn, PageHead, Select, Tag, eur } from '../ui.jsx';
import { heute } from '../seed.js';
import { mitbewerberAnalyse } from '../lib/runde6.js';

// 4 · Mitbewerber-Monitor: vergleichbare Angebote im Umkreis, als Argument im Eigentümergespräch
export default function Mitbewerber() {
  const { s, route, go, upd, toast } = useStore();
  const mit = s.objects.filter((o) => s.mitbewerber.some((m) => m.objektId === o.id));
  const o = objekt(s, route.id) || mit[0];
  if (!o) return <div className="page"><PageHead title="Mitbewerber" /><div className="empty">Keine Daten</div></div>;
  const a = mitbewerberAnalyse(o, s.mitbewerber, heute());
  const max = Math.max(...a.zeilen.map((z) => z.qm), a.eigenQm || 0) * 1.05;
  const merken = () => { upd((n) => { const ob = n.objects.find((x) => x.id === o.id); (ob.notizenMarkt ||= []).unshift({ id: uid('mn'), datum: heute(), text: a.argument }); }); toast('Argument am Objekt gespeichert'); };
  return (
    <div className="page">
      <PageHead title={`Mitbewerber · ${o.titel}`} sub="Vergleichbare Angebote im Umkreis: Preis, Quadratmeterpreis, Standzeit und Preissenkungen. Im Prototyp Musterdaten; im Echtbetrieb aus einer lizenzierten Marktdatenquelle, nicht durch Auslesen der Portale.">
        <Select value={o.id} onChange={(v) => go('mitbewerber', v)} options={(mit.some((x) => x.id === o.id) ? mit : [o, ...mit]).map((x) => [x.id, `${x.id} · ${x.titel}`])} aria-label="Objekt" />
      </PageHead>
      {a.zeilen.length ? <>
        <div className="g4">
          <div className="kpi"><span>Ihr Angebot</span><b>{a.eigenQm ? Math.round(a.eigenQm).toLocaleString('de-DE') + ' €/m²' : '–'}</b><span>{o.preis ? eur(o.preis) : 'ohne Preis'}</span></div>
          <div className="kpi"><span>Mittel Umfeld</span><b>{Math.round(a.median).toLocaleString('de-DE')} €/m²</b><span>{a.zeilen.length} Angebote</span></div>
          <div className="kpi"><span>Abweichung</span><b>{a.abweichung != null ? (a.abweichung > 0 ? '+' : '') + Math.round(a.abweichung * 100) + ' %' : '–'}</b></div>
          <div className="kpi"><span>Standzeit Mittel</span><b>{a.standzeitMedian} Tage</b></div>
        </div>
        <div className="card"><h2>Quadratmeterpreise im Vergleich</h2>
          <div className="mbars">{[...a.zeilen, ...(a.eigenQm ? [{ id: 'eigen', titel: 'Ihr Angebot', ort: o.ort, qm: a.eigenQm, eigen: true }] : [])].sort((x, y) => x.qm - y.qm).map((z) => (
            <div key={z.id} className={'mbar' + (z.eigen ? ' eigen' : '')}><span className="small ell" style={{ width: 170 }}>{z.titel}</span><span className="mbar-l"><span style={{ width: (z.qm / max) * 100 + '%' }} /></span><span className="small mono" style={{ width: 86, textAlign: 'right' }}>{Math.round(z.qm).toLocaleString('de-DE')} €/m²</span></div>))}</div>
        </div>
        <div className="card pad0 tscroll"><table className="t"><thead><tr><th>Angebot</th><th>Ort</th><th className="right">km</th><th className="right">m²</th><th className="right">Baujahr</th><th className="right">Preis</th><th className="right">Standzeit</th><th>Senkung</th><th>Anbieter</th></tr></thead><tbody>
          {a.zeilen.map((z) => <tr key={z.id}><td>{z.titel}</td><td>{z.ort}</td><td className="right mono">{z.km.toLocaleString('de-DE')}</td><td className="right mono">{z.wf}</td><td className="right mono">{z.baujahr}</td><td className="right mono">{eur(z.preis)}</td><td className="right mono">{z.standzeit} T.</td><td>{z.senkung ? <Tag c="gelb">−{Math.round(z.senkung * 1000) / 10} % ({z.senkungen.length}×)</Tag> : '–'}</td><td className="small">{z.anbieter}</td></tr>)}
        </tbody></table></div>
        <div className="card"><h2>Argument für das Eigentümergespräch</h2><p style={{ margin: 0 }}>{a.argument}</p>
          <div className="row wrap noprint" style={{ marginTop: 10 }}><Btn onClick={() => navigator.clipboard?.writeText(a.argument).then(() => toast('Kopiert'))}>Kopieren</Btn><Btn onClick={merken}>Am Objekt merken</Btn><Btn onClick={() => go('preisgespraech', o.id)}>Zum Preisgespräch</Btn></div></div>
      </> : <div className="card empty">Für dieses Objekt liegen noch keine Vergleichsangebote vor.</div>}
    </div>
  );
}
