import { useEffect, useState } from 'react';
import { useStore, uid, jetzt, kontakt } from '../store.jsx';
import { Btn, PageHead, Tag, Select, eur, num } from '../ui.jsx';
import { heute } from '../seed.js';
import { TYPEN, STATUS, kanalVon, antwortUhr, antwortFrist, spanneText, simulierteAnfrage, rueckrufAufgabe, wirksam as wirksamLib, bewertungAusAnfrage, kontaktAusAnfrage } from '../lib/anfragen.js';

// Minütlich neu zeichnen, damit die Antwortuhr läuft.
export function useMinutenTakt() {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 60000); return () => clearInterval(i); }, []);
  return t;
}

// Status mit Blick auf die Rückruf-Aufgabe: ist sie erledigt, gilt die Anfrage als beantwortet.
export const wirksam = (s, a) => wirksamLib(a, s.tasks);

export function UhrChip({ uhr }) {
  return <span className={'lead-uhr ' + uhr.stufe}>{uhr.stufe === 'rot' ? '⚑ ' : '◷ '}{uhr.text}</span>;
}

const zeitText = (iso) => new Date(iso).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

// Kernstrecke Schritte 3 bis 5: Website-Anfragen annehmen, zurückrufen, in Wertermittlung und PropStack übernehmen.
export default function Anfragen() {
  const { s, upd, go, route, toast, log } = useStore();
  const takt = useMinutenTakt();
  const [filter, setFilter] = useState('offen');
  const alle = (s.anfragen || []).map((a) => wirksam(s, a));
  const rang = (a) => (a.status === 'neu' ? antwortFrist(a.zeitpunkt).getTime() : Infinity);
  const liste = alle.filter((a) => (filter === 'offen' ? !['Auftrag', 'kein Auftrag'].includes(a.status) : filter === 'neu' ? a.status === 'neu' : true))
    .sort((a, b) => rang(a) - rang(b) || b.zeitpunkt.localeCompare(a.zeitpunkt));
  const sel = alle.find((a) => a.id === route.id) || null;
  const neu = alle.filter((a) => a.status === 'neu');
  const ueber = neu.filter((a) => antwortUhr(a, takt).stufe === 'rot');

  const simulieren = () => {
    const a = simulierteAnfrage((s.anfragen || []).length);
    const tid = 'tw-' + a.id;
    upd((n) => {
      n.anfragen ||= [];
      n.anfragen.unshift({ ...a, aufgabeId: tid });
      n.tasks.unshift(rueckrufAufgabe(a, tid, jetzt()));
      n.aktivitaeten.unshift({ t: jetzt(), text: `Website-Anfrage (Simulation): ${a.name}, ${a.art} ${a.ort} über ${a.quelle.kanal}`, ref: ['anfragen', a.id] });
    });
    toast(`Neue Bewertungsanfrage von ${a.name}; Rückruf-Aufgabe angelegt`, { label: 'Öffnen', fn: () => go('anfragen', a.id) });
  };

  return (
    <div className="page">
      <PageHead title="Website-Anfragen" sub="Online-Bewertung, Suchauftrag, Terminwunsch, Kontaktformular und Finanzierungsrechner. Versprechen auf der Website: Rückruf innerhalb eines Werktags.">
        <Btn p onClick={simulieren}>Neue Website-Anfrage simulieren</Btn>
      </PageHead>
      <div className="g3">
        <div className="card kpi"><span>Neu, noch nicht angerufen</span><b>{neu.length}</b></div>
        <div className="card kpi"><span>Antwortversprechen überschritten</span><b style={{ color: ueber.length ? 'var(--rot)' : undefined }}>{ueber.length}</b></div>
        <div className="card kpi click" onClick={() => go('erfolg')}><span>Aufträge aus Anfragen</span><b>{alle.filter((a) => a.status === 'Auftrag').length}</b><span>Auswertung im Erfolgs-Cockpit ›</span></div>
      </div>
      <div className={'split' + (sel ? ' sel' : '')} style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 380px) 1fr', gap: 16, alignItems: 'start' }}>
        <div className="col">
          <Select value={filter} onChange={setFilter} options={[['offen', 'Offene Anfragen'], ['neu', 'Nur neue'], ['alle', 'Alle Anfragen']]} aria-label="Filter" />
          <div className="card pad0 list">
            {liste.map((a) => { const uhr = antwortUhr(a, takt); return (
              <div key={a.id} className={'li' + (sel?.id === a.id ? ' on' : '') + (uhr.stufe === 'rot' ? ' lead-rot' : '')} onClick={() => go('anfragen', a.id)}>
                <div className="grow">
                  <div className="t">{a.name}</div>
                  <div className="small muted">{TYPEN[a.typ]}{a.art ? ` · ${a.art} ${a.ort}` : a.ort ? ` · ${a.ort}` : ''} · {kanalVon(a.quelle)}</div>
                  {a.status === 'neu' ? <UhrChip uhr={uhr} /> : <span className="tiny muted">{a.status} · {zeitText(a.zeitpunkt)}</span>}
                </div>
                {a.simuliert && <Tag c="grau">Simulation</Tag>}
              </div>); })}
            {!liste.length && <div className="empty">Keine Anfragen</div>}
          </div>
        </div>
        <div className="split-d"><button className="mback" onClick={() => go('anfragen')}>‹ Alle Anfragen</button>{sel ? <Detail key={sel.id} a={sel} takt={takt} log={log} /> : <div className="card empty">Anfrage wählen</div>}</div>
      </div>
    </div>
  );
}

