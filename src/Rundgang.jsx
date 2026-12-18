// P2 · Durchsicht über Weihnachten: Rundgang mit zehn Stationen und Feedback-Knopf auf jeder Seite.
// P3 · Ansicht wählen (Nele, Vollständig, Mitarbeiterin) und Schutz für gesperrte Seiten.
// Rückmeldungen liegen in einem eigenen Speicher, damit „Musterdaten zurücksetzen“ sie nicht löscht.
import { Component, useState, useSyncExternalStore } from 'react';
import { useStore } from './store.jsx';
import { Btn, Area } from './ui.jsx';
import { BEWERTUNGEN, normalisiere, setzeFeedback, feedbackVon, setzeAngesehen, stationenFuer, fortschritt, exportText, mailtoLink, anzahlRueckmeldungen, FEEDBACK_AN } from './lib/feedback.js';
import { ANSICHTEN, ansichtLabel, darf } from './lib/rollen.js';

const KEY = 'nordic-feedback-v1';
const hoerer = new Set();
let stand = null;
function lesen() {
  if (stand) return stand;
  try { stand = normalisiere(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { stand = normalisiere(null); }
  return stand;
}
function schreiben(fn) {
  stand = fn(lesen());
  try { localStorage.setItem(KEY, JSON.stringify(stand)); } catch { /* voll */ }
  hoerer.forEach((f) => f());
}
const abo = (f) => { hoerer.add(f); return () => hoerer.delete(f); };
export const useFeedback = () => [useSyncExternalStore(abo, lesen, lesen), schreiben];

export function RundgangKnopf({ onClick, offen }) {
  const [fb] = useFeedback();
  const n = anzahlRueckmeldungen(fb);
  return <button className={'rg-kopf' + (offen || fb.aktiv ? ' on' : '')} onClick={onClick} aria-expanded={offen}>☑ <span className="rg-lang">Rundgang &amp; Feedback</span><span className="rg-kurz">Rundgang</span>{n > 0 && <i>{n}</i>}</button>;
}

const kopieren = async (text, toast) => {
  try { await navigator.clipboard.writeText(text); toast('Text kopiert'); } catch { toast('Kopieren ging nicht. Bitte im Textfeld markieren und kopieren.'); }
};

export function RundgangPanel({ navIds, erlaubt, labels, onClose }) {
  const { s, go, toast } = useStore();
  const [fb, set] = useFeedback();
  const [exp, setExp] = useState(false);
  const stationen = stationenFuer(navIds, erlaubt);
  const f = fortschritt(stationen, fb.angesehen);
  const text = exp ? exportText(fb, { labels, stationen }) : '';
  const oeffnen = (st) => {
    const id = st.objekt ? (s.objects.find((o) => o.titelbild) || s.objects[0])?.id : undefined;
    if (st.objekt && !id) { toast('Kein Objekt in dieser Ansicht'); return; }
    go(st.seite, id);
    if (!fb.aktiv) set((x) => ({ ...x, aktiv: true }));
    if (window.matchMedia?.('(max-width: 760px)').matches) onClose();
  };
  const teilen = async () => {
    try { await navigator.share({ title: 'Rückmeldungen zum Maklerportal', text }); } catch { /* abgebrochen */ }
  };
  return (
    <div className="rg-ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="rg-panel" role="dialog" aria-label="Rundgang und Feedback">
        <div className="row sp"><div><b>Rundgang durch die Arbeitsversion</b><div className="tiny muted">Zehn Stationen, je ein, zwei Minuten. Auf jeder Seite unten links: „Feedback zu dieser Seite“.</div></div><Btn ghost sm onClick={onClose} aria-label="Schließen">✕</Btn></div>
        <div className="rg-wer">
          <span className="small">Wer klickt gerade?</span>
          {['Nele', 'Markus'].map((w) => <button key={w} className={'btn sm' + (fb.wer === w ? ' p' : '')} onClick={() => set((x) => ({ ...x, wer: w }))}>{w}</button>)}
          <input className="in sm" style={{ width: 110 }} placeholder="anderer Name" value={['Nele', 'Markus'].includes(fb.wer) ? '' : fb.wer} onChange={(e) => set((x) => ({ ...x, wer: e.target.value || 'Nele' }))} aria-label="Anderer Name" />
        </div>
        <div className="rg-balken" aria-label={`${f.fertig} von ${f.gesamt} angesehen`}><span style={{ width: f.prozent + '%' }} /></div>
        <div className="tiny muted">{f.fertig} von {f.gesamt} Stationen angesehen</div>
        <ol className="rg-liste">
          {stationen.map((st, i) => (
            <li key={st.id} className={(fb.angesehen[st.id] ? 'fertig ' : '') + (st.erreichbar ? '' : 'aus')}>
              <label className="rg-haken"><input type="checkbox" checked={!!fb.angesehen[st.id]} disabled={!st.erreichbar} onChange={(e) => set((x) => setzeAngesehen(x, st.id, e.target.checked))} aria-label={`${st.titel} angesehen`} /></label>
              <div className="grow">
                <div className="row sp"><b className="small">{i + 1}. {st.titel}</b>{st.erreichbar ? <button className="btn sm" onClick={() => oeffnen(st)}>Öffnen</button> : <span className="tiny muted">{st.vorhanden ? `in der Ansicht „${ansichtLabel(s.settings.ansicht)}“ ausgeblendet` : 'in dieser Version noch nicht da'}</span>}</div>
                <div className="small muted">{st.text}</div>
              </div>
            </li>
          ))}
        </ol>
        <div className="rg-export">
          <div className="row sp"><b className="small">Rückmeldungen ({anzahlRueckmeldungen(fb)})</b><button className="btn sm" onClick={() => setExp(!exp)}>{exp ? 'Text ausblenden' : 'Als Text zusammenstellen'}</button></div>
          {exp && <>
            <textarea className="in" rows={8} readOnly value={text} onFocus={(e) => e.target.select()} aria-label="Rückmeldungen als Text" />
            <div className="row wrap">
              <Btn sm p onClick={() => kopieren(text, toast)}>Kopieren</Btn>
              <a className="btn sm" href={mailtoLink(text)}>Mail-Entwurf öffnen</a>
              {typeof navigator !== 'undefined' && navigator.share && <Btn sm onClick={teilen}>Teilen</Btn>}
            </div>
            <div className="tiny muted">Der Mail-Entwurf öffnet dein Mailprogramm an {FEEDBACK_AN} (Platzhalter, Adresse bitte ersetzen). Gesendet wird erst, wenn du dort auf Senden drückst.</div>
          </>}
        </div>
        <div className="row sp">
          <label className="chk"><input type="checkbox" checked={fb.aktiv} onChange={(e) => set((x) => ({ ...x, aktiv: e.target.checked }))} />Feedback-Knopf auf jeder Seite zeigen</label>
        </div>
      </aside>
    </div>
  );
}

export function FeedbackKnopf({ seite, label }) {
  const { toast } = useStore();
  const [fb, set] = useFeedback();
  const [auf, setAuf] = useState(false);
  const alt = feedbackVon(fb, seite, fb.wer);
  const [entwurf, setEntwurf] = useState(null);
  if (!fb.aktiv) return null;
  const e = entwurf || { bewertung: alt?.bewertung || '', text: alt?.text || '' };
  const speichern = () => { set((x) => setzeFeedback(x, seite, x.wer, e)); setAuf(false); setEntwurf(null); toast(e.bewertung || e.text.trim() ? `Danke! Rückmeldung zu „${label}“ gespeichert` : 'Rückmeldung entfernt'); };
  return (
    <div className="rg-fb noprint">
      {auf && (
        <div className="rg-fb-box" role="dialog" aria-label={`Feedback zu ${label}`}>
          <div className="row sp"><b className="small">Feedback zu „{label}“</b><Btn ghost sm onClick={() => { setAuf(false); setEntwurf(null); }} aria-label="Schließen">✕</Btn></div>
          <div className="tiny muted">von {fb.wer}</div>
          <div className="row wrap" style={{ gap: 6 }}>
            {BEWERTUNGEN.map(([k, l, ic]) => <button key={k} className={'btn sm' + (e.bewertung === k ? ' p' : '')} onClick={() => setEntwurf({ ...e, bewertung: e.bewertung === k ? '' : k })}>{ic} {l}</button>)}
          </div>
          <Area rows={3} value={e.text} onChange={(v) => setEntwurf({ ...e, text: v })} placeholder="Was fehlt, was stört, was ist gut?" />
          <div className="row sp"><span className="tiny muted">wird nur hier im Browser gespeichert</span><Btn sm p onClick={speichern}>Speichern</Btn></div>
        </div>
      )}
      <button className={'rg-fb-knopf' + (alt ? ' hat' : '')} onClick={() => setAuf(!auf)} aria-expanded={auf}>✎ {alt ? 'Feedback gegeben' : 'Feedback zu dieser Seite'}</button>
    </div>
  );
}

// Ansicht wechseln: in Einstellungen, im Seitenmenü (Simulation) und im Anmeldedialog
export function AnsichtWahl({ kompakt, dunkel }) {
  const { s, upd, go, route, toast } = useStore();
  const a = s.settings.ansicht || 'nele';
  const wechseln = (v) => {
    upd((n) => { n.settings.ansicht = v; });
    if (!darf(route.page, v)) go('uebersicht');
    toast(`Ansicht: ${ansichtLabel(v)}`);
  };
  if (kompakt) return <select className={'in sm' + (dunkel ? ' rl-dunkel' : '')} value={a} onChange={(e) => wechseln(e.target.value)} aria-label="Ansicht (Simulation)">{ANSICHTEN.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>;
  return (
    <div className="col" style={{ gap: 8 }}>
      {ANSICHTEN.map(([k, l, t]) => <label key={k} className={'rl-wahl' + (a === k ? ' on' : '')}><input type="radio" name="ansicht" checked={a === k} onChange={() => wechseln(k)} /><div><b className="small">{l}</b><div className="tiny muted">{t}</div></div></label>)}
    </div>
  );
}

export function Gesperrt({ seite, label }) {
  const { s, upd } = useStore();
  return (
    <div className="page"><div className="card col" style={{ maxWidth: 560 }}>
      <h2 style={{ margin: 0 }}>{label || seite}: in dieser Ansicht ausgeblendet</h2>
      <p className="small muted" style={{ margin: 0 }}>Die Ansicht „{ansichtLabel(s.settings.ansicht)}“ zeigt diesen Bereich nicht. Im Echtbetrieb regeln das die Rechte des Kontos.</p>
      <div><Btn onClick={() => upd((n) => { n.settings.ansicht = 'voll'; })}>Zur vollständigen Ansicht wechseln (Simulation)</Btn></div>
    </div></div>
  );
}

// Fängt Fehler einer Seite ab (etwa wenn in der Mitarbeiterin-Ansicht ein Objekt fehlt), statt das ganze Portal zu leeren
export class SeitenSchutz extends Component {
  constructor(p) { super(p); this.state = { fehler: null }; }
  static getDerivedStateFromError(fehler) { return { fehler }; }
  render() {
    if (!this.state.fehler) return this.props.children;
    return <div className="page"><div className="card col" style={{ maxWidth: 560 }}><h2 style={{ margin: 0 }}>Diese Seite lässt sich gerade nicht anzeigen</h2><p className="small muted" style={{ margin: 0 }}>{this.props.ansicht === 'mitarbeiterin' ? 'In der Mitarbeiterin-Ansicht fehlen hier vermutlich Daten zu nicht zugewiesenen Objekten.' : 'Ein Fehler in der Arbeitsversion.'} Gern im Feedback vermerken.</p><div><Btn onClick={() => this.setState({ fehler: null })}>Erneut versuchen</Btn></div></div></div>;
  }
}
