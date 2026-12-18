import { useRef, useState } from 'react';
import { useStore, kontakt, objekt, jetzt, uid, neuerEntwurf } from '../store.jsx';
import { Btn, PageHead, Tag, Seg, tagLabel } from '../ui.jsx';
import { heute, addTage } from '../seed.js';
import { scoreInteressent } from '../lib/extras.js';
import { besichtigungsBericht } from '../lib/texte.js';
import { besichtigungUebernahme } from '../lib/unterlagen.js';

const CHECKLISTE = ['Licht an, lüften, Heizung warm', 'Exposés, Grundrisse und Energieausweis dabei', 'Energieausweis gezeigt (Pflicht nach § 87 GEG)', 'Provision und Widerrufsbelehrung angesprochen', 'Anwesenheit erfasst (Datenschutzhinweis gegeben)', 'Fenster, Türen und Licht zum Schluss geprüft'];

// Besichtigungsmodus fürs Handy: Checkliste, Interessenten abhaken, Sprachnotiz je Person, danach Protokoll.
export default function Besichtigung() {
  const { s, route } = useStore();
  const e = s.events.find((x) => x.id === route.id);
  return e ? <Modus e={e} /> : <Liste />;
}

function Liste() {
  const { s, go } = useStore();
  const h = heute();
  const liste = s.events.filter((e) => e.typ === 'Besichtigung' && e.tag >= addTage(h, -3) && e.tag <= addTage(h, 7)).sort((a, b) => (a.tag + a.start).localeCompare(b.tag + b.start));
  return (
    <div className="page">
      <PageHead title="Besichtigungen" sub="Vor Ort auf dem Handy: Checkliste, Anwesenheit, Eindruck und Sprachnotiz je Person. Danach entsteht das Protokoll von selbst." />
      <div className="card pad0 list">{liste.map((e) => { const p = s.besichtigungsProtokolle.find((x) => x.eventId === e.id); return (
        <div key={e.id} className="li" onClick={() => go('besichtigung', e.id)}><b className="mono" style={{ width: 92 }}>{e.tag === h ? 'heute' : tagLabel(e.tag)} {e.start}</b><div className="grow"><div className="t">{e.titel}</div><div className="small muted">{(e.teilnehmer || []).length} Interessenten · {e.ort}</div></div>{p ? <Tag c="gruen">Protokoll</Tag> : e.status === 'abgesagt' ? <Tag c="rot">abgesagt</Tag> : <Tag>starten</Tag>}</div>); })}
        {!liste.length && <div className="empty">Keine Besichtigungen in den nächsten Tagen</div>}</div>
    </div>
  );
}

