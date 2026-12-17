import { useStore, kontakt, neuerEntwurf } from '../store.jsx';
import { Btn, PageHead, Tag, Select, Check } from '../ui.jsx';
import { heute } from '../seed.js';
import { rueckkehrBericht } from '../lib/runde6.js';

const fmt = (d) => new Date(d + 'T12:00').toLocaleDateString('de-DE');

// 12 · Urlaubs- und Vertretungsmodus: die Assistentin bereitet intern vor, nichts geht ohne Freigabe hinaus
export default function Vertretung() {
  const { s, upd, toast, go } = useStore();
  const v = s.settings.vertretung;
  const set = (k, w) => upd((n) => { n.settings.vertretung[k] = w; });
  const partner = s.contacts.filter((c) => c.typ === 'Partner' || c.typ === 'Kollege');
  const text = v.text.replace('{von}', fmt(v.von)).replace('{bis}', fmt(v.bis)).replace('{vertreter}', kontakt(s, v.vertreter)?.name || 'mein Büro unter +49 431 0000000');
  const b = rueckkehrBericht(s, v.von, v.bis);
  const verschieben = () => {
    let n0 = 0;
    upd((n) => { for (const e of b.termine.filter((x) => (x.teilnehmer || []).length)) for (const cid of e.teilnehmer) { neuerEntwurf(n, { auto: 'erinnerung', ref: `urlaub:${e.id}:${cid}`, kanal: 'WhatsApp', an: cid, objektId: e.objektId, betreff: 'Terminverschiebung', text: `Hallo ${kontakt(n, cid)?.name.split(' ')[0]}, leider muss ich unseren Termin am ${fmt(e.tag)} um ${e.start} Uhr verschieben. Passt Ihnen ein Termin nach dem ${fmt(v.bis)}? Viele Grüße, Nele` }); n0++; } });
    toast(n0 ? `${n0} Verschiebungen liegen als Entwurf unter „Freigaben“` : 'Keine Termine mit Teilnehmern im Zeitraum');
  };
  return (
    <div className="page">
      <PageHead title="Urlaub und Vertretung" sub="Während der Abwesenheit beantwortet die Assistentin Anfragen intern vor und sammelt alles. Nach außen geht weiter nichts ohne Freigabe; die Abwesenheitsnotiz wird beim Einschalten einmal freigegeben." />
      <div className="g2">
        <div className="card col">
          <div className="row sp"><h2 style={{ margin: 0 }}>Abwesenheit</h2>{v.aktiv ? <Tag c="gelb">aktiv</Tag> : <Tag>aus</Tag>}</div>
          <div className="fgrid">
            <label className="ffeld"><span className="small muted">von</span><input className="in" type="date" value={v.von} onChange={(e) => set('von', e.target.value)} /></label>
            <label className="ffeld"><span className="small muted">bis</span><input className="in" type="date" value={v.bis} onChange={(e) => set('bis', e.target.value)} /></label>
          </div>
          <label className="ffeld"><span className="small muted">Vertretung für Dringendes</span><Select value={v.vertreter} onChange={(w) => set('vertreter', w)} options={[['', 'Büro-Telefon'], ...partner.map((c) => [c.id, c.name])]} /></label>
          <label className="ffeld"><span className="small muted">Abwesenheitsnotiz ({'{von}'}, {'{bis}'}, {'{vertreter}'} werden ersetzt)</span><textarea className="in" rows={3} value={v.text} onChange={(e) => set('text', e.target.value)} /></label>
          <div className="note small">{text}</div>
          <Check checked={v.aktiv} onChange={(w) => { set('aktiv', w); if (w) toast('Vertretungsmodus an: Anfragen bekommen einen vorbereiteten Hinweis, Termine im Zeitraum werden markiert'); }}>Vertretungsmodus einschalten</Check>
          <Btn onClick={verschieben} disabled={!b.termine.length}>Termine im Zeitraum verschieben ({b.termine.length}, als Entwürfe)</Btn>
        </div>
        <div className="card col">
          <h2 style={{ margin: 0 }}>Zusammenfassung zur Rückkehr</h2>
          <div className="small muted">Stand jetzt; nach dem Urlaub steht hier, was in der Zeit passiert ist.</div>
          <div className="g2">
            <div className="kpi click" onClick={() => go('kommunikation')}><span>Warten auf Antwort</span><b>{b.neu.length}</b></div>
            <div className="kpi click" onClick={() => go('freigaben')}><span>Entwürfe zur Freigabe</span><b>{b.entw.length}</b></div>
            <div className="kpi click" onClick={() => go('kalender')}><span>Termine im Zeitraum</span><b>{b.termine.length}</b></div>
            <div className="kpi click" onClick={() => go('abschluss')}><span>Fristen im Zeitraum</span><b>{b.fristen.length}</b></div>
          </div>
          {b.fristen.map((f) => <div key={f.o.id + f.id} className="small">⚠ {fmt(f.datum)} · {f.titel} ({f.o.id})</div>)}
          {b.termine.map((e) => <div key={e.id} className="small">{fmt(e.tag)} {e.start} · {e.titel}</div>)}
        </div>
      </div>
    </div>
  );
}
