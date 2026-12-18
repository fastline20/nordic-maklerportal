import { useEffect, useMemo, useState } from 'react';
import { useStore, kontakt, uid, jetzt } from '../store.jsx';
import { Btn, PageHead, Tag, eur, num, tagLabel, Modal, Check, Area } from '../ui.jsx';
import { heute, addTage } from '../seed.js';
import { alleFristen } from '../lib/extras.js';
import { ZielWidget, AnfragenWidget } from './LeadWidgets.jsx';
import { provisionsPrognose, freieFenster, wartetAufAntwort, offeneTreffer, objektHinweise, aussenTermine, wetterBewertung, CHANCE } from '../lib/dashboard.js';

// Widgets der Übersicht: Schlüssel, Titel, kurze Beschreibung für „Anpassen“.
const WIDGETS = [
  ['heute', 'Heute, Aufgaben, Posteingang', 'Termine des Tages, fällige Aufgaben und ungelesene Nachrichten'],
  ['freigaben', 'Zur Freigabe', 'Entwürfe der Automationen, die auf Ihr Ja warten'],
  ['fristen', 'Fristen', 'Reservierung, Finanzierung, Notar und Übergabe; dringende zuerst'],
  ['woche', 'Diese Woche', 'Die nächsten sieben Tage auf einen Blick'],
  ['wetter', 'Wetter für Außentermine', 'Vorhersage des Deutschen Wetterdienstes zu Besichtigungen, Bewertungen und Shootings'],
  ['fenster', 'Freie Zeitfenster', 'Lücken im Kalender für Besichtigungen, zum Kopieren in eine Nachricht'],
  ['antwort', 'Wartet auf Antwort', 'Gespräche, in denen der Kunde zuletzt geschrieben hat'],
  ['anfragen', 'Neue Anfragen', 'Website-Anfragen mit Antwortuhr: Rückruf innerhalb eines Werktags'],
  ['ziel', 'Jahresziel und Prognose', 'Verkauft dieses Jahr, Provision beurkundet und gewichtete Pipeline'],
  ['provision', 'Provisions-Prognose', 'Erwartete Provision je Objekt, gewichtet nach Phase'],
  ['treffer', 'Suchkunden-Treffer', 'Passende Objekte, die noch nicht angeboten wurden'],
  ['hinweise', 'Objekte mit Handlungsbedarf', 'Regeln zu Vermarktungsdauer, Anfragen, Pflichtangaben und Portalen'],
  ['markt', 'Marktlage Kreis RD-ECK', 'Preisindex und Immobilienrichtwerte aus dem Grundstücksmarktbericht'],
  ['notiz', 'Schnellnotiz', 'Gedanken festhalten und mit einem Klick zur Aufgabe machen'],
  ['deps', 'Abhängigkeiten und Bedingungen', 'Ketten, Bedingungen und Querverbindungen'],
  ['aktiv', 'Zuletzt passiert', 'Protokoll der letzten Aktionen'],
  ['objekte', 'Objekte im Blick', 'Alle Objekte mit Kennzahlen']
];

function W({ titel, info, aktion, children, pad0 }) {
  return (
    <div className={'card wdg' + (pad0 ? ' pad0' : '')}>
      <div className="wdg-h"><div><h2>{titel}</h2>{info && <div className="tiny muted">{info}</div>}</div>{aktion}</div>
      {children}
    </div>
  );
}

