import { useMemo, useState } from 'react';
import { useStore, kontakt, objekt, jetzt, uid, neuerEntwurf } from '../store.jsx';
import { Btn, PageHead, Tag, Seg, Modal, Check, statusFarbe } from '../ui.jsx';
import { heute, addTage } from '../seed.js';
import { VORLAGEN, STELLEN, MUSTER_HINWEIS, unterlagenDaten, dokument, dokumentAlsText, zumSpeichern, unterlagenMailText, mitAnsprache, dateiName, istLeer } from '../lib/unterlagen.js';
import { form } from '../lib/texte.js';

// P6 · Vorausgefüllte Unterlagen: Maklerauftrag, Vollmacht, Übergabeprotokoll.
// Papier zum Mitnehmen (große Schrift, Unterschriftslinien) oder digital als Entwurf unter „Freigaben“.
// Alle Vertragstexte sind Mustertexte (siehe src/lib/unterlagen.js), vor Einsatz rechtlich prüfen.
export default function Unterlagen() {
  const { s, route } = useStore();
  const o = objekt(s, route.id);
  return o ? <Ausfuellen key={o.id} o={o} vorlage0={route.sub} /> : <Auswahl />;
}

function Auswahl() {
  const { s, go } = useStore();
  const liste = s.objects.filter((o) => o.status !== 'Verkauft');
  return (
    <div className="page">
      <PageHead title="Unterlagen" sub="Maklerauftrag, Vollmacht und Übergabeprotokoll, vorausgefüllt aus Objekt, Eigentümern und Firmendaten. Auf Papier zum Mitnehmen oder digital per Mail." />
      <div className="g3">
        {liste.map((o) => (
          <div key={o.id} className="card ul-wahl" role="button" tabIndex={0} onClick={() => go('unterlagen', o.id)} onKeyDown={(e) => e.key === 'Enter' && go('unterlagen', o.id)}>
            <div className="row sp"><b>{o.id}</b><Tag c={statusFarbe(o.status)}>{o.status}</Tag></div>
            <div>{o.titel}</div>
            <div className="small muted">{o.ort}</div>
            <div className="row wrap" style={{ marginTop: 8, gap: 6 }}>
              {Object.values(VORLAGEN).filter((v) => v.key !== 'uebergabe' || ['Reserviert', 'Notar'].includes(o.status)).map((v) => <button key={v.key} className="btn sm" onClick={(e) => { e.stopPropagation(); go('unterlagen', o.id, v.key); }}>{v.kurz}</button>)}
            </div>
          </div>
        ))}
      </div>
      <p className="tiny muted">{MUSTER_HINWEIS} Die Texte sind Musterformulierungen und ersetzen keine Rechtsberatung.</p>
    </div>
  );
}

const GRUPPEN_REIHE = ['Objekt', 'Konditionen', 'Grundbuch', 'Parteien', 'Übergabe', 'Vertretung'];

