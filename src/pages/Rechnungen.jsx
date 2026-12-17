import { useStore, kontakt, objekt, uid, neuerEntwurf, personenVonObjekt } from '../store.jsx';
import { Btn, PageHead, Tag, eur } from '../ui.jsx';
import { heute, addTage } from '../seed.js';
import { naechsteRechnungsnummer, rechnungsBetraege, rechnungStatus, steuerExport } from '../lib/runde6.js';

const FARBE = { offen: 'gelb', 'überfällig': 'rot', bezahlt: 'gruen' };

// 10 · Rechnungen über die Provision und Zahlungseingang, Export für die Steuerberatung
export default function Rechnungen() {
  const { s, upd, toast, go, route } = useStore();
  const h = heute();
  const r = s.rechnungen.find((x) => x.id === route.id);
  if (r) return <Rechnung r={r} />;
  const jahr = Number(h.slice(0, 4));
  // Abschlüsse ohne Rechnung: Notar oder verkauft, je Seite eine Rechnung
  const fehlend = s.objects.filter((o) => ['Notar', 'Verkauft'].includes(o.status)).flatMap((o) => personenVonObjekt(s, o).filter((p) => ['Eigentümer', 'Käufer'].includes(p.rolle)).map((p) => ({ o, cid: p.contactId, seite: p.rolle === 'Käufer' ? 'Käufer' : 'Verkäufer' })))
    .filter((x) => !s.rechnungen.some((y) => y.objektId === x.o.id && y.seite === x.seite));
  const anlegen = (x) => {
    const preis = x.o.kaufvertrag?.preis || x.o.preis;
    const nr = naechsteRechnungsnummer(s, jahr);
    const faellig = x.o.fristen?.find((f) => /notar/i.test(f.titel))?.datum ? addTage(x.o.fristen.find((f) => /notar/i.test(f.titel)).datum, 14) : addTage(h, 14);
    upd((n) => { n.rechnungen.unshift({ id: uid('r'), nr, objektId: x.o.id, an: x.cid, seite: x.seite, netto: Math.round(preis * 0.03), datum: h, faellig, status: 'offen' }); });
    toast(`Rechnung ${nr} angelegt`);
  };
  const jahrR = s.rechnungen.filter((x) => x.datum.startsWith(String(jahr)) || x.status !== 'bezahlt');
  const summe = (f) => jahrR.filter(f).reduce((a, x) => a + rechnungsBetraege(x.netto).brutto, 0);
  const csv = () => {
    const blob = new Blob(['\ufeff' + steuerExport(s.rechnungen)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `provisionen-${jahr}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <div className="page">
      <PageHead title="Rechnungen und Provision" sub="Rechnung aus dem Abschluss erzeugen, Zahlung abhaken, Export für die Steuerberatung. Im Echtbetrieb mit fortlaufenden Nummern aus dem Buchhaltungsprogramm und Abgleich der Kontoumsätze.">
        <Btn onClick={csv}>Export für die Steuerberatung (CSV)</Btn>
      </PageHead>
      <div className="g3">
        <div className="kpi"><span>Offen</span><b>{eur(summe((x) => rechnungStatus(x, h) === 'offen'))}</b></div>
        <div className="kpi"><span>Überfällig</span><b>{eur(summe((x) => rechnungStatus(x, h) === 'überfällig'))}</b></div>
        <div className="kpi"><span>Eingegangen {jahr}</span><b>{eur(s.rechnungen.filter((x) => x.status === 'bezahlt' && x.bezahlt.startsWith(String(jahr))).reduce((a, x) => a + rechnungsBetraege(x.netto).brutto, 0))}</b></div>
      </div>
      {fehlend.length > 0 && <div className="card"><h2>Abschlüsse ohne Rechnung</h2>{fehlend.map((x) => <div key={x.o.id + x.seite} className="li" style={{ cursor: 'default' }}><div className="grow"><div className="t">{x.o.id} {x.o.titel} · {x.seite}</div><div className="small muted">{kontakt(s, x.cid)?.name} · 3 % netto von {eur(x.o.kaufvertrag?.preis || x.o.preis)}</div></div><Btn sm p onClick={() => anlegen(x)}>Rechnung erzeugen</Btn></div>)}</div>}
      <div className="card pad0 tscroll"><table className="t"><thead><tr><th>Nummer</th><th>Objekt</th><th>An</th><th className="right">Brutto</th><th className="right">fällig</th><th>Stand</th></tr></thead><tbody>
        {s.rechnungen.map((x) => { const st = rechnungStatus(x, h); return <tr key={x.id} className="click" onClick={() => go('rechnungen', x.id)}><td className="mono">{x.nr}</td><td>{x.objektId} · {x.seite}</td><td>{kontakt(s, x.an)?.name}</td><td className="right mono">{eur(rechnungsBetraege(x.netto).brutto, 2)}</td><td className="right mono">{new Date(x.faellig + 'T12:00').toLocaleDateString('de-DE')}</td><td><Tag c={FARBE[st]}>{st}{x.versendet && st !== 'bezahlt' ? ' · versendet' : ''}</Tag></td></tr>; })}
      </tbody></table></div>
    </div>
  );
}

function Rechnung({ r }) {
  const { s, upd, toast, go } = useStore();
  const h = heute();
  const o = objekt(s, r.objektId), c = kontakt(s, r.an);
  const b = rechnungsBetraege(r.netto);
  const preis = o?.kaufvertrag?.preis || o?.preis;
  const st = rechnungStatus(r, h);
  const senden = () => { upd((n) => neuerEntwurf(n, { auto: 'fristen', ref: `rechnung:${r.id}:${r.mahnung || 0}`, kanal: 'Mail', an: r.an, objektId: r.objektId, betreff: `${st === 'überfällig' ? 'Zahlungserinnerung: ' : ''}Rechnung ${r.nr}`, text: `Guten Tag ${c.name},\n\n${st === 'überfällig' ? 'sicher ist es nur untergegangen: Die Rechnung ist seit dem ' + new Date(r.faellig + 'T12:00').toLocaleDateString('de-DE') + ' fällig. ' : ''}anbei die Rechnung ${r.nr} über die Provision für ${o.titel} in Höhe von ${eur(b.brutto, 2)}.\n\nViele Grüße\nNele`, aktion: { art: 'rechnung', id: r.id } })); toast('Rechnung liegt als Entwurf unter „Freigaben“'); };
  return (
    <div className="page bmodus">
      <div className="row sp wrap noprint"><button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('rechnungen')}>‹ Rechnungen</button>
        <div className="row wrap"><Btn onClick={() => window.print()}>PDF</Btn>{st !== 'bezahlt' && <><Btn onClick={senden}>{st === 'überfällig' ? 'Erinnerung (Entwurf)' : 'Senden (Entwurf)'}</Btn><Btn p onClick={() => { upd((n) => { const x = n.rechnungen.find((y) => y.id === r.id); x.status = 'bezahlt'; x.bezahlt = h; }); toast('Zahlung verbucht'); }}>Zahlung eingegangen</Btn></>}</div></div>
      <div className="card rechnung">
        <div className="row sp" style={{ alignItems: 'flex-start' }}><div><div className="ck-logo">N</div><div className="small" style={{ marginTop: 8 }}>Nordic Immobilien GmbH<br />[Anschrift] · Kiel<br />USt-IdNr. [DE…]</div></div><div className="small right">Rechnung <b>{r.nr}</b><br />Datum {new Date(r.datum + 'T12:00').toLocaleDateString('de-DE')}<br />fällig {new Date(r.faellig + 'T12:00').toLocaleDateString('de-DE')}</div></div>
        <div style={{ margin: '18px 0' }}>{c?.name}<br />{c?.ort}</div>
        <table className="t doc"><thead><tr><th>Leistung</th><th className="right">Betrag</th></tr></thead><tbody>
          <tr><td>Maklerprovision ({r.seite}) für {o?.titel}, {o?.adresse}<br /><span className="small muted">3 % netto vom Kaufpreis {eur(preis)}, Halbteilung nach § 656c BGB</span></td><td className="right mono">{eur(b.netto, 2)}</td></tr>
          <tr><td className="right">zzgl. 19 % USt</td><td className="right mono">{eur(b.ust, 2)}</td></tr>
          <tr className="sum"><td className="right"><b>Gesamt</b></td><td className="right mono"><b>{eur(b.brutto, 2)}</b></td></tr>
        </tbody></table>
        <div className="small muted" style={{ marginTop: 14 }}>Bitte überweisen Sie den Betrag bis zum Fälligkeitsdatum auf das Konto der Nordic Immobilien GmbH (Bankverbindung im Echtbetrieb aus den Stammdaten).</div>
        {r.bezahlt && <div style={{ marginTop: 10 }}><Tag c="gruen">bezahlt am {new Date(r.bezahlt + 'T12:00').toLocaleDateString('de-DE')}</Tag></div>}
      </div>
    </div>
  );
}
