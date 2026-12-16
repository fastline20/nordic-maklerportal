import { useEffect, useRef, useState } from 'react';
import { useStore, objekt, uid, jetzt, refName } from '../store.jsx';
import { Btn, Field, Input, Select, Area, Seg, Tag, PageHead, Check, eur } from '../ui.jsx';
import { ablegen, oeffnen } from '../lib/tresor.js';
import { heute } from '../seed.js';

const LAGE = { Eckernförde: 'Eckernförde liegt direkt an der Ostsee, mit Strand, Hafen und lebendiger Altstadt. Kiel ist in 30 Minuten erreichbar, Schulen, Ärzte und Einkauf liegen im Ort.', Kiel: 'Die Landeshauptstadt bietet Universität, Kliniken, Kultur und die Kieler Förde. Der Düsternbrooker Weg gehört zu den gefragten Adressen am Wasser.', Rendsburg: 'Rendsburg liegt zentral zwischen Kiel und Flensburg am Nord-Ostsee-Kanal. A7 und Bahnhof sind schnell erreichbar; Kitas, Schulen und Einkauf gibt es in der Nähe.', Gettorf: 'Gettorf im Dänischen Wohld verbindet Ortsruhe mit kurzer Fahrt nach Kiel und Eckernförde; Bahnhof, Grundschule und Einkauf im Ort.' };

function texte(o, ton) {
  const kurz = ton === 'kurz';
  const emo = ton === 'emotional';
  return {
    titel: emo ? `${o.titel}: Ankommen in ${o.ort}` : `${o.art} in ${o.ort}${o.wf ? `, ${o.wf} m²` : ''}`,
    einleitung: kurz ? `${o.art}, ${o.zimmer || ''} Zimmer, ${o.wf ? o.wf + ' m² Wohnfläche, ' : ''}${o.grund ? o.grund + ' m² Grundstück' : ''}.` : emo ? `${o.beschreibung} Hier beginnt der Tag mit Licht im Wohnzimmer und endet im eigenen Garten. Ein Zuhause, das sofort bewohnbar ist und noch Raum für eigene Ideen lässt.` : `${o.beschreibung} Das Haus wurde ${o.baujahr || '–'} gebaut und laufend instand gehalten.`,
    lage: LAGE[o.ort] || '',
    ausstattung: kurz ? 'Einbauküche, Gäste-WC, Garten.' : '• Helle Räume mit großen Fenstern\n• Einbauküche\n• Tageslichtbad und Gäste-WC\n• Garten mit Terrasse\n• Stellplatz bzw. Garage',
    sonstiges: `Käuferprovision: ${o.provision}. Das Exposé ist nur für den Empfänger bestimmt; es gelten die Widerrufsbelehrung und die AGB der Nordic Immobilien GmbH.`
  };
}

function Bild({ id }) {
  const [url, setUrl] = useState(null);
  useEffect(() => { let u; oeffnen(id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } }); return () => u && URL.revokeObjectURL(u); }, [id]);
  return url ? <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} /> : <div style={{ width: '100%', height: '100%', background: '#eef2f2', borderRadius: 8 }} />;
}