function Ausfuellen({ o, vorlage0 }) {
  const { s, upd, go, toast, log } = useStore();
  const h = heute();
  const vorlage = VORLAGEN[vorlage0] ? vorlage0 : 'maklerauftrag';
  const [variante, setVariante] = useState('papier');
  const [ansprache, setAnsprache] = useState('kontakt');
  const [frage, setFrage] = useState(null); // { aktion, werte }
  const eingaben = s.unterlagenEingaben?.[o.id] || {};
  const d = useMemo(() => unterlagenDaten(s, o, vorlage, eingaben, { heute: h }), [s, o, vorlage, eingaben, h]);
  const doc = useMemo(() => dokument(d, { variante }), [d, variante]);

  const speichern = (werte) => upd((n) => {
    const e = ((n.unterlagenEingaben ||= {})[o.id] ||= {});
    for (const [k, v] of Object.entries(werte)) {
      // Firmendaten gelten für alle Objekte
      if (k.startsWith('firma.')) { (n.settings.firma ||= {})[k.slice(6)] = v; continue; }
      e[k] = v;
      const z = zumSpeichern(k, v);
      if (z && !istLeer(v)) {
        const ziel = z.ziel === 'kontakt' ? n.contacts.find((c) => c.id === z.id) : n.objects.find((x) => x.id === o.id);
        if (ziel) ziel[z.feld] = v;
      }
    }
  });

  // Unterzeichner mit Kontakt (für Entwurf und Unterschrift vor Ort)
  const unterzeichner = vorlage === 'uebergabe'
    ? [...new Set(o.beteiligte.filter((b) => ['Eigentümer', 'Miteigentümer', 'Erbe', 'Käufer'].includes(b.rolle)).flatMap((b) => (b.ref.startsWith('p') ? (s.parties.find((p) => p.id === b.ref)?.members || []).map((m) => m.contactId) : [b.ref])))].map((id) => kontakt(s, id)).filter(Boolean)
    : d.ag.personen.filter((p) => p.unterschrift).map((p) => p.c);

  // Vor dem Erzeugen: fehlende Pflichtangaben abfragen
  const mitPruefung = (aktion) => {
    const offen = d.fehlend.filter((f) => !f.nurHinweis);
    if (d.fehlend.some((f) => f.nurHinweis)) { toast('Am Objekt ist noch kein Eigentümer erfasst; bitte erst unter „Beteiligte“ eintragen.'); return; }
    if (offen.length) { setFrage({ aktion, werte: Object.fromEntries(offen.map((f) => [f.key, ''])) }); return; }
    aktion();
  };

  const drucken = () => { log(`${VORLAGEN[vorlage].titel} ${o.id} gedruckt (${variante === 'papier' ? 'Papier' : 'digital'})`, ['unterlagen', o.id, vorlage]); setTimeout(() => window.print(), 250); };

  const alsEntwurf = () => {
    let neu = 0;
    upd((n) => {
      for (const c of unterzeichner) {
        const ref = `unterlagen:${vorlage}:${o.id}:${c.id}:${h}`;
        if (n.entwuerfe.some((e) => e.ref === ref && e.status === 'offen')) continue;
        neuerEntwurf(n, { auto: 'dokumente', ref, kanal: c.mails?.length ? 'Mail' : 'WhatsApp', an: c.id, objektId: o.id, betreff: `${VORLAGEN[vorlage].titel}: ${o.titel}`, text: unterlagenMailText({ c: mitAnsprache(kontakt(n, c.id), ansprache), o, vorlage, mehrere: unterzeichner.length > 1 }), anhang: dateiName(vorlage, o) });
        neu++;
      }
    });
    log(`${VORLAGEN[vorlage].titel} ${o.id}: ${unterzeichner.length} Entwurf/Entwürfe zur Freigabe`, ['freigaben']);
    toast(neu ? `${neu} Entwurf${neu > 1 ? 'e' : ''} unter „Freigaben“; das PDF hängt im Echtbetrieb an (Simulation)` : 'Die Entwürfe liegen schon unter „Freigaben“', { label: 'Freigaben', fn: () => go('freigaben') });
  };

  const vorOrt = (c) => {
    const id = uid('sg');
    upd((n) => {
      // frisch aus dem Speicher rechnen: eben nachgefragte Angaben sind sonst noch nicht im Text
      const frisch = dokument(unterlagenDaten(n, n.objects.find((x) => x.id === o.id), vorlage, n.unterlagenEingaben?.[o.id] || {}, { heute: h }), { variante });
      (n.signaturen ||= []).unshift({ id, dokument: VORLAGEN[vorlage].signatur, objektId: o.id, an: c.id, status: 'versendet', erstellt: h, gueltigBis: addTage(h, 1), token: uid('tk'), vorOrt: true, vorlageText: dokumentAlsText(frisch), protokoll: [{ t: jetzt(), text: `${VORLAGEN[vorlage].titel} vorausgefüllt und vor Ort auf dem Tablet geöffnet (kein Versand)` }] });
    });
    log(`${VORLAGEN[vorlage].titel} ${o.id}: Unterschrift vor Ort mit ${c.name}`, ['unterschriften', id]);
    go('unterschriften', id, 'kunde');
  };

  const gruppen = {};
  for (const f of d.felder) (gruppen[f.gruppe] ||= []).push(f);
  const reihe = Object.keys(gruppen).sort((a, b) => (GRUPPEN_REIHE.indexOf(a) + 1 || (a === 'Makler' ? 90 : a === 'Abschluss' ? 99 : 50)) - (GRUPPEN_REIHE.indexOf(b) + 1 || (b === 'Makler' ? 90 : b === 'Abschluss' ? 99 : 50)));

  return (
    <div className="page ul-seite">
      <div className="noprint">
        <PageHead title={`Unterlagen · ${o.id}`} sub={`${o.titel}, ${o.ort}`}>
          <Btn onClick={() => go('objekte', o.id)}>Zum Objekt</Btn>
          <Btn onClick={() => go('unterlagen')}>‹ Alle Objekte</Btn>
        </PageHead>
      </div>
      <div className="row wrap noprint" style={{ marginBottom: 12 }}>
        <Seg value={vorlage} onChange={(v) => go('unterlagen', o.id, v)} options={Object.values(VORLAGEN).map((v) => [v.key, v.kurz])} />
        <Seg value={variante} onChange={setVariante} options={[['papier', 'Papier zum Mitnehmen'], ['digital', 'Digital per E-Mail']]} />
      </div>
      <div className="ul-split">
        <div className="col noprint ul-formular">
          {d.ag.hinweise.length > 0 && vorlage !== 'uebergabe' && <div className="note small">{d.ag.hinweise.map((x, i) => <div key={i}>{x}</div>)}</div>}
          <div className={'card small ' + (d.bereit ? 'ul-ok' : 'ul-warn')}>
            {d.bereit ? '✓ Alle Pflichtangaben sind da.' : <>Es fehlen noch {d.fehlend.length} Pflichtangaben (gelb). Vor dem Erzeugen frage ich sie ab.</>}
            {d.warnungen.length > 0 && <div className="tiny muted" style={{ marginTop: 4 }}>Firmendaten sind noch Platzhalter ({d.warnungen.map((f) => f.label).join(', ')}); sie stehen so im Dokument.</div>}
          </div>
          <div className="tiny muted">Die Vertragstexte sind Musterformulierungen: {MUSTER_HINWEIS}</div>
          {reihe.map((g) => (
            <div key={g} className="card col ul-gruppe">
              <h2 style={{ margin: 0 }}>{g}</h2>
              {gruppen[g].map((f) => (
                <label key={f.key} className={'ul-feld' + (f.fehlt && (f.pflicht || f.hinweis) ? ' fehlt' : '')}>
                  <span className="small">{f.label}{f.pflicht && <b className="ul-stern" title="Pflichtangabe"> *</b>}{f.quelle && <Tag c="grau">{f.quelle}</Tag>}</span>
                  <input className="in" value={f.key.startsWith('firma.') ? (istLeer(f.wert) ? '' : f.wert) : eingaben[f.key] ?? (istLeer(f.auto) ? '' : f.auto)} placeholder={f.auto ? String(f.auto) : f.pflicht ? 'bitte ergänzen' : ''} onChange={(e) => speichern({ [f.key]: e.target.value })} />
                </label>
              ))}
            </div>
          ))}
          {vorlage === 'vollmacht' && (
            <div className="card col"><h2 style={{ margin: 0 }}>Stellen</h2>
              {STELLEN.map(([k, l]) => <Check key={k} checked={d.stellen.includes(k)} onChange={(v) => speichern({ stellen: v ? [...d.stellen, k] : d.stellen.filter((x) => x !== k) })}>{l}</Check>)}
            </div>
          )}
          <div className="card col">
            <h2 style={{ margin: 0 }}>{variante === 'papier' ? 'Papier zum Mitnehmen' : 'Digital per E-Mail'}</h2>
            {variante === 'papier' ? <>
              <div className="small muted">Große Schrift und Unterschriftslinien für alle, die unterschreiben. Im Druckdialog „Als PDF speichern“ wählen, wenn es aufs Tablet soll.</div>
              <Btn p onClick={() => mitPruefung(drucken)}>Drucken / Als PDF speichern</Btn>
            </> : <>
              <div className="small muted">Je Unterzeichner ein persönlicher Entwurf unter „Freigaben“, mit dem Dokument als PDF im Anhang. Versand erst nach deinem Ja (im Prototyp simuliert).</div>
              <div className="row wrap"><span className="small muted">Anrede</span><Seg value={ansprache} onChange={setAnsprache} options={[['kontakt', 'wie am Kontakt'], ['sie', 'Sie'], ['du', 'Du']]} /></div>
              {unterzeichner.map((c) => <div key={c.id} className="small">• {c.name} · {form(mitAnsprache(c, ansprache)).modus === 'sie' ? 'Sie' : 'Du'} · {c.mails?.length ? c.mails[0] : 'keine Mail, geht per WhatsApp'}</div>)}
              {!unterzeichner.length && <div className="small muted">Noch keine Unterzeichner mit Kontakt am Objekt.</div>}
              <div className="row wrap"><Btn p disabled={!unterzeichner.length} onClick={() => mitPruefung(alsEntwurf)}>Als Entwurf unter „Freigaben“</Btn><Btn onClick={() => mitPruefung(drucken)}>Als PDF speichern</Btn></div>
            </>}
          </div>
          <div className="card col">
            <h2 style={{ margin: 0 }}>Zur Unterschrift vor Ort</h2>
            <div className="small muted">Öffnet das ausgefüllte Dokument im Unterschriften-Modul auf dem Tablet: Code an die Mailadresse, unterschreiben mit dem Finger, versiegeltes PDF mit Prüfprotokoll.</div>
            <div className="row wrap">{unterzeichner.map((c) => <Btn key={c.id} disabled={!c.mails?.length} title={c.mails?.length ? '' : 'Ohne Mailadresse kein Code: bitte auf Papier unterschreiben'} onClick={() => mitPruefung(() => vorOrt(c))}>✍ {c.name}</Btn>)}</div>
            {unterzeichner.some((c) => !c.mails?.length) && <div className="tiny muted">Ohne Mailadresse geht nur Papier ({unterzeichner.filter((c) => !c.mails?.length).map((c) => c.name).join(', ')}).</div>}
          </div>
        </div>
        <Blatt doc={doc} />
      </div>
      {frage && <Nachfrage d={d} frage={frage} setFrage={setFrage} onOk={(werte) => { speichern(werte); const a = frage.aktion; setFrage(null); setTimeout(a, 0); }} />}
    </div>
  );
}