function Detail({ a, takt, log }) {
  const { s, upd, go, toast } = useStore();
  const uhr = antwortUhr(a, takt);
  const roh = (n) => n.anfragen.find((x) => x.id === a.id);
  const k = a.kontaktId && kontakt(s, a.kontaktId);
  const setStatus = (st) => upd((n) => {
    const x = roh(n); x.status = st;
    if (st !== 'neu' && !x.angerufen) x.angerufen = new Date().toISOString();
    if (st === 'Auftrag' && !x.auftragAm) x.auftragAm = heute();
    if (st === 'Termin vereinbart' && !x.terminAm) x.terminAm = heute();
    const t = x.aufgabeId && n.tasks.find((y) => y.id === x.aufgabeId);
    if (t && st !== 'neu' && !t.erledigt) { t.erledigt = true; t.log.unshift({ t: jetzt(), who: 'Nele', text: 'Erledigt über die Anfrage (' + st + ')' }); }
  });
  const inWert = () => {
    if (!s.bewertungen[a.id]) {
      upd((n) => { n.bewertungen[a.id] = bewertungAusAnfrage(a, n.markt); roh(n).bewertungId = a.id; });
      log(`Wertermittlung aus Website-Anfrage ${a.name} angelegt`, ['wertermittlung', a.id]);
      toast('Wertermittlung mit den Angaben aus der Anfrage vorbefüllt');
    }
    go('wertermittlung', a.id);
  };
  const inPropstack = () => {
    const id = uid('c');
    upd((n) => {
      n.contacts.unshift(kontaktAusAnfrage(a, id, heute()));
      roh(n).kontaktId = id;
      const t = a.aufgabeId && n.tasks.find((y) => y.id === a.aufgabeId); if (t) t.contactId = id;
      n.aktivitaeten.unshift({ t: jetzt(), text: `Kontakt ${a.name} in PropStack angelegt (Simulation)`, ref: ['kontakte', id] });
    });
    toast(`${a.name} in PropStack angelegt (Simulation), Einwilligung mit Datum gespeichert`, { label: 'Kontakt öffnen', fn: () => go('kontakte', id) });
  };
  const zeile = (l, v) => v != null && v !== '' && <div className="lead-z"><span>{l}</span><b>{v}</b></div>;
  return (
    <div className="card col">
      <div className="row sp wrap">
        <div><h2 style={{ margin: 0 }}>{a.name}</h2><div className="small muted">{TYPEN[a.typ]} vom {zeitText(a.zeitpunkt)}{a.simuliert ? ' · Simulation' : ''}</div></div>
        <Select value={a.status} onChange={setStatus} options={STATUS} aria-label="Status" style={{ width: 190 }} />
      </div>
      {a.status === 'neu' && <div className={'lead-frist ' + uhr.stufe}><UhrChip uhr={uhr} /><span className="small">Rückruf bis {zeitText(antwortFrist(a.zeitpunkt).toISOString())}</span>{a.tel && <a className="btn sm p" href={'tel:' + a.tel.replace(/\s/g, '')}>Anrufen</a>}<Btn sm onClick={() => setStatus('angerufen')}>Angerufen</Btn></div>}
      <div className="g2">
        <div>
          <div className="small muted" style={{ marginBottom: 4 }}>Objekt laut Anfrage</div>
          {zeile('Art', a.art)}{zeile('Ort', [a.plz, a.ort].filter(Boolean).join(' '))}{zeile('Wohnfläche', a.wfl && num(a.wfl) + ' m²')}{zeile('Grundstück', a.gfl && num(a.gfl) + ' m²')}{zeile('Zimmer', a.zi)}{zeile('Baujahr', a.bj)}{zeile('Zustand', a.zust)}
          {zeile('Merkmale', (a.merkmale || []).join(', '))}{zeile('Kaufpreis (Rechner)', a.kaufpreis && eur(a.kaufpreis))}{zeile('Eigenkapital (Rechner)', a.eigenkapital && eur(a.eigenkapital))}
          {a.spanneVon && <div className="lead-spanne">Online-Spanne auf der Website: <b>{spanneText(a)}</b></div>}
        </div>
        <div>
          <div className="small muted" style={{ marginBottom: 4 }}>Kontakt und Herkunft</div>
          {zeile('Telefon', a.tel)}{zeile('E-Mail', a.email)}{zeile('Newsletter', a.newsletter ? 'ja, gewünscht' : 'nein')}
          {zeile('Kanal', kanalVon(a.quelle))}{zeile('utm_source', a.quelle?.utm_source)}{zeile('utm_medium', a.quelle?.utm_medium)}{zeile('utm_campaign', a.quelle?.utm_campaign)}
          {zeile('Termin', a.terminAm && new Date(a.terminAm + 'T12:00').toLocaleDateString('de-DE'))}{zeile('Auftrag seit', a.auftragAm && new Date(a.auftragAm + 'T12:00').toLocaleDateString('de-DE'))}
        </div>
      </div>
      <div className="row wrap">
        {a.typ === 'website-bewertung' && <Btn p onClick={inWert}>{s.bewertungen[a.id] ? 'Wertermittlung öffnen' : 'In Wertermittlung übernehmen'}</Btn>}
        {k ? <Btn onClick={() => go('kontakte', k.id)}>Kontakt öffnen: {k.name}</Btn> : <Btn onClick={inPropstack}>Kontakt in PropStack anlegen (Simulation)</Btn>}
        {a.aufgabeId && s.tasks.some((t) => t.id === a.aufgabeId) && <Btn ghost onClick={() => go('aufgaben', a.aufgabeId)}>Rückruf-Aufgabe</Btn>}
        {a.objektId && <Btn ghost onClick={() => go('objekte', a.objektId)}>Objekt {a.objektId}</Btn>}
      </div>
      {!k && <div className="tiny muted">Beim Anlegen wird die Einwilligung gespeichert: Zweck Bewertung{a.newsletter ? ' und Newsletter' : ' (Newsletter nicht gewünscht)'}, Quelle Website, Datum heute. Im Echtbetrieb schreibt das Portal den Kontakt über die PropStack-Schnittstelle.</div>}
    </div>
  );
}