function Modus({ e }) {
  const { s, upd, go, toast, log } = useStore();
  const o = objekt(s, e.objektId);
  const fertig = s.besichtigungsProtokolle.find((x) => x.eventId === e.id);
  const ent = s.besichtigungsEntwurf?.[e.id] || { check: [], personen: (e.teilnehmer || []).map((cid) => ({ contactId: cid, da: false, interesse: 0, notiz: '' })) };
  const setE = (fn) => upd((n) => { n.besichtigungsEntwurf ||= {}; const x = n.besichtigungsEntwurf[e.id] ||= structuredClone(ent); fn(x); });
  const [gast, setGast] = useState('');
  const [gastKontakt, setGastKontakt] = useState('');
  if (fertig) return <Protokoll p={fertig} e={e} o={o} />;
  const abschliessen = () => {
    const p = { id: uid('bp'), eventId: e.id, objektId: e.objektId, datum: e.tag, start: e.start, check: ent.check, personen: structuredClone(ent.personen), erstellt: jetzt() };
    // P8: Teilnehmer als Interessenten übernehmen, je Person „Unterlagen nach der Besichtigung“ als Entwurf
    const ueb = besichtigungUebernahme(s, p, { uid, h: heute() });
    for (const k of ueb.neueKontakte) p.personen[k.besuchIndex].contactId = k.c.id;
    upd((n) => {
      n.contacts.push(...ueb.neueKontakte.map((k) => k.c));
      const obj = n.objects.find((x) => x.id === e.objektId); if (obj) obj.beteiligte.push(...ueb.beteiligungen);
      for (const x of ueb.entwuerfe) neuerEntwurf(n, x);
      n.besichtigungsProtokolle.unshift(p);
      const ob = n.objects.find((x) => x.id === e.objektId); if (ob) ob.besichtigungen += p.personen.filter((x) => x.da).length;
      for (const x of p.personen.filter((y) => y.da && y.contactId)) { const c = n.contacts.find((y) => y.id === x.contactId); if (c && c.typ !== 'Käufer') c.status = 'Besichtigt'; }
      delete n.besichtigungsEntwurf[e.id];
    });
    log(`Besichtigungsprotokoll ${e.titel}: ${p.personen.filter((x) => x.da).length} Besucher`, ['besichtigung', e.id]);
    toast(`Protokoll erstellt; ${ueb.beteiligungen.length} als Interessenten am Objekt${ueb.neueKontakte.length ? ` (${ueb.neueKontakte.length} neu angelegt)` : ''}, ${ueb.entwuerfe.length} Entwürfe „Unterlagen nach der Besichtigung“ unter Freigaben`, ueb.entwuerfe.length ? { label: 'Freigaben', fn: () => go('freigaben') } : undefined);
  };
  const da = ent.personen.filter((x) => x.da).length;
  return (
    <div className="page bmodus">
      <button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('besichtigung')}>‹ Besichtigungen</button>
      <div><div className="small muted">{e.tag === heute() ? 'heute' : tagLabel(e.tag)} · {e.start} Uhr · {e.dauer} Min.</div><h1>{e.titel}</h1><div className="small">{o?.id} {o?.titel} · {o?.adresse}</div></div>
      {e.vorbereitung && <div className="note small">{e.vorbereitung}</div>}
      <div className="card"><h2>Checkliste</h2>
        {CHECKLISTE.map((l, i) => <label key={i} className="bcheck"><input type="checkbox" checked={ent.check.includes(i)} onChange={(ev) => setE((x) => { x.check = ev.target.checked ? [...x.check, i] : x.check.filter((y) => y !== i); })} /><span>{l}</span></label>)}
      </div>
      <div className="card"><div className="row sp"><h2 style={{ margin: 0 }}>Interessenten</h2><span className="small muted">{da} von {ent.personen.length} da</span></div>
        {ent.personen.map((p, i) => <Person key={i} p={p} set={(fn) => setE((x) => fn(x.personen[i]))} />)}
        <div className="row wrap" style={{ marginTop: 10 }}><input className="in" style={{ flex: '1 1 160px' }} value={gast} onChange={(ev) => setGast(ev.target.value)} placeholder="Weitere Person (Name)" /><input className="in" style={{ flex: '1 1 160px' }} value={gastKontakt} onChange={(ev) => setGastKontakt(ev.target.value)} placeholder="Mail oder Telefon (optional)" /><Btn disabled={!gast} onClick={() => { setE((x) => { x.personen.push({ name: gast, kontakt: gastKontakt.trim(), da: true, interesse: 0, notiz: '' }); }); setGast(''); setGastKontakt(''); }}>+</Btn></div>
        <div className="tiny muted" style={{ marginTop: 4 }}>Beim Abschluss werden alle Anwesenden Interessenten am Objekt; neue Personen bekommen einen Kontakt.</div>
      </div>
      <Btn p onClick={abschliessen} disabled={!da}>Besichtigung abschließen und Protokoll erstellen</Btn>
    </div>
  );
}

