import { useEffect, useRef, useState } from 'react';
import { useStore, kontakt, objekt, jetzt, uid, neuerEntwurf, eigentuemerVon, kaeuferVon } from '../store.jsx';
import { Btn, PageHead, Tag } from '../ui.jsx';
import { heute } from '../seed.js';

const ZAEHLER = ['Strom', 'Wasser', 'Gas', 'Wärmemengenzähler'];
const SCHLUESSEL = ['Haustür', 'Wohnungstür', 'Briefkasten', 'Keller', 'Garage', 'Fenstergriffe'];

// Foto verkleinern, damit es im Browser-Speicher Platz hat (im Echtbetrieb: verschlüsselte Ablage)
function verkleinern(datei, max = 720) {
  return new Promise((ok, fehler) => {
    const img = new Image();
    img.onload = () => {
      const f = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', 0.62));
    };
    img.onerror = fehler; img.src = URL.createObjectURL(datei);
  });
}

function FotoKnopf({ wert, set, label = 'Foto' }) {
  const ref = useRef();
  const { toast } = useStore();
  return (
    <>
      <input ref={ref} type="file" accept="image/*" capture="environment" hidden onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { set(await verkleinern(f)); } catch { toast('Foto konnte nicht gelesen werden'); } e.target.value = ''; }} />
      {wert ? <img src={wert} alt={label} className="ufoto" onClick={() => ref.current.click()} /> : <button className="btn sm" onClick={() => ref.current.click()}>📷 {label}</button>}
    </>
  );
}