export default function Expose() {
  const { s, upd, go, route, toast, log } = useStore();
  const objId = objekt(s, route.id) ? route.id : 'NI-1042';
  const o = objekt(s, objId);
  const e = s.exposes[objId];
  const [ton, setTon] = useState('sachlich');
  const ref = useRef();
  const erzeugen = () => { upd((n) => { n.exposes[objId] = { ...texte(o, ton), bilder: n.exposes[objId]?.bilder || [], status: 'Entwurf', ton }; }); log(`Exposé ${objId} entworfen (${ton})`, ['expose', objId]); toast('Entwurf der Assistentin aus den Objektdaten erstellt; bitte prüfen'); };
  const set = (k) => (v) => upd((n) => { n.exposes[objId][k] = v; });
  const bilder = async (fl) => { for (const f of fl) { const id = uid('f'); const info = await ablegen(id, f); upd((n) => { n.exposes[objId].bilder.push(id); n.files.unshift({ id, name: f.name, typ: 'Foto', groesse: info.groesse, hash: info.hash, echt: true, sensibel: false, links: [['objekt', objId]], quelle: 'Exposé-Studio', freigabe: 'öffentlich im Exposé', frist: 'mit dem Objekt', ki: true, erstellt: heute(), protokoll: [jetzt() + ' abgelegt'] }); }); } toast('Bilder verschlüsselt abgelegt und eingefügt'); };
  const pflicht = o ? [
    ['Energieausweis: Art, Kennwert, Energieträger, Baujahr, Klasse (GEG § 87)', !/fehlt|unbekannt/.test(o.energie) || o.art === 'Grundstück'],
    ['Kaufpreis', !!o.preis], ['Käuferprovision angegeben', !!o.provision], ['Widerrufsbelehrung beigefügt', true], ['Adresse nur ungefähr (Schutz der Eigentümer)', true], ['Mindestens 5 Bilder', (e?.bilder?.length || 0) >= 5]
  ] : [];
  const portal = e ? `${e.titel}\n\n${e.einleitung}\n\nLage\n${e.lage}\n\nAusstattung\n${e.ausstattung}` : '';
  return (
    <div className="page">
      <PageHead title="Exposé-Studio" sub="Exposé aus den Objektdaten: Texte entwerfen, Bilder einfügen, Pflichtangaben prüfen, Freigabe holen, drucken.">
        <Select value={objId} onChange={(v) => go('expose', v)} options={s.objects.map((x) => [x.id, x.id + ' ' + x.titel])} />
        <Seg value={ton} onChange={setTon} options={[['sachlich', 'Sachlich'], ['emotional', 'Emotional'], ['kurz', 'Kurz']]} />
        <Btn p onClick={erzeugen}>{e ? 'Neu entwerfen' : '✦ Entwurf erstellen'}</Btn>
      </PageHead>
      {!e ? <div className="card empty">Noch kein Exposé für {objId}. „Entwurf erstellen“ schreibt Texte aus den Objektdaten.</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 420px) 1fr', gap: 16, alignItems: 'start' }}>
          <div className="col noprint">
            <div className="card col">
              <div className="row sp"><Tag c={e.status === 'freigegeben' ? 'gruen' : e.status === 'beim Eigentümer' ? 'gelb' : 'grau'}>{e.status}</Tag>
                <div className="row">{e.status === 'Entwurf' && <Btn sm onClick={() => { set('status')('beim Eigentümer'); const eig = o.beteiligte.filter((b) => b.rolle === 'Eigentümer').map((b) => refName(s, b.ref)).join(', '); toast(`Zur Freigabe an ${eig || 'Eigentümer'} gesendet (simuliert)`); }}>Zur Freigabe senden</Btn>}{e.status === 'beim Eigentümer' && <Btn sm onClick={() => { set('status')('freigegeben'); toast('Eigentümer hat freigegeben (simuliert)'); }}>Freigabe simulieren</Btn>}</div></div>
              <Field label="Titel"><Input value={e.titel} onChange={set('titel')} /></Field>
              <Field label="Einleitung"><Area rows={5} value={e.einleitung} onChange={set('einleitung')} /></Field>
              <Field label="Lage"><Area rows={4} value={e.lage} onChange={set('lage')} /></Field>
              <Field label="Ausstattung"><Area rows={5} value={e.ausstattung} onChange={set('ausstattung')} /></Field>
              <Field label="Sonstiges und Provision"><Area rows={3} value={e.sonstiges} onChange={set('sonstiges')} /></Field>
            </div>
            <div className="card col"><h2>Bilder ({e.bilder.length})</h2><Btn onClick={() => ref.current.click()}>Bilder hinzufügen</Btn><input ref={ref} type="file" accept="image/*" multiple hidden onChange={(ev) => { bilder([...ev.target.files]); ev.target.value = ''; }} />
              <div className="g3">{e.bilder.map((id, i) => <div key={id} style={{ position: 'relative', height: 70 }}><Bild id={id} /><button className="btn sm" style={{ position: 'absolute', top: 2, right: 2 }} onClick={() => upd((n) => { n.exposes[objId].bilder.splice(i, 1); })}>✕</button></div>)}</div></div>
            <div className="card col"><h2>Pflichtangaben</h2>{pflicht.map(([l, ok]) => <div key={l} className="row small"><span style={{ color: ok ? '#1E6B3A' : '#B3261E', fontWeight: 700 }}>{ok ? '✓' : '!'}</span>{l}</div>)}</div>
            <div className="card col"><h2>Portaltext</h2><div className="small muted">{portal.length} von 3.000 Zeichen (ImmoScout24-Freitext)</div><Btn sm onClick={() => { navigator.clipboard?.writeText(portal); toast('Portaltext kopiert'); }}>Kopieren</Btn></div>
          </div>
          <div className="card" style={{ maxWidth: 820 }}>
            <div className="row sp noprint" style={{ marginBottom: 10 }}><span className="small muted">Vorschau im Nordic-Design</span><Btn p onClick={() => window.print()}>Drucken / PDF</Btn></div>
            <div style={{ background: '#1F6F77', color: '#fff', padding: '18px 22px', borderRadius: 10 }}><div className="small" style={{ opacity: 0.8 }}>NORDIC IMMOBILIEN · {o.id}</div><div style={{ fontSize: 24, fontWeight: 600 }}>{e.titel}</div><div>{o.ort}{o.preis ? ' · ' + eur(o.preis) : ''}</div></div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8, height: 260, margin: '12px 0' }}>
              {e.bilder[0] ? <Bild id={e.bilder[0]} /> : <div style={{ background: 'linear-gradient(135deg,#3FABB5,#14555C)', borderRadius: 8, display: 'grid', placeItems: 'center', color: '#fff' }}>Titelbild</div>}
              <div style={{ display: 'grid', gridTemplateRows: '1fr 1fr', gap: 8 }}>{[1, 2].map((i) => e.bilder[i] ? <Bild key={i} id={e.bilder[i]} /> : <div key={i} style={{ background: '#E6F4F5', borderRadius: 8 }} />)}</div>
            </div>
            <div className="g4" style={{ margin: '8px 0 14px' }}>{[['Wohnfläche', o.wf ? o.wf + ' m²' : '–'], ['Zimmer', o.zimmer || '–'], ['Grundstück', o.grund ? o.grund + ' m²' : '–'], ['Baujahr', o.baujahr || '–']].map(([k, v]) => <div key={k} className="kpi"><span>{k}</span><b style={{ fontSize: 18 }}>{v}</b></div>)}</div>
            <p style={{ whiteSpace: 'pre-wrap' }}>{e.einleitung}</p>
            <h2>Lage</h2><p style={{ whiteSpace: 'pre-wrap' }}>{e.lage}</p>
            <h2>Ausstattung</h2><p style={{ whiteSpace: 'pre-wrap' }}>{e.ausstattung}</p>
            <h2>Energie</h2><p>{o.energie}</p>
            <p className="small muted" style={{ whiteSpace: 'pre-wrap' }}>{e.sonstiges}</p>
          </div>
        </div>
      )}
    </div>
  );
}