function Nachfrage({ d, frage, setFrage, onOk }) {
  const felder = d.felder.filter((f) => f.key in frage.werte);
  const ok = felder.every((f) => !istLeer(frage.werte[f.key]));
  return (
    <Modal title="Bitte noch ergänzen" onClose={() => setFrage(null)} footer={<><Btn onClick={() => setFrage(null)}>Abbrechen</Btn><Btn p disabled={!ok} onClick={() => onOk(frage.werte)}>Übernehmen und weiter</Btn></>}>
      <p className="small" style={{ marginTop: 0 }}>Diese Pflichtangaben fehlen noch für den {d.vorlage.kurz}. Anschriften und Geburtsdaten merke ich mir am Kontakt, Grundbuchdaten am Objekt.</p>
      {felder.map((f) => (
        <label key={f.key} className={'ul-feld' + (istLeer(frage.werte[f.key]) ? ' fehlt' : '')}>
          <span className="small">{f.gruppe !== f.label ? f.gruppe + ': ' : ''}{f.label}</span>
          <input className="in" value={frage.werte[f.key]} placeholder={istLeer(f.auto) && f.auto ? String(f.auto) : ''} onChange={(e) => setFrage({ ...frage, werte: { ...frage.werte, [f.key]: e.target.value } })} />
        </label>
      ))}
    </Modal>
  );
}