export function Unterschrift({ wert, set, name }) {
  const c = useRef(), zeichnet = useRef(false), leer = useRef(true);
  useEffect(() => {
    const cv = c.current; const r = cv.getBoundingClientRect(); const d = devicePixelRatio || 1;
    cv.width = r.width * d; cv.height = r.height * d; const ctx = cv.getContext('2d'); ctx.scale(d, d); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = '#111';
  }, []);
  const pos = (e) => { const r = c.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (wert) return <div className="usig fertig"><img src={wert} alt={'Unterschrift ' + name} /><div className="row sp"><span className="tiny muted">{name}</span><button className="btn sm ghost" onClick={() => set(null)}>Neu</button></div></div>;
  return (
    <div className="usig">
      <canvas ref={c} aria-label={'Unterschriftfeld ' + name}
        onPointerDown={(e) => { zeichnet.current = true; c.current.setPointerCapture(e.pointerId); const ctx = c.current.getContext('2d'); ctx.beginPath(); ctx.moveTo(...pos(e)); }}
        onPointerMove={(e) => { if (!zeichnet.current) return; const ctx = c.current.getContext('2d'); ctx.lineTo(...pos(e)); ctx.stroke(); leer.current = false; }}
        onPointerUp={() => { zeichnet.current = false; }} />
      <div className="row sp"><span className="tiny muted">{name} unterschreibt hier</span><span className="row"><button className="btn sm ghost" onClick={() => { const ctx = c.current.getContext('2d'); ctx.clearRect(0, 0, c.current.width, c.current.height); leer.current = true; }}>Löschen</button><button className="btn sm p" onClick={() => { if (!leer.current) set(c.current.toDataURL('image/png')); }}>Übernehmen</button></span></div>
    </div>
  );
}

export default function Uebergabe() {
  const { s, route, go } = useStore();
  const o = objekt(s, route.id);
  if (o) return <Protokoll o={o} />;
  const liste = s.objects.filter((x) => ['Reserviert', 'Notar', 'Verkauft'].includes(x.status));
  return (
    <div className="page">
      <PageHead title="Übergabeprotokolle" sub="Zählerstände mit Foto, Schlüssel, Mängel und Unterschrift beider Seiten. Danach als PDF; die Zusendung an Käufer und Verkäufer liegt als Entwurf bereit." />
      <div className="card pad0 list">{liste.map((x) => { const u = s.uebergaben[x.id]; return (
        <div key={x.id} className="li" onClick={() => go('uebergabe', x.id)}><b className="mono">{x.id}</b><div className="grow"><div className="t">{x.titel}</div><div className="small muted">{x.ort} · {x.status}</div></div>{u?.abgeschlossen ? <Tag c="gruen">abgeschlossen</Tag> : u ? <Tag c="gelb">begonnen</Tag> : <Tag>neu</Tag>}</div>); })}</div>
    </div>
  );
}

function Protokoll({ o }) {
  const { s, upd, go, toast, log } = useStore();
  const leer = { datum: heute(), zaehler: ZAEHLER.slice(0, o.art === 'Etagenwohnung' ? 2 : 3).map((art) => ({ art, nummer: '', stand: '', foto: null })), schluessel: SCHLUESSEL.slice(0, 3).map((art) => ({ art, anzahl: 2 })), maengel: [], unterschriften: {}, bemerkung: '' };
  const u = s.uebergaben[o.id] || leer;
  const set = (fn) => upd((n) => { const x = n.uebergaben[o.id] ||= structuredClone(leer); fn(x); });
  const verk = eigentuemerVon(s, o), kaeu = kaeuferVon(s, o);
  const nameV = verk.map((id) => kontakt(s, id)?.name).join(', ') || o.kaufvertrag?.verkaeufer || 'Verkäufer', nameK = kaeu.map((id) => kontakt(s, id)?.name).join(', ') || o.kaufvertrag?.kaeufer || 'Käufer';
  const fehlt = [!u.zaehler.every((z) => z.stand) && 'Zählerstände', !u.unterschriften.v && 'Unterschrift Verkäufer', !u.unterschriften.k && 'Unterschrift Käufer'].filter(Boolean);
  const abschliessen = () => {
    set((x) => { x.abgeschlossen = jetzt(); });
    upd((n) => { for (const cid of [...verk, ...kaeu]) neuerEntwurf(n, { auto: 'uebergabe', ref: `uebergabe:${o.id}:${cid}`, kanal: 'Mail', an: cid, objektId: o.id, betreff: `Übergabeprotokoll ${o.titel}`, text: `Guten Tag ${kontakt(n, cid)?.name},\n\nanbei das Übergabeprotokoll vom ${new Date(u.datum + 'T12:00').toLocaleDateString('de-DE')} mit allen Zählerständen, Schlüsseln und Fotos. Bitte melden Sie die Zählerstände bei den Versorgern um.\n\nViele Grüße\nNele` }); });
    log(`Übergabe ${o.id} abgeschlossen`, ['uebergabe', o.id]);
    toast('Protokoll abgeschlossen; Zusendung an beide Seiten liegt unter „Freigaben“');
  };
  const zu = !!u.abgeschlossen;
  return (
    <div className="page bmodus uebergabe">
      <button className="mback noprint" style={{ display: 'inline-flex' }} onClick={() => go('uebergabe')}>‹ Übergaben</button>
      <div className="row sp wrap"><div><div className="small muted">Übergabeprotokoll · {new Date(u.datum + 'T12:00').toLocaleDateString('de-DE')}</div><h1>{o.titel}</h1><div className="small">{o.id} · {o.adresse}</div><div className="small">Verkäufer: {nameV} · Käufer: {nameK}</div></div>
        <div className="row noprint">{zu && <Tag c="gruen">abgeschlossen {u.abgeschlossen}</Tag>}<Btn onClick={() => window.print()}>Drucken / PDF</Btn></div></div>

      <div className="card"><h2>Zählerstände</h2>
        {u.zaehler.map((z, i) => <div key={i} className="uzeile">
          <b style={{ minWidth: 110 }}>{z.art}</b>
          <input className="in" disabled={zu} value={z.nummer} onChange={(e) => set((x) => { x.zaehler[i].nummer = e.target.value; })} placeholder="Zählernummer" />
          <input className="in" disabled={zu} inputMode="decimal" value={z.stand} onChange={(e) => set((x) => { x.zaehler[i].stand = e.target.value; })} placeholder="Stand" />
          {!zu || z.foto ? <FotoKnopf wert={z.foto} set={(v) => !zu && set((x) => { x.zaehler[i].foto = v; })} /> : null}
        </div>)}
        {!zu && <div className="row wrap noprint" style={{ marginTop: 8 }}>{ZAEHLER.filter((a) => !u.zaehler.some((z) => z.art === a)).map((a) => <button key={a} className="btn sm ghost" onClick={() => set((x) => { x.zaehler.push({ art: a, nummer: '', stand: '', foto: null }); })}>+ {a}</button>)}</div>}
      </div>

      <div className="card"><h2>Schlüssel</h2>
        {u.schluessel.map((k, i) => <div key={i} className="uzeile"><b style={{ minWidth: 110 }}>{k.art}</b>
          <div className="row"><button className="btn sm" disabled={zu} onClick={() => set((x) => { x.schluessel[i].anzahl = Math.max(0, k.anzahl - 1); })}>−</button><b className="mono" style={{ width: 24, textAlign: 'center' }}>{k.anzahl}</b><button className="btn sm" disabled={zu} onClick={() => set((x) => { x.schluessel[i].anzahl = k.anzahl + 1; })}>+</button></div></div>)}
        {!zu && <div className="row wrap noprint" style={{ marginTop: 8 }}>{SCHLUESSEL.filter((a) => !u.schluessel.some((z) => z.art === a)).map((a) => <button key={a} className="btn sm ghost" onClick={() => set((x) => { x.schluessel.push({ art: a, anzahl: 1 }); })}>+ {a}</button>)}</div>}
      </div>

      <div className="card"><div className="row sp"><h2 style={{ margin: 0 }}>Mängel und Hinweise</h2>{!zu && <Btn sm onClick={() => set((x) => { x.maengel.push({ id: uid('m'), text: '', foto: null }); })}>+ Mangel</Btn>}</div>
        {!u.maengel.length && <div className="small muted" style={{ marginTop: 8 }}>Keine Mängel festgestellt.</div>}
        {u.maengel.map((m, i) => <div key={m.id} className="uzeile"><input className="in" disabled={zu} value={m.text} onChange={(e) => set((x) => { x.maengel[i].text = e.target.value; })} placeholder="z. B. Kratzer Parkett Wohnzimmer" />{(!zu || m.foto) && <FotoKnopf wert={m.foto} set={(v) => !zu && set((x) => { x.maengel[i].foto = v; })} />}{!zu && <button className="btn sm ghost" aria-label="Mangel entfernen" onClick={() => set((x) => { x.maengel.splice(i, 1); })}>✕</button>}</div>)}
        <textarea className="in" rows={2} disabled={zu} style={{ marginTop: 10 }} value={u.bemerkung} onChange={(e) => set((x) => { x.bemerkung = e.target.value; })} placeholder="Sonstiges (übergebene Unterlagen, Absprachen)" />
      </div>

      <div className="card"><h2>Unterschriften</h2>
        <div className="g2">
          <div><div className="small muted">Verkäufer</div><Unterschrift name={nameV} wert={u.unterschriften.v} set={(v) => !zu && set((x) => { x.unterschriften.v = v; })} /></div>
          <div><div className="small muted">Käufer</div><Unterschrift name={nameK} wert={u.unterschriften.k} set={(v) => !zu && set((x) => { x.unterschriften.k = v; })} /></div>
        </div>
      </div>
      {!zu && <div className="noprint">{fehlt.length > 0 && <div className="small muted" style={{ marginBottom: 6 }}>Es fehlt noch: {fehlt.join(', ')}</div>}<Btn p disabled={fehlt.length > 0} onClick={abschliessen}>Übergabe abschließen</Btn></div>}
    </div>
  );
}
