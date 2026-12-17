import { useStore, uid, jetzt, neuerEntwurf } from '../store.jsx';
import { Btn, PageHead, Tag } from '../ui.jsx';
import { heute } from '../seed.js';
import { akquiseRadar, anlaesse, vorname } from '../lib/extras.js';

// 9 · Akquise-Radar: Kontakte, die jetzt verkaufen könnten, mit nachvollziehbaren Gründen
export default function Radar() {
  const { s, upd, toast, go, log } = useStore();
  const h = heute();
  const liste = akquiseRadar(s, h);
  const an = anlaesse(s, h, 30);
  const aufgabe = (r) => {
    upd((n) => { n.tasks.unshift({ id: uid('t'), titel: `${r.c.name} anrufen (Akquise-Radar)`, typ: 'allgemein', faellig: h, objektId: null, contactId: r.c.id, vorgangId: null, quelle: 'Akquise-Radar', erledigt: false, ki: '', schritte: r.gruende.map((g) => ({ l: g, d: false })).concat([{ l: 'Gesprächsergebnis notieren', d: false }]), log: [{ t: jetzt(), who: 'Assistentin', text: 'Aus dem Akquise-Radar' }] }); });
    log(`Akquise: ${r.c.name} als Aufgabe`, ['kontakte', r.c.id]); toast('Aufgabe angelegt');
  };
  const nachricht = (r) => {
    upd((n) => neuerEntwurf(n, { auto: 'anlaesse', ref: `radar:${r.c.id}:${h}`, kanal: 'Mail', an: r.c.id, objektId: null, betreff: 'Kurzes Update zum Immobilienmarkt', text: `Guten Tag ${r.c.name},\n\nwir hatten vor einiger Zeit über Ihre Immobilie gesprochen. Der Markt in ${r.c.ort || 'der Region'} hat sich seitdem bewegt; gern ordne ich Ihnen unverbindlich ein, wo Ihr Haus heute steht.\n\nPasst Ihnen ein kurzes Telefonat in den nächsten Tagen?\n\nViele Grüße\nNele` }));
    toast('Nachricht liegt als Entwurf unter „Freigaben“');
  };
  return (
    <div className="page">
      <PageHead title="Akquise-Radar" sub="Wer könnte jetzt verkaufen? Aus alten Bewertungsanfragen, vereinbarten Wiedervorlagen, Lebensereignissen und Kaufjahren. Kontakte, die Werbung abgelehnt haben, bekommen keinen Entwurf." />
      <div className="card pad0 list">
        {liste.map((r) => <div key={r.c.id} className="li" style={{ alignItems: 'flex-start', cursor: 'default' }}>
          <div className="rscore" style={{ '--p': r.punkte }}>{r.punkte}</div>
          <div className="grow"><div className="t click" onClick={() => go('kontakte', r.c.id)}>{r.c.name} <span className="small muted">· {r.c.typ} · {r.c.ort}</span></div>
            <ul className="small" style={{ margin: '4px 0 0', paddingLeft: 18 }}>{r.gruende.map((g, i) => <li key={i}>{g}</li>)}</ul></div>
          <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}><Btn sm onClick={() => aufgabe(r)}>Anruf als Aufgabe</Btn>{r.c.werbung !== false && <Btn sm ghost onClick={() => nachricht(r)}>Nachricht (Entwurf)</Btn>}</div>
        </div>)}
        {!liste.length && <div className="empty">Gerade keine Hinweise</div>}
      </div>
      <div className="card"><h2>Anlässe in den nächsten 30 Tagen</h2>
        {an.length ? an.map((a, i) => <div key={i} className="li" onClick={() => go('kontakte', a.c.id)}><Tag c={a.art === 'Geburtstag' ? '' : 'gruen'}>{a.art}</Tag><div className="grow"><div className="t">{a.c.name}</div><div className="small muted">{a.o ? `${a.jahre} Jahr(e) seit Kauf ${a.o.titel}` : vorname(a.c.name)}</div></div><span className="small mono">{a.tage === 0 ? 'heute' : `in ${a.tage} T.`}</span></div>) : <div className="small muted">Keine Anlässe.</div>}
        <div className="tiny muted" style={{ marginTop: 6 }}>Die Glückwünsche bereitet die Automation „Geburtstage und Kauf-Jubiläen“ als Entwurf vor.</div>
      </div>
    </div>
  );
}
