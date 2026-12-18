import { useState } from 'react';
import { useStore, kontakt, objekt, neuerEntwurf } from '../store.jsx';
import { Btn, PageHead, Tag, Tabs, Modal, eur } from '../ui.jsx';
import { heute } from '../seed.js';
import { wiedervorlageListe, anstehendePostkarten, naechstePostkarte, postkartenText, anschrift, wiedervorlageText, naechsteStufeText, STUFEN } from '../lib/wiedervorlage.js';
import { einwilligungFuer } from '../lib/einwilligung.js';
import { drucken } from './Wochenbericht.jsx';

const fmt = (d) => new Date(d + 'T12:00').toLocaleDateString('de-DE');

// Wiedervorlage Eigentümer: Einwertung ohne Auftrag nachfassen, mit Postkarten nach 3, 6 und 12 Monaten
export default function Wiedervorlage() {
  const { s, upd, toast, go, log } = useStore();
  const h = heute();
  const [tab, setTab] = useState('liste');
  const [karte, setKarte] = useState(null); // [{ w, stufe }]
  const liste = wiedervorlageListe(s, h);
  const an = anstehendePostkarten(s, h);
  const offen = liste.filter((x) => x.w.status === 'offen');
  const nachricht = (x, v) => {
    const o = v.art === 'nah' ? objekt(s, v.objektId) : null;
    const ew = einwilligungFuer(x.c, 'Mail');
    if (!ew.ok) { toast(`Keine Mail möglich: ${ew.grund}. Eine Postkarte geht trotzdem.`); return; }
    const key = v.art === 'nah' ? 'nah:' + v.objektId : 'markt:' + v.quartal;
    upd((n) => {
      neuerEntwurf(n, { auto: 'wiedervorlage', anlass: 'wiedervorlage', ref: `wv:${x.w.id}:${key}`, kanal: 'Mail', an: x.c.id, objektId: o?.id || null, betreff: v.art === 'nah' ? `Gerade in Ihrer Nähe verkauft` : `Marktbericht ${v.quartal.replace('-', ' ')} für ${x.w.ort}`, text: wiedervorlageText({ c: x.c, w: x.w, art: v.art, o }) });
      const w = n.wiedervorlage.find((y) => y.id === x.w.id); (w.erledigt ||= []).push(key);
    });
    toast('Nachricht liegt als Entwurf unter „Freigaben“');
  };
  const status = (w, st) => { upd((n) => { n.wiedervorlage.find((y) => y.id === w.id).status = st; }); log(`Wiedervorlage ${kontakt(s, w.contactId)?.name}: ${st}`, ['kontakte', w.contactId]); };
  return (
    <div className="page">
      <PageHead title="Wiedervorlage Eigentümer" sub="Eigentümer mit Einwertung, aber ohne Auftrag. Postkarte nach 3, 6 und 12 Monaten, Hinweis auf verkaufte Objekte in der Nähe und den Marktbericht. Postkarten druckt Nele selbst; Mails liegen als Entwurf unter „Freigaben“." />
      <div className="g3">
        <div className="kpi"><span>Offen ohne Auftrag</span><b>{offen.length}</b></div>
        <div className="kpi"><span>Anstehende Postkarten</span><b>{an.length}</b><span>in den nächsten 14 Tagen oder überfällig</span></div>
        <div className="kpi"><span>Weitere Anlässe</span><b>{offen.reduce((a, x) => a + x.vorschlaege.filter((v) => v.art !== 'postkarte').length, 0)}</b><span>verkauft in der Nähe, Marktbericht</span></div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[['liste', `Eigentümer (${liste.length})`], ['karten', `Anstehende Postkarten (${an.length})`]]} />
      {tab === 'liste' && <div className="card pad0 list">
        {liste.map((x) => <div key={x.w.id} className="li km-wv-li" style={{ alignItems: 'flex-start', cursor: 'default', opacity: x.w.status === 'offen' ? 1 : 0.6 }}>
          <div className="grow col" style={{ gap: 4 }}>
            <div className="row wrap" style={{ gap: 6 }}><b className="click" onClick={() => go('kontakte', x.c.id)}>{x.c.name}</b><span className="small muted">{x.w.objektArt} · {x.w.ort}</span>{x.w.status !== 'offen' && <Tag c={x.w.status === 'Auftrag' ? 'gruen' : 'grau'}>{x.w.status}</Tag>}</div>
            <div className="small">Einwertung {fmt(x.w.einwertung.datum)} ({x.w.einwertung.art}), {eur(x.w.einwertung.wert)} · vor {x.monate} Monaten · {x.w.grund}</div>
            <div className="row wrap" style={{ gap: 4 }}>{STUFEN.map((st) => { const p = (x.w.postkarten || []).find((y) => y.stufe === st); return <Tag key={st} c={p ? 'gruen' : 'grau'}>{st} Mon.: {p ? 'verschickt ' + fmt(p.datum) : 'offen'}</Tag>; })}</div>
            {x.w.status === 'offen' && x.vorschlaege.map((v, i) => <div key={i} className="row wrap km-vorschlag">
              <span className={'hdot ' + (v.ansteht ? 'gelb' : 'gruen')} /><span className="grow small">{v.titel}{v.art === 'postkarte' ? ` · ${naechsteStufeText({ stufe: v.stufe, tage: v.tage })}` : ''}</span>
              {v.art === 'postkarte' ? (x.c.werbung === false ? <Tag c="grau">Werbung abgelehnt</Tag> : <Btn sm p={v.ansteht} onClick={() => setKarte([{ w: x.w, stufe: v.stufe }])}>Postkarte ansehen</Btn>)
                : <Btn sm onClick={() => nachricht(x, v)} disabled={!einwilligungFuer(x.c, 'Mail').ok} title={einwilligungFuer(x.c, 'Mail').grund}>Mail (Entwurf)</Btn>}
            </div>)}
          </div>
          {x.w.status === 'offen' ? <div className="col" style={{ gap: 4 }}><Btn sm onClick={() => status(x.w, 'Auftrag')}>Auftrag erhalten</Btn><Btn sm ghost onClick={() => status(x.w, 'kein Interesse')}>kein Interesse</Btn></div> : <Btn sm ghost onClick={() => status(x.w, 'offen')}>wieder öffnen</Btn>}
        </div>)}
        {!liste.length && <div className="empty">Keine Einwertungen ohne Auftrag</div>}
      </div>}
      {tab === 'karten' && <div className="col">
        <div className="row wrap"><Btn p disabled={!an.length} onClick={() => setKarte(an.map((x) => ({ w: x.w, stufe: x.pk.stufe })))}>Alle {an.length} ansehen und drucken</Btn><span className="tiny muted">Vorderseite Motiv, Rückseite persönlicher Text und Anschrift, Format A6.</span></div>
        <div className="card pad0 list">
          {an.map((x) => <div key={x.w.id} className="li" style={{ cursor: 'default' }}>
            <div className="grow"><div className="t">{x.c.name}</div><div className="small muted">{x.pk.stufe}-Monats-Karte · {x.w.strasse}, {x.w.plz} {x.w.ort}</div></div>
            <span className={'small mono' + (x.pk.tage < 0 ? ' km-rot' : '')}>{x.pk.tage < 0 ? `seit ${-x.pk.tage} T. fällig` : x.pk.tage === 0 ? 'heute' : `in ${x.pk.tage} T.`}</span>
            <Btn sm onClick={() => setKarte([{ w: x.w, stufe: x.pk.stufe }])}>Ansehen</Btn>
          </div>)}
          {!an.length && <div className="empty">Gerade keine Postkarte fällig</div>}
        </div>
      </div>}
      {karte && <PostkartenDruck karten={karte} onClose={() => setKarte(null)} />}
    </div>
  );
}