function Person({ p, set }) {
  const { s, toast } = useStore();
  const c = p.contactId ? kontakt(s, p.contactId) : null;
  const sc = c ? scoreInteressent(s, c.id) : null;
  const [hoert, setHoert] = useState(false);
  const rec = useRef(null);
  const diktat = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('Spracheingabe kann dieser Browser nicht. In Chrome und Safari geht es.'); return; }
    if (hoert) { rec.current?.stop(); return; }
    const r = new SR(); r.lang = 'de-DE'; r.interimResults = false;
    r.onresult = (ev) => { const t = [...ev.results].map((x) => x[0].transcript).join(' '); set((x) => { x.notiz = (x.notiz ? x.notiz + ' ' : '') + t; }); };
    r.onend = () => setHoert(false); r.onerror = () => { setHoert(false); toast('Mikrofon nicht verfügbar'); };
    rec.current = r; r.start(); setHoert(true);
  };
  return (
    <div className={'bperson' + (p.da ? ' da' : '')}>
      <div className="row">
        <button className={'bda' + (p.da ? ' on' : '')} onClick={() => set((x) => { x.da = !x.da; })} aria-pressed={p.da} aria-label={(c?.name || p.name) + ' anwesend'}>{p.da ? '✓' : ''}</button>
        <div className="grow"><div className="t">{c?.name || p.name}</div>{c && <div className="tiny muted">{c.phones[0] ? <a href={'tel:' + c.phones[0].replace(/\s/g, '')} onClick={(ev) => ev.stopPropagation()}>{c.phones[0]}</a> : ''}{sc ? ` · Score ${sc.punkte} (${sc.stufe})` : ''}</div>}</div>
      </div>
      {p.da && <>
        <div className="row wrap" style={{ marginTop: 8, gap: 6 }}><span className="small muted">Interesse</span><Seg value={String(p.interesse || '')} onChange={(v) => set((x) => { x.interesse = Number(v); })} options={['1', '2', '3', '4', '5']} /></div>
        <div className="row" style={{ marginTop: 8, alignItems: 'flex-start' }}>
          <textarea className="in" rows={2} value={p.notiz} onChange={(ev) => set((x) => { x.notiz = ev.target.value; })} placeholder="Eindruck, Fragen, nächster Schritt" />
          <button className={'btn mic' + (hoert ? ' on' : '')} onClick={diktat} aria-label="Sprachnotiz">🎙</button>
        </div>
      </>}
    </div>
  );
}

function Protokoll({ p, e, o }) {
  const { s, upd, go, toast } = useStore();
  const eigentuemer = o.beteiligte.filter((b) => b.rolle === 'Eigentümer').flatMap((b) => (b.ref.startsWith('p') ? (s.parties.find((x) => x.id === b.ref)?.members || []).map((m) => m.contactId) : [b.ref]));
  const text = `Besichtigung ${o.titel} am ${new Date(p.datum + 'T12:00').toLocaleDateString('de-DE')} um ${p.start} Uhr\n\n` + p.personen.map((x) => { const c = x.contactId ? kontakt(s, x.contactId) : null; return `${c?.name || x.name}: ${x.da ? `da, Interesse ${x.interesse || '–'} von 5${x.notiz ? ', ' + x.notiz : ''}` : 'nicht erschienen'}`; }).join('\n') + `\n\nCheckliste: ${p.check.length} von ${CHECKLISTE.length} Punkten erledigt.`;
  const anEigentuemer = () => {
    upd((n) => { for (const cid of eigentuemer) n.entwuerfe.unshift({ id: uid('ew'), auto: 'bericht', ref: `besprot:${p.id}:${cid}`, kanal: 'Mail', an: cid, objektId: o.id, betreff: `Rückmeldung zur Besichtigung ${o.titel}`, text: besichtigungsBericht({ c: kontakt(s, cid), o, e: { tag: p.datum, start: p.start }, h: heute(), besucher: p.personen.filter((x) => x.da).length, stimmen: p.personen.filter((x) => x.da && x.notiz).map((x) => x.notiz) }), erstellt: jetzt(), status: 'offen' }); });
    toast(eigentuemer.length === 1 ? 'Entwurf an den Eigentümer liegt unter „Freigaben“' : `${eigentuemer.length} Entwürfe an die Eigentümer liegen unter „Freigaben“`);
  };
  return (
    <div className="page bmodus">
      <button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('besichtigung')}>‹ Besichtigungen</button>
      <div className="row sp wrap"><div><div className="small muted">Protokoll · erstellt {p.erstellt}</div><h1>{e.titel}</h1></div><div className="row noprint"><Btn onClick={() => window.print()}>Drucken / PDF</Btn><Btn p onClick={anEigentuemer}>An Eigentümer (Entwurf)</Btn></div></div>
      <div className="card pad0 tscroll"><table className="t"><thead><tr><th>Person</th><th>da</th><th>Interesse</th><th>Notiz</th></tr></thead><tbody>
        {p.personen.map((x, i) => { const c = x.contactId ? kontakt(s, x.contactId) : null; return <tr key={i} className={c ? 'click' : ''} onClick={() => c && go('kontakte', c.id)}><td>{c?.name || x.name}</td><td>{x.da ? '✓' : '–'}</td><td>{x.interesse ? x.interesse + ' / 5' : '–'}</td><td style={{ whiteSpace: 'normal' }}>{x.notiz}</td></tr>; })}
      </tbody></table></div>
      <pre className="small muted" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>{text}</pre>
    </div>
  );
}
