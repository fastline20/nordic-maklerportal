import { useState } from 'react';
import { useStore, objekt, uid, jetzt } from '../store.jsx';
import { Btn, Seg, Tag, PageHead, Modal, Field, Input, eur, tagLabel } from '../ui.jsx';
import { heute, addTage } from '../seed.js';

const PHASEN_AUFGABEN = [
  ['Bewertungstermin vereinbaren', 'Grundbuchauszug anfordern', 'Maklervertrag senden'],
  ['Bauunterlagen beim Bauamt', 'Energieausweis prüfen', 'Fotos und Grundrisse beauftragen'],
  ['Exposé erstellen und freigeben', 'Portale veröffentlichen', 'Suchkunden anschreiben'],
  ['Sammelbesichtigung planen', 'Rückmeldungen einholen'],
  ['Finanzierungsnachweis prüfen', 'Reservierung bestätigen'],
  ['Notardaten übermitteln', 'Kaufvertragsentwurf prüfen', 'Notartermin bestätigen'],
  ['Übergabeprotokoll', 'Rechnung Provision', 'Bewertung erbitten']
];

export default function Vorgaenge() {
  const { s, upd, go, route, toast, log } = useStore();
  const [ansicht, setAnsicht] = useState('kanban');
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const sel = s.deals.find((d) => d.id === route.id);
  const verschieben = (id, phase) => {
    const d = s.deals.find((x) => x.id === id); if (!d || d.phase === phase) return;
    const neu = PHASEN_AUFGABEN[phase] || [];
    upd((n) => {
      const x = n.deals.find((y) => y.id === id); x.phase = phase;
      if (phase > d.phase) neu.forEach((t, i) => { if (!n.tasks.some((k) => k.vorgangId === id && k.titel.startsWith(t))) n.tasks.unshift({ id: uid('t'), titel: `${t} ${d.objektId}`, typ: /anfordern|bauamt|senden|übermitteln/i.test(t) ? 'mail' : /termin|einholen/i.test(t) ? 'call' : 'allgemein', faellig: addTage(heute(), i + 1), objektId: d.objektId, vorgangId: id, quelle: 'Vorgang', erledigt: false, ki: '', schritte: [{ l: t, d: false }], log: [{ t: jetzt(), who: 'Automatik', text: 'Angelegt: Phase ' + s.phasen[phase] }] }); });
    });
    log(`${d.titel}: Phase ${s.phasen[d.phase]} → ${s.phasen[phase]}`, ['vorgaenge', id]);
    toast(phase > d.phase ? `Phase „${s.phasen[phase]}“: ${neu.length} Aufgaben angelegt` : 'Phase zurückgesetzt');
  };
  const min = Math.min(...s.deals.map((d) => +new Date(d.start))); const max = Math.max(...s.deals.map((d) => +new Date(d.ziel)));
  const x = (iso) => ((+new Date(iso) - min) / (max - min)) * 100;
  return (
    <div className="page">
      <PageHead title="Vorgänge" sub="Jeder Verkauf als Vorgang mit sieben Phasen. Wer eine Karte verschiebt, bekommt die Aufgaben der neuen Phase automatisch.">
        <Seg value={ansicht} onChange={setAnsicht} options={[['kanban', 'Phasen'], ['zeit', 'Zeitstrahl']]} />
      </PageHead>
      {ansicht === 'kanban' ? (
        <div className="kanban">
          {s.phasen.map((p, i) => (
            <div key={p} className={'kcol' + (over === i ? ' drop' : '')} onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragLeave={() => setOver(null)} onDrop={() => { verschieben(drag, i); setDrag(null); setOver(null); }}>
              <div className="row sp"><b className="small">{i + 1}. {p}</b><span className="small muted">{s.deals.filter((d) => d.phase === i).length}</span></div>
              {s.deals.filter((d) => d.phase === i).map((d) => { const o = objekt(s, d.objektId); const offen = s.tasks.filter((t) => t.vorgangId === d.id && !t.erledigt).length; return (
                <div key={d.id} className="kcard" draggable onDragStart={() => setDrag(d.id)} onClick={() => go('vorgaenge', d.id)}>
                  <b className="small">{d.titel}</b>
                  <div className="tiny muted">{d.objektId} · {o?.preis ? eur(o.preis) : 'Preis offen'}</div>
                  <div className="row tiny" style={{ marginTop: 4, gap: 4 }}><Tag c="grau">{offen} offen</Tag>{(o?.deps || []).some((x) => x.status !== 'erfüllt') && <Tag c="gelb">Bedingung</Tag>}</div>
                </div>); })}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          {s.deals.map((d) => (
            <div key={d.id} className="row" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)', cursor: 'pointer' }} onClick={() => go('vorgaenge', d.id)}>
              <div style={{ width: 220 }}><b className="small">{d.titel}</b><div className="tiny muted">{s.phasen[d.phase]}</div></div>
              <div className="grow" style={{ position: 'relative', height: 24, background: '#f3f5f5', borderRadius: 6 }}>
                <div style={{ position: 'absolute', left: x(d.start) + '%', width: x(d.ziel) - x(d.start) + '%', top: 4, bottom: 4, background: '#E6F4F5', borderRadius: 4 }} />
                <div style={{ position: 'absolute', left: x(d.start) + '%', width: (x(d.ziel) - x(d.start)) * ((d.phase + 1) / 7) + '%', top: 4, bottom: 4, background: '#008FA3', borderRadius: 4 }} />
                <div style={{ position: 'absolute', left: x(heute()) + '%', top: 0, bottom: 0, width: 2, background: '#B3261E' }} title="heute" />
              </div>
              <div className="tiny muted" style={{ width: 90, textAlign: 'right' }}>Ziel {tagLabel(d.ziel)}</div>
            </div>
          ))}
          <p className="tiny muted">Hellblau: geplante Dauer bis zum Ziel. Dunkel: erreichte Phase. Rote Linie: heute.</p>
        </div>
      )}
      {sel && <VorgangDetail d={sel} onClose={() => go('vorgaenge')} verschieben={verschieben} />}
    </div>
  );
}

function VorgangDetail({ d, onClose, verschieben }) {
  const { s, upd, go } = useStore();
  const tasks = s.tasks.filter((t) => t.vorgangId === d.id);
  return (
    <Modal title={d.titel} onClose={onClose} wide footer={<><Btn disabled={d.phase === 0} onClick={() => verschieben(d.id, d.phase - 1)}>‹ Phase zurück</Btn><Btn p disabled={d.phase === 6} onClick={() => verschieben(d.id, d.phase + 1)}>Nächste Phase ›</Btn></>}>
      <div className="row wrap">{s.phasen.map((p, i) => <Tag key={p} c={i < d.phase ? 'gruen' : i === d.phase ? 'dark' : 'grau'}>{i + 1}. {p}</Tag>)}</div>
      <div className="row wrap"><Btn sm onClick={() => go('objekte', d.objektId)}>⌂ {d.objektId}</Btn><Field label="Zieltermin"><Input type="date" value={d.ziel} onChange={(v) => upd((n) => { n.deals.find((x) => x.id === d.id).ziel = v; })} /></Field></div>
      <h3>Aufgaben</h3>
      {tasks.map((t) => <div key={t.id} className="row" style={{ cursor: 'pointer' }} onClick={() => go('aufgaben', t.id)}>{t.erledigt ? '✓' : '○'} {t.titel} <span className="small muted">{t.faellig}</span></div>)}
      {!tasks.length && <div className="muted small">Keine Aufgaben.</div>}
      <h3>Als Nächstes in Phase „{s.phasen[Math.min(6, d.phase + 1)]}“</h3>
      <div className="small muted">{(PHASEN_AUFGABEN[Math.min(6, d.phase + 1)] || []).join(' · ')}</div>
    </Modal>
  );
}