function PostkartenDruck({ karten, onClose }) {
  const { s, upd, toast, log } = useStore();
  const h = heute();
  const [texte, setTexte] = useState(() => Object.fromEntries(karten.map((k) => [k.w.id, postkartenText({ c: kontakt(s, k.w.contactId), w: k.w, stufe: k.stufe })])));
  const verschickt = () => {
    upd((n) => { for (const k of karten) { const w = n.wiedervorlage.find((y) => y.id === k.w.id); if (!(w.postkarten ||= []).some((p) => p.stufe === k.stufe)) w.postkarten.push({ stufe: k.stufe, datum: h, text: texte[k.w.id] }); } });
    log(`${karten.length} Postkarte${karten.length > 1 ? 'n' : ''} als verschickt vermerkt`, ['wiedervorlage']);
    toast(`${karten.length} Postkarte${karten.length > 1 ? 'n' : ''} als verschickt vermerkt`); onClose();
  };
  return (
    <Modal wide title={karten.length > 1 ? `${karten.length} Postkarten` : 'Postkarte'} onClose={onClose} footer={<><span className="tiny muted grow">Druck auf Postkartenkarton A6, beidseitig. Text vor dem Druck anpassbar.</span><Btn onClick={drucken}>Drucken</Btn><Btn p onClick={verschickt}>Als verschickt vermerken</Btn></>}>
      <div className="km-druckbar">
        {karten.map((k) => { const c = kontakt(s, k.w.contactId); const pk = naechstePostkarte(k.w, h); return (
          <div key={k.w.id} className="km-pk-paar">
            <div className="km-pk km-pk-vorne">
              <div className="km-pk-motiv"><span>Motiv</span><small>{k.w.ort} · Platzhalter für Foto</small></div>
              <div className="km-pk-claim"><b>NORDIC</b><span>Immobilien</span></div>
            </div>
            <div className="km-pk km-pk-hinten">
              <div className="km-pk-text">
                <textarea className="noprint-rand" value={texte[k.w.id]} onChange={(e) => setTexte({ ...texte, [k.w.id]: e.target.value })} aria-label={`Text an ${c?.name}`} />
                <div className="km-pk-fuss">Nele König · Nordic Immobilien GmbH · IHK-zertifizierte Wertermittlerin</div>
              </div>
              <div className="km-pk-adresse">
                <div className="km-pk-marke">Briefmarke</div>
                <div>{anschrift(c, k.w).map((z, i) => <div key={i}>{z}</div>)}</div>
              </div>
            </div>
            <div className="tiny muted noprint">{c?.name} · {k.stufe}-Monats-Karte{pk && pk.stufe !== k.stufe ? ' (außer der Reihe)' : ''}</div>
          </div>); })}
      </div>
    </Modal>
  );
}

