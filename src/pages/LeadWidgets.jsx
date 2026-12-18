import { useStore } from '../store.jsx';
import { Btn, Tag, eur } from '../ui.jsx';
import { heute } from '../seed.js';
import { zielStand } from '../lib/ziele.js';
import { antwortUhr, antwortFrist, TYPEN, kanalVon } from '../lib/anfragen.js';
import { useMinutenTakt, wirksam, UhrChip } from './Anfragen.jsx';

// Kompakte Kachel für die Übersicht: Ziel-Zähler und Provisionsprognose (P20).
export function ZielWidget() {
  const { s, go } = useStore();
  const z = zielStand(s, heute());
  return (
    <div className="card wdg">
      <div className="wdg-h"><div><h2>Jahresziel {z.jahr}</h2><div className="tiny muted">Verkäufe und Provision, Prognose gewichtet nach Phase</div></div><Btn sm ghost onClick={() => go('pipeline')}>Details</Btn></div>
      <div className="ziel-zaehler"><b>{z.verkauft}</b><span>von {z.ziel.verkaeufe} verkauft</span></div>
      <div className="zielbar" role="img" aria-label={`${Math.round(z.anteilProvision * 100)} % des Provisionsziels beurkundet`}><span style={{ width: z.anteilProvision * 100 + '%' }} /><em style={{ left: z.anteilProvision * 100 + '%', width: Math.max(0, z.anteilHochrechnung - z.anteilProvision) * 100 + '%' }} /></div>
      <div className="row sp small" style={{ marginTop: 6 }}><span><b>{eur(z.provIst)}</b> beurkundet</span><span className="muted">Ziel {eur(z.ziel.provision)}</span></div>
      <div className="small" style={{ marginTop: 4 }}>Pipeline gewichtet <b>{eur(z.gewichtet)}</b> · Hochrechnung {eur(z.hochrechnung)}</div>
    </div>
  );
}

// Neue Website-Anfragen mit Antwortuhr; überschrittene rot und oben.
export function AnfragenWidget() {
  const { s, go } = useStore();
  const takt = useMinutenTakt();
  const neu = (s.anfragen || []).map((a) => wirksam(s, a)).filter((a) => a.status === 'neu').sort((a, b) => antwortFrist(a.zeitpunkt) - antwortFrist(b.zeitpunkt));
  return (
    <div className="card wdg pad0">
      <div className="wdg-h"><div><h2>Neue Anfragen</h2><div className="tiny muted">Rückruf innerhalb eines Werktags</div></div><Btn sm ghost onClick={() => go('anfragen')}>Alle</Btn></div>
      <div className="list">
        {neu.slice(0, 5).map((a) => { const uhr = antwortUhr(a, takt); return (
          <div key={a.id} className={'li' + (uhr.stufe === 'rot' ? ' lead-rot' : '')} onClick={() => go('anfragen', a.id)}>
            <div className="grow"><div className="t">{a.name}</div><div className="small muted">{TYPEN[a.typ]}{a.ort ? ' · ' + a.ort : ''}</div><UhrChip uhr={uhr} /></div>
            <Tag c="grau">{kanalVon(a.quelle)}</Tag>
          </div>); })}
        {!neu.length && <div className="empty">Alle Anfragen beantwortet</div>}
      </div>
    </div>
  );
}
