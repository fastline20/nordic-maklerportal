import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import { modus, uebersteuern, kopfText } from './lib/besichtigungsmodus.js';

const uhr = (iso) => iso?.slice(11, 16);

// Anzeige im Kopf: schaltet sich über Kalendertermine vom Typ Besichtigung an und aus, von Hand übersteuerbar
export function BesichtigungsKopf() {
  const { s, upd, toast, go } = useStore();
  const [jetzt, setJetzt] = useState(() => new Date());
  const [auf, setAuf] = useState(false);
  useEffect(() => { const t = setInterval(() => setJetzt(new Date()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!auf) return; const f = (e) => { if (!e.target.closest?.('.km-bm-w')) setAuf(false); }; addEventListener('mousedown', f); return () => removeEventListener('mousedown', f); }, [auf]);
  const m = modus(s.events, jetzt, s.settings.besichtigungsmodus);
  const vertreter = s.settings.vertretung?.vertreter || '';
  const setz = (wert) => {
    upd((n) => { n.settings.besichtigungsmodus = wert ? uebersteuern(n.events, new Date(), wert) : null; n.aktivitaeten.unshift({ t: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), text: `Besichtigungsmodus ${wert ? 'von Hand ' + wert : 'wieder automatisch über den Kalender'}` }); });
    toast(wert === 'an' ? 'Besichtigungsmodus an: Anrufe gehen an Mailbox oder Vertretung (Simulation)' : wert === 'aus' ? 'Besichtigungsmodus aus: Anrufe kommen durch' : 'Besichtigungsmodus folgt wieder dem Kalender');
    setAuf(false);
  };
  return (
    <span className="km-bm-w">
      <button className={'demo km-bm' + (m.an ? ' an' : '')} onClick={() => setAuf(!auf)} aria-expanded={auf} title={kopfText(m, vertreter)}>
        <span className="km-bm-ic" aria-hidden>{m.an ? '◉' : '○'}</span><span className="km-bm-t">{m.an ? kopfText(m, vertreter) : 'Besichtigungsmodus aus'}</span>
      </button>
      {auf && <div className="km-bm-pop" role="dialog" aria-label="Besichtigungsmodus">
        <b>Besichtigungsmodus</b>
        <div className="small">{m.an ? `An${m.event ? ` während „${m.event.titel}“` : ''}${m.bis ? ` bis ${uhr(m.bis)} Uhr` : ''}.` : 'Aus.'} {m.quelle === 'manuell' ? 'Von Hand gesetzt.' : 'Folgt dem Kalender.'}</div>
        {!m.an && m.naechste && <div className="tiny muted">Nächste Besichtigung: {new Date(m.naechste.tag + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })} {m.naechste.start} Uhr, dann schaltet er sich selbst an.</div>}
        <div className="tiny muted">Während einer Besichtigung gehen Anrufe an {vertreter ? `die Vertretung (${vertreter})` : 'die Mailbox'}; Nele bekommt danach eine Liste der Anrufe. Im Prototyp simuliert, im Echtbetrieb über das Cloud-Telefon.</div>
        <div className="row wrap" style={{ gap: 6 }}>
          <button className="btn sm" onClick={() => setz('an')}>Jetzt an</button>
          <button className="btn sm" onClick={() => setz('aus')}>Jetzt aus</button>
          <button className="btn sm" disabled={!s.settings.besichtigungsmodus} onClick={() => setz(null)}>Automatisch (Kalender)</button>
          <button className="btn sm ghost" onClick={() => { setAuf(false); go('kalender'); }}>Kalender</button>
        </div>
      </div>}
    </span>
  );
}