// Die A4-Seite im Nordic-CI (Druck über eigenes Print-CSS, Präfix ul-)
function Blatt({ doc }) {
  const mark = (t) => String(t || '').split(/(\[[^\]]*\])/).map((x, i) => (/^\[.*\]$/.test(x) ? <mark key={i} className="ul-luecke">{x}</mark> : x));
  return (
    <article className={'ul-blatt ' + (doc.variante === 'papier' ? 'ul-papier' : 'ul-digital')} aria-label={doc.titel}>
      <header className="ul-kopf"><div className="ul-logo">N</div><div><div className="ul-marke">NORDIC IMMOBILIEN</div><div className="ul-unter">Nele König · Immobilienmaklerin</div></div></header>
      <h1 className="ul-titel">{doc.titel}</h1>
      <dl className="ul-angaben">{doc.kopf.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{mark(v)}</dd></div>)}</dl>
      {doc.bloecke.map((b, i) => (
        <section key={i} className="ul-block">
          {b.h && <h2>{b.h}</h2>}
          {b.text && <p>{mark(b.text)}</p>}
          {b.liste && <ul>{b.liste.map((x, j) => <li key={j}>{mark(x)}</li>)}</ul>}
          {b.tabelle && <table className="ul-tab"><thead><tr>{b.tabelle.kopf.map((k) => <th key={k}>{k}</th>)}</tr></thead><tbody>{b.tabelle.zeilen.map((z, j) => <tr key={j}>{z.map((x, k) => <td key={k}>{x || <span className="ul-linie" />}</td>)}</tr>)}</tbody></table>}
          {b.leer > 0 && Array.from({ length: doc.variante === 'papier' ? b.leer : Math.ceil(b.leer / 2) }, (_, j) => <div key={j} className="ul-schreiblinie" />)}
        </section>
      ))}
      <p className="ul-ortdatum">{mark(doc.ortDatum)}</p>
      <div className="ul-sigs">{doc.unterschriften.map((u, i) => <div key={i} className="ul-sig"><div className="ul-sig-linie" /><div className="ul-sig-name">{u.name || '______________________'}</div><div className="ul-sig-rolle">{u.rolle}</div></div>)}</div>
      <footer className="ul-fuss">{doc.fuss}</footer>
    </article>
  );
}