export default function Uebersicht() {
  const { s, go, upd, toast } = useStore();
  const [anpassen, setAnpassen] = useState(false);
  const h = heute();
  const aus = new Set(s.settings.widgetsAus || []);
  const an = (k) => !aus.has(k);
  const termine = s.events.filter((e) => e.tag === h && e.status !== 'abgesagt').sort((a, b) => a.start.localeCompare(b.start));
  const faellig = s.tasks.filter((t) => !t.erledigt && t.faellig <= h);
  const ungelesen = s.threads.filter((t) => t.ungelesen);
  const aktiv = s.objects.filter((o) => ['Vermarktung', 'Besichtigung', 'Reserviert', 'Notar'].includes(o.status));
  const volumen = aktiv.reduce((a, o) => a + (o.preis || 0), 0);
  const std = new Date().getHours();
  return (
    <div className="page">
      <PageHead title={(std < 11 ? 'Guten Morgen' : std < 18 ? 'Hallo' : 'Guten Abend') + ', Nele'} sub={new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
        <Btn ghost onClick={() => setAnpassen(true)}>Widgets anpassen</Btn><Btn onClick={() => go('kalender')}>Kalender</Btn><Btn p onClick={() => go('aufgaben', 'neu')}>+ Aufgabe</Btn>
      </PageHead>
      <div className="g4">
        <div className="card kpi" onClick={() => go('kalender')} style={{ cursor: 'pointer' }}><span>Termine heute</span><b>{termine.length}</b></div>
        <div className="card kpi" onClick={() => go('aufgaben')} style={{ cursor: 'pointer' }}><span>Aufgaben fällig</span><b>{faellig.length}</b></div>
        <div className="card kpi" onClick={() => go('kommunikation')} style={{ cursor: 'pointer' }}><span>Ungelesen</span><b>{ungelesen.length}</b></div>
        <div className="card kpi" onClick={() => go('objekte')} style={{ cursor: 'pointer' }}><span>In Vermarktung</span><b>{aktiv.length}</b><span>{eur(volumen)} Angebotsvolumen</span></div>
      </div>

      {an('heute') && <div className="g3">
        <W titel="Heute" pad0><div className="list">{termine.map((e) => <div key={e.id} className="li" onClick={() => go('kalender', e.tag, e.id)}><b className="mono">{e.start}</b><div className="grow"><div className="t">{e.titel}</div><div className="small muted">{e.mit}</div></div><Tag>{e.typ}</Tag></div>)}{!termine.length && <div className="empty">Keine Termine</div>}</div></W>
        <W titel="Fällige Aufgaben" pad0><div className="list">{faellig.map((t) => (
          <div key={t.id} className="li">
            <input type="checkbox" aria-label="erledigt" onChange={() => { upd((n) => { const x = n.tasks.find((y) => y.id === t.id); x.erledigt = true; x.log.unshift({ t: 'jetzt', who: 'Nele', text: 'Erledigt' }); }); toast('Erledigt', { label: 'Rückgängig', fn: () => upd((n) => { n.tasks.find((y) => y.id === t.id).erledigt = false; }) }); }} />
            <div className="grow" onClick={() => go('aufgaben', t.id)}><div className="t">{t.titel}</div><div className="small muted">{t.objektId} {t.faellig < h ? '· überfällig' : ''}</div></div>
          </div>))}{!faellig.length && <div className="empty">Alles erledigt</div>}</div></W>
        <W titel="Posteingang" pad0><div className="list">{ungelesen.map((th) => { const c = kontakt(s, th.contactId); const last = th.nachrichten.filter((n) => n.dir !== 'sys').at(-1); return (
          <div key={th.id} className="li" onClick={() => go('kommunikation', th.id)}><span className="dot" /><div className="grow"><div className="t">{c?.name || th.nummer}</div><div className="small muted ell">{last?.text}</div></div><Tag c="grau">{last?.kanal}</Tag></div>); })}{!ungelesen.length && <div className="empty">Nichts Neues</div>}</div></W>
      </div>}

      {an('woche') && <Woche />}

      <div className="dgrid">
        {an('anfragen') && <AnfragenWidget />}
        {an('ziel') && <ZielWidget />}
        {an('freigaben') && <Freigaben />}
        {an('fristen') && <Fristen />}
        {an('wetter') && <Wetter />}
        {an('fenster') && <Fenster />}
        {an('antwort') && <Antwort />}
        {an('provision') && <Provision />}
        {an('treffer') && <Treffer />}
        {an('hinweise') && <Hinweise />}
        {an('markt') && <Markt />}
        {an('notiz') && <Notiz />}
        {an('deps') && <W titel="Abhängigkeiten und Bedingungen">
          {s.objects.flatMap((o) => (o.deps || []).filter((d) => d.status !== 'erfüllt').map((d) => ({ ...d, objekt: o }))).map((d) => <div key={d.id} className="row wz" onClick={() => go('objekte', d.objekt.id, 'beteiligte')}><Tag c={d.art === 'Kette' ? 'gelb' : 'grau'}>{d.art}</Tag><div className="grow small">{d.text}</div><span className="small muted">{d.objekt.id}</span></div>)}
        </W>}
        {an('aktiv') && <W titel="Zuletzt passiert">
          {(s.aktivitaeten.length ? s.aktivitaeten : [{ t: 'heute 03:00', text: 'Lücken-Check der KI-Lösungen: 2 neue Entwürfe' }, { t: 'heute 03:14', text: 'Assistentin: Bauamt-Recherche für NI-1047 abgeschlossen' }]).slice(0, 8).map((a, i) => <div key={i} className="row small wz" style={{ cursor: a.ref ? 'pointer' : 'default' }} onClick={() => a.ref && go(...a.ref)}><span className="muted mono" style={{ width: 90, flex: 'none' }}>{a.t}</span><span className="grow">{a.text}</span></div>)}
        </W>}
      </div>

      {an('objekte') && <div className="card"><h2>Objekte im Blick</h2>
        <div className="tscroll"><table className="t"><thead><tr><th>Objekt</th><th>Status</th><th className="right">Preis</th><th className="right">Aufrufe</th><th className="right">Anfragen</th><th className="right">Besichtigungen</th><th className="right">Tage</th></tr></thead><tbody>
          {s.objects.map((o) => <tr key={o.id} className="click" onClick={() => go('objekte', o.id)}><td><b>{o.id}</b> {o.titel}, {o.ort}</td><td><Tag>{o.status}</Tag></td><td className="right mono">{o.preis ? eur(o.preis) : o.wert ? <span className="muted">Wert {eur(o.wert.wert)}</span> : '–'}</td><td className="right">{o.views}</td><td className="right">{o.anfragen}</td><td className="right">{o.besichtigungen}</td><td className="right">{Math.round((Date.now() - new Date(o.seit)) / 864e5)}</td></tr>)}
        </tbody></table></div>
      </div>}

      {anpassen && <Modal title="Widgets anpassen" onClose={() => setAnpassen(false)} footer={<><Btn ghost onClick={() => upd((n) => { n.settings.widgetsAus = []; })}>Alle zeigen</Btn><span className="grow" /><Btn p onClick={() => setAnpassen(false)}>Fertig</Btn></>}>
        <div className="col" style={{ gap: 8 }}>
          {WIDGETS.map(([k, t, d]) => <div key={k}><Check checked={an(k)} onChange={(v) => upd((n) => { const a = new Set(n.settings.widgetsAus || []); if (v) a.delete(k); else a.add(k); n.settings.widgetsAus = [...a]; })}><b>{t}</b></Check><div className="tiny muted" style={{ marginLeft: 26 }}>{d}</div></div>)}
        </div>
        <p className="tiny muted" style={{ marginBottom: 0 }}>Die Auswahl wird im Browser gespeichert.</p>
      </Modal>}
    </div>
  );
}

function Woche() {
  const { s, go } = useStore();
  const h = heute();
  const tage = Array.from({ length: 7 }, (_, i) => addTage(h, i));
  return (
    <div className="card wdg"><div className="wdg-h"><h2>Diese Woche</h2><Btn sm ghost onClick={() => go('kalender', h)}>Zum Kalender</Btn></div>
      <div className="woche">{tage.map((t) => {
        const ev = s.events.filter((e) => e.tag === t && e.status !== 'abgesagt').sort((a, b) => a.start.localeCompare(b.start));
        const auf = s.tasks.filter((x) => !x.erledigt && x.faellig === t).length;
        const we = [0, 6].includes(new Date(t + 'T12:00:00').getDay());
        return (
          <button key={t} className={'wtag' + (t === h ? ' heute' : '') + (we ? ' we' : '')} onClick={() => go('kalender', t)}>
            <div className="wtag-k"><b>{tagLabel(t, { weekday: 'short' })}</b><span>{tagLabel(t, { day: '2-digit', month: '2-digit' })}</span></div>
            {ev.slice(0, 3).map((e) => <div key={e.id} className="wev"><span className="mono">{e.start}</span> {e.titel}</div>)}
            {ev.length > 3 && <div className="tiny muted">+ {ev.length - 3} weitere</div>}
            {!ev.length && <div className="tiny muted">frei</div>}
            {auf > 0 && <div className="tiny wauf">{auf} Aufgabe{auf > 1 ? 'n' : ''} fällig</div>}
          </button>);
      })}</div>
    </div>
  );
}

const WETTER_SYMBOL = { 'clear-day': '☀', 'clear-night': '☾', 'partly-cloudy-day': '⛅', 'partly-cloudy-night': '☁', cloudy: '☁', fog: '🌫', wind: '💨', rain: '🌧', sleet: '🌨', snow: '❄', hail: '🌨', thunderstorm: '⛈' };

function Wetter() {
  const { s, go } = useStore();
  const h = heute();
  const liste = useMemo(() => aussenTermine(s, h, 7), [s, h]);
  const [daten, setDaten] = useState({}); // objektId -> { stunden } | { fehler }
  const [versuch, setVersuch] = useState(0);
  const orte = [...new Map(liste.map((x) => [x.o.id, x.o])).values()];
  const schluessel = orte.map((o) => o.id).join(',');
  useEffect(() => {
    let weg = false;
    const bis = addTage(h, 7);
    orte.forEach((o) => {
      fetch(`/api/wetter?lat=${o.lat}&lng=${o.lng}&von=${h}&bis=${bis}`)
        .then(async (r) => { const j = await r.json().catch(() => ({ fehler: 'keine gültige Antwort' })); if (!r.ok) throw new Error(j.fehler || 'HTTP ' + r.status); return j; })
        .then((j) => !weg && setDaten((d) => ({ ...d, [o.id]: j })))
        .catch((e) => !weg && setDaten((d) => ({ ...d, [o.id]: { fehler: e.message } })));
    });
    return () => { weg = true; };
  }, [schluessel, h, versuch]); // eslint-disable-line react-hooks/exhaustive-deps
  const fehler = Object.values(daten).find((d) => d.fehler);
  return (
    <W titel="Wetter für Außentermine" info="Vorhersage zur Terminzeit · Quelle: Deutscher Wetterdienst (über Bright Sky)" pad0>
      <div className="list">
        {liste.map(({ e, o }) => {
          const d = daten[o.id];
          const w = d?.stunden ? wetterBewertung(d.stunden, e) : null;
          return (
            <div key={e.id} className="li" onClick={() => go('kalender', e.tag, e.id)}>
              <div className="wsym" aria-hidden>{w ? WETTER_SYMBOL[w.icon] || '·' : '·'}</div>
              <div className="grow"><div className="t">{e.titel}</div><div className="small muted">{tagLabel(e.tag)} {e.start} · {o.ort}</div>{w?.gruende.length > 0 && <div className="tiny" style={{ color: w.stufe === 'schlecht' ? 'var(--rot)' : 'var(--gelb)' }}>{w.gruende.join(', ')}</div>}</div>
              {w ? <div className="wwert"><b className="mono">{w.temp} °C</b><div className="tiny muted">{w.chance != null ? w.chance + ' % Regen' : w.regen + ' mm'}</div><div className="tiny muted">Böen {w.boeen} km/h</div></div>
                : <span className="tiny muted">{d?.fehler ? 'nicht verfügbar' : d ? 'außerhalb der Vorhersage' : 'lädt …'}</span>}
              {w && <Tag c={w.stufe === 'gut' ? 'gruen' : w.stufe === 'mittel' ? 'gelb' : 'rot'}>{w.stufe === 'gut' ? 'passt' : w.stufe === 'mittel' ? 'Schirm' : 'kritisch'}</Tag>}
            </div>);
        })}
        {!liste.length && <div className="empty">Keine Außentermine in den nächsten sieben Tagen</div>}
      </div>
      {fehler && <div className="small muted" style={{ padding: '8px 14px' }}>Der Wetterdienst antwortet gerade nicht ({fehler.fehler}). <button className="linkbtn" onClick={() => { setDaten({}); setVersuch((v) => v + 1); }}>Erneut laden</button></div>}
    </W>
  );
}

function Fenster() {
  const { s, toast, go } = useStore();
  const [dauer, setDauer] = useState(60);
  const morgen = addTage(heute(), 1);
  const f = useMemo(() => freieFenster(s.events, morgen, { tage: 5, dauer }), [s.events, morgen, dauer]);
  const text = f.slice(0, 6).map((x) => `${tagLabel(x.tag, { weekday: 'long', day: '2-digit', month: '2-digit' })} zwischen ${x.von} und ${x.bis} Uhr`).join('\n');
  const kopieren = async () => {
    try { await navigator.clipboard.writeText(text); toast('Zeitfenster kopiert: in WhatsApp oder Mail einfügen'); } catch { toast('Kopieren nicht erlaubt; bitte markieren und kopieren'); }
  };
  return (
    <W titel="Freie Zeitfenster" info={`Werktage 9 bis 18 Uhr, 30 Min. Fahrzeit vor und nach jedem Termin`} aktion={<select className="in sm" value={dauer} onChange={(e) => setDauer(Number(e.target.value))} aria-label="Dauer"><option value={45}>45 Min.</option><option value={60}>60 Min.</option><option value={90}>90 Min.</option><option value={120}>2 Std.</option></select>}>
      {f.slice(0, 6).map((x, i) => <div key={i} className="row wz" onClick={() => go('kalender', x.tag)}><b className="mono" style={{ width: 92 }}>{tagLabel(x.tag)}</b><span className="grow">{x.von} bis {x.bis} Uhr</span></div>)}
      {!f.length && <div className="empty">Keine passenden Lücken in den nächsten fünf Werktagen</div>}
      {f.length > 0 && <div className="row" style={{ marginTop: 10 }}><Btn sm p onClick={kopieren}>Als Text kopieren</Btn><span className="tiny muted">für die Vorlage „Besichtigung anbieten“</span></div>}
    </W>
  );
}

function Antwort() {
  const { s, go } = useStore();
  const liste = wartetAufAntwort(s);
  return (
    <W titel="Wartet auf Antwort" info="Der Kunde hat zuletzt geschrieben" pad0>
      <div className="list">{liste.map(({ th, letzte }) => { const c = kontakt(s, th.contactId); return (
        <div key={th.id} className="li" onClick={() => go('kommunikation', th.id)}><div className="grow"><div className="t">{c?.name || th.nummer}{!c && <Tag c="gelb">nicht zugeordnet</Tag>}</div><div className="small muted ell">{letzte.text}</div></div><div className="right tiny muted" style={{ flex: 'none' }}>{letzte.kanal}<br />{letzte.zeit}</div></div>); })}
        {!liste.length && <div className="empty">Alle beantwortet</div>}</div>
    </W>
  );
}

function Provision() {
  const { s, go } = useStore();
  const p = useMemo(() => provisionsPrognose(s), [s]);
  const max = Math.max(1, ...p.zeilen.map((z) => z.brutto));
  return (
    <W titel="Provisions-Prognose" info="Provision laut Objekt, gewichtet mit der Abschlusschance der Phase">
      <div className="row" style={{ gap: 22, marginBottom: 10 }}>
        <div className="kpi"><span>gewichtet</span><b>{eur(p.gewichtet)}</b></div>
        <div className="kpi"><span>wenn alles schließt</span><b style={{ fontSize: 18, color: 'var(--ink-2)' }}>{eur(p.brutto)}</b></div>
      </div>
      {p.zeilen.map((z) => (
        <div key={z.o.id} className="prow" onClick={() => go('objekte', z.o.id)} title={`${eur(z.basis)} × ${num(z.satz * 100, 2)} % = ${eur(z.brutto)}; Chance ${Math.round(z.chance * 100)} %`}>
          <div className="row sp small"><span><b>{z.o.id}</b> {z.o.ort}{z.geschaetzt && <span className="muted"> · aus Bewertung</span>}</span><span className="mono">{eur(z.gewichtet)}</span></div>
          <div className="pbar"><i style={{ width: (z.brutto / max) * 100 + '%' }} /><b style={{ width: (z.gewichtet / max) * 100 + '%' }} /></div>
          <div className="tiny muted">{z.o.status} · Chance {Math.round(z.chance * 100)} %</div>
        </div>))}
      {p.ohneWert.length > 0 && <div className="tiny muted" style={{ marginTop: 6 }}>Ohne Preis oder Bewertung, deshalb nicht gerechnet: {p.ohneWert.map((o) => o.id).join(', ')}</div>}
      <div className="tiny muted" style={{ marginTop: 4 }}>Chancen je Phase: {Object.entries(CHANCE).filter(([k]) => k !== 'Verkauft').map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(' · ')}</div>
    </W>
  );
}

function Treffer() {
  const { s, go } = useStore();
  const liste = offeneTreffer(s);
  return (
    <W titel="Suchkunden-Treffer" info="Ab 60 % Passung, noch nicht angeboten" pad0 aktion={<Btn sm ghost onClick={() => go('suchkunden')}>Abgleich</Btn>}>
      <div className="list">{liste.slice(0, 6).map(({ p, o, punkte }) => { const c = kontakt(s, p.contactId); return (
        <div key={p.id + o.id} className="li" onClick={() => go('suchkunden', o.id)}><div className="grow"><div className="t">{c?.name}</div><div className="small muted">{o.id} {o.titel}, {o.ort}</div></div><Tag c={punkte >= 80 ? 'gruen' : ''}>{punkte} %</Tag></div>); })}
        {!liste.length && <div className="empty">Allen passenden Suchkunden wurde angeboten</div>}</div>
    </W>
  );
}

function Hinweise() {
  const { s, go } = useStore();
  const liste = objektHinweise(s, heute());
  return (
    <W titel="Objekte mit Handlungsbedarf" pad0>
      <div className="list">{liste.map((x, i) => (
        <div key={i} className="li" onClick={() => go('objekte', x.o.id)}><span className={'hdot ' + x.stufe} aria-hidden /><div className="grow"><div className="small">{x.text}</div><div className="tiny muted">{x.o.id} {x.o.titel}, {x.o.ort}</div></div></div>))}
        {!liste.length && <div className="empty">Nichts offen</div>}</div>
    </W>
  );
}

function Markt() {
  const { s, go } = useStore();
  const m = s.markt;
  const punkte = Object.entries(m.indexJahr).map(([j, v]) => [Number(j), v]);
  const vj = m.indexJahr[m.jahr - 1], akt = m.indexJahr[m.jahr];
  return (
    <W titel="Marktlage Kreis RD-ECK" info="Grundstücksmarktbericht 2024; 2025 und 2026 fortgeschrieben (Muster)" aktion={<Btn sm ghost onClick={() => go('wertermittlung')}>Marktdaten</Btn>}>
      <div className="row" style={{ gap: 22 }}>
        <div className="kpi"><span>Preisindex EFH (2020 = 100)</span><b>{num(akt, 1)}</b><span>{akt >= vj ? '+' : ''}{num(((akt - vj) / vj) * 100, 1)} % zum Vorjahr</span></div>
        <div className="kpi"><span>Kauffälle 2024</span><b>{num(m.umsatz[2024].vertraege)}</b><span>{num(m.umsatz[2024].mio)} Mio. € Umsatz</span></div>
      </div>
      <IndexKurve punkte={punkte} bisAmtlich={2024} />
      <table className="t small" style={{ marginTop: 4 }}><thead><tr><th>Teilmarkt</th><th className="right">Richtwert €/m²</th><th className="right">Miete €/m²</th></tr></thead><tbody>
        {Object.entries(m.irw).map(([k, v]) => <tr key={k}><td>{k}</td><td className="right mono">{num(v.wert)}</td><td className="right mono">{m.mieten[k] != null ? num(m.mieten[k], 2) : '–'}</td></tr>)}
      </tbody></table>
      <div className="tiny muted">Gestrichelt: fortgeschrieben, nicht amtlich.</div>
    </W>
  );
}

function Notiz() {
  const { s, upd, toast, log, go } = useStore();
  const text = s.notiz || '';
  const alsAufgabe = () => {
    const zeilen = text.split('\n').map((z) => z.trim()).filter(Boolean);
    if (!zeilen.length) return;
    const id = uid('t');
    upd((n) => { n.tasks.unshift({ id, titel: zeilen[0].slice(0, 120), typ: 'allgemein', faellig: heute(), objektId: null, contactId: null, vorgangId: null, quelle: 'Nele', erledigt: false, ki: '', schritte: (zeilen.length > 1 ? zeilen.slice(1) : [zeilen[0]]).map((l) => ({ l, d: false })), log: [{ t: jetzt(), who: 'Nele', text: 'Aus Schnellnotiz angelegt' }] }); n.notiz = ''; });
    log('Aufgabe aus Schnellnotiz: ' + zeilen[0].slice(0, 60), ['aufgaben', id]);
    toast('Aufgabe angelegt', { label: 'Öffnen', fn: () => go('aufgaben', id) });
  };
  return (
    <W titel="Schnellnotiz" info="Erste Zeile wird der Titel, weitere Zeilen werden Schritte">
      <Area rows={5} value={text} onChange={(v) => upd((n) => { n.notiz = v; })} placeholder={'z. B.\nHerrn Voss wegen Preis anrufen\nVergleichsangebote raussuchen'} />
      <div className="row" style={{ marginTop: 8 }}><Btn sm p disabled={!text.trim()} onClick={alsAufgabe}>Als Aufgabe anlegen</Btn><Btn sm ghost disabled={!text} onClick={() => upd((n) => { n.notiz = ''; })}>Leeren</Btn><span className="grow" /><span className="tiny muted">wird automatisch gespeichert</span></div>
    </W>
  );
}

// Kleine Indexkurve: amtliche Jahre durchgezogen, fortgeschriebene gestrichelt.
function IndexKurve({ punkte, bisAmtlich }) {
  const [hov, setHov] = useState(null);
  const W = 320, H = 120, L = 30, R = 8, T = 12, B = 20;
  const ys = punkte.map((p) => p[1]); const y0 = Math.floor(Math.min(...ys) / 10) * 10, y1 = Math.ceil(Math.max(...ys) / 10) * 10;
  const x = (i) => L + (i / (punkte.length - 1)) * (W - L - R);
  const y = (v) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0 || 1));
  const pfad = (arr) => arr.map(([i, v], k) => (k ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
  const idx = punkte.map((p, i) => [i, p[1], p[0]]);
  const amtlich = idx.filter((p) => p[2] <= bisAmtlich), fort = idx.filter((p) => p[2] >= bisAmtlich);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Preisindex Ein- und Zweifamilienhäuser" style={{ margin: '8px 0 4px' }} onMouseLeave={() => setHov(null)}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHov(Math.max(0, Math.min(punkte.length - 1, Math.round(((px - L) / (W - L - R)) * (punkte.length - 1))))); }}>
      {[y0, (y0 + y1) / 2, y1].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#E3E6E6" /><text x={L - 5} y={y(v) + 4} fontSize="10" textAnchor="end" fill="#6B6B66">{Math.round(v)}</text></g>)}
      {punkte.map((p, i) => (i % 2 === 0 || i === punkte.length - 1) && <text key={p[0]} x={x(i)} y={H - 5} fontSize="10" textAnchor={i === punkte.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'} fill="#6B6B66">{p[0]}</text>)}
      <path d={pfad(amtlich)} fill="none" stroke="#1F6F77" strokeWidth="2" />
      <path d={pfad(fort)} fill="none" stroke="#1F6F77" strokeWidth="2" strokeDasharray="4 3" />
      {hov != null && <g><line x1={x(hov)} x2={x(hov)} y1={T} y2={H - B} stroke="#A3A8A8" /><circle cx={x(hov)} cy={y(punkte[hov][1])} r="4" fill="#1F6F77" stroke="#fff" strokeWidth="2" />
        <text x={Math.min(W - R - 2, x(hov) + 6)} y={T + 2} fontSize="11" textAnchor={x(hov) > W - 90 ? 'end' : 'start'} fill="#1D1D1B">{punkte[hov][0]}: {num(punkte[hov][1], 1)}{punkte[hov][0] > bisAmtlich ? ' (fortgeschrieben)' : ''}</text></g>}
    </svg>
  );
}

function Freigaben() {
  const { s, go, freigeben } = useStore();
  const offen = (s.entwuerfe || []).filter((e) => e.status === 'offen');
  return (
    <W titel={`Zur Freigabe (${offen.length})`} info="Nichts geht ohne Ihr Ja nach außen" pad0 aktion={<Btn sm ghost onClick={() => go('freigaben')}>Alle</Btn>}>
      <div className="list">{offen.slice(0, 5).map((e) => { const c = kontakt(s, e.an); return (
        <div key={e.id} className="li" onClick={() => go('freigaben')}><Tag c={e.typ === 'aufgabe' ? 'grau' : ''}>{e.typ === 'aufgabe' ? 'Aufgabe' : e.kanal}</Tag><div className="grow"><div className="t ell">{e.betreff}</div><div className="small muted ell">{c?.name || ''}</div></div>
          <Btn sm onClick={(ev) => { ev.stopPropagation(); freigeben(e.id); }}>Ja</Btn></div>); })}
        {!offen.length && <div className="empty">Alles erledigt</div>}</div>
    </W>
  );
}

function Fristen() {
  const { s, go } = useStore();
  const fr = alleFristen(s, heute()).sort((a, b) => a.datum.localeCompare(b.datum)).slice(0, 5);
  const farbe = { 'überfällig': 'rot', dringend: 'rot', bald: 'gelb' };
  return (
    <W titel="Fristen" pad0 aktion={<Btn sm ghost onClick={() => go('abschluss')}>Alle</Btn>}>
      <div className="list">{fr.map((f) => <div key={f.o.id + f.id} className="li" onClick={() => go('abschluss', f.o.id)}><span className={'hdot ' + (farbe[f.stufe] || 'gruen')} /><div className="grow"><div className="t ell">{f.titel}</div><div className="small muted">{f.o.id} · {f.wer}</div></div><span className="small mono">{f.tage < 0 ? `${-f.tage} T. über` : f.tage === 0 ? 'heute' : `in ${f.tage} T.`}</span></div>)}
        {!fr.length && <div className="empty">Keine offenen Fristen</div>}</div>
    </W>
  );
}
