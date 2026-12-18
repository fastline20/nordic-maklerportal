import { useState } from 'react';
import { useStore, kontakt, objekt } from '../store.jsx';
import { Btn, Field, Input, Area, Seg, Tag, PageHead, Select } from '../ui.jsx';
import { heute } from '../seed.js';
import { FASSUNGEN, fassungFuer, bausteinFuer, pruefeBaustein, standardBausteine } from '../lib/bausteine.js';
import { regelVorschlag } from '../lib/automationen.js';
import { mitFassung, fuelleBaustein } from '../lib/texte.js';
import { berichtFuer } from '../lib/wochenbericht.js';

// PropStack-Textbausteine: je Anlass eine Sie- und eine Du-Fassung mit der ID des Bausteins in PropStack.
export default function Textbausteine() {
  const { s, upd, go, toast } = useStore();
  const [sel, setSel] = useState(s.bausteine?.[0]?.anlass || null);
  const [probe, setProbe] = useState(s.contacts.find((c) => c.ansprache === 'du')?.id || s.contacts[0]?.id);
  const liste = s.bausteine || [];
  const b = bausteinFuer(liste, sel);
  const setz = (f, k, v) => upd((n) => { const x = bausteinFuer(n.bausteine, sel); x[f] = { ...x[f], [k]: v }; });
  const c = kontakt(s, probe);
  const o = s.objects.find((x) => x.status === 'Vermarktung') || s.objects[0];
  const fehlend = liste.filter((x) => pruefeBaustein(x).length).length;
  return (
    <div className="page">
      <div className="row noprint"><button className="mback" style={{ display: 'inline-flex' }} onClick={() => go('kommunikation')}>‹ Kommunikation</button></div>
      <PageHead title="Textbausteine Du und Sie" sub="PropStack verschickt über die Schnittstelle nur mit Textbausteinen. Deshalb gibt es je Anlass eine Sie- und eine Du-Fassung. Jeder Entwurf wählt die Fassung nach der Ansprache am Kontakt; im Entwurf lässt sie sich umschalten.">
        <Btn onClick={() => { if (!window.confirm('Alle Bausteine auf die Vorlage zurücksetzen? Eigene Änderungen gehen verloren.')) return; upd((n) => { n.bausteine = standardBausteine(); }); toast('Bausteine zurückgesetzt'); }}>Auf Vorlage zurücksetzen</Btn>
      </PageHead>
      {fehlend > 0 && <div className="note small">{fehlend} {fehlend === 1 ? 'Baustein hat' : 'Bausteine haben'} Hinweise (fehlende PropStack-ID oder falsche Anredeform). Die IDs „PS-…“ sind Platzhalter, bis PropStack angebunden ist.</div>}
      <div className="km-split">
        <div className="card pad0 list">
          {liste.map((x) => { const hw = pruefeBaustein(x); return (
            <div key={x.anlass} className={'li' + (x.anlass === sel ? ' on' : '')} onClick={() => setSel(x.anlass)}>
              <div className="grow"><div className="t">{x.name}</div><div className="tiny muted mono">Sie {x.sie.id || '–'} · Du {x.du.id || '–'}</div></div>
              {hw.length > 0 && <Tag c="gelb">{hw.length}</Tag>}
            </div>); })}
        </div>
        {b && <div className="col">
          <div className="card col">
            <Field label="Name des Anlasses"><Input value={b.name} onChange={(v) => upd((n) => { bausteinFuer(n.bausteine, sel).name = v; })} /></Field>
            <div className="km-paar">
              {FASSUNGEN.map(([f, label]) => (
                <div key={f} className="col" style={{ gap: 6 }}>
                  <div className="row sp"><b>{label}-Fassung</b><Tag c={f === 'du' ? 'gruen' : ''}>{label}</Tag></div>
                  <Field label="PropStack-Textbaustein-ID" hint="snippet_id aus PropStack, z. B. 48213"><Input value={b[f].id} onChange={(v) => setz(f, 'id', v)} placeholder="noch offen" /></Field>
                  <Field label="Text (wie in PropStack hinterlegt)"><Area rows={10} value={b[f].text} onChange={(v) => setz(f, 'text', v)} /></Field>
                </div>))}
            </div>
            {pruefeBaustein(b).map((h) => <div key={h} className="tiny" style={{ color: '#8A5A00' }}>⚠ {h}</div>)}
            <div className="tiny muted">Platzhalter: {'{anrede}'} {'{gruss}'} {'{vorname}'} {'{nachname}'} {'{objekt}'} {'{ort}'}, je nach Anlass auch {'{termin}'} {'{link}'} {'{frist}'} {'{bericht}'}.</div>
          </div>
          <div className="card col">
            <div className="row sp wrap"><b>Probe mit einem Kontakt</b><Select value={probe} onChange={setProbe} options={s.contacts.filter((x) => x.typ !== 'Partner' && !x.anonymisiert).map((x) => [x.id, `${x.name} (${fassungFuer(x) === 'du' ? 'Du' : 'Sie'})`])} style={{ width: 260 }} /></div>
            {c && <><div className="tiny muted">Gewählt wird automatisch: <b>{fassungFuer(c) === 'du' ? 'Du' : 'Sie'}</b> · PropStack-Baustein {b[fassungFuer(c)].id || 'noch ohne ID'}</div>
              <pre className="km-vorschau">{fuelleBaustein(b[fassungFuer(c)].text, { c, o, werte: { termin: 'morgen um 17 Uhr in Eckernförde', link: s.settings.bewertungsLink, frist: 'die Löschungsbewilligung fehlt noch', bericht: '…' } })}</pre></>}
          </div>
        </div>}
      </div>
    </div>
  );
}

// Zeile im Entwurf: „Fassung: Du · PropStack-Baustein PS-102“ mit Umschalter
export function FassungZeile({ e, onText }) {
  const { s, upd, toast } = useStore();
  if (!e.anlass || e.typ === 'aufgabe') return null;
  const c = kontakt(s, e.an);
  const f = e.fassungManuell ? e.fassung : fassungFuer(c);
  const b = bausteinFuer(s.bausteine, e.anlass);
  const id = b?.[f]?.id || '';
  const umschalten = (neu) => {
    if (neu === f) return;
    const sx = { ...s, contacts: s.contacts.map((x) => (x.id === e.an ? mitFassung(x, neu) : x)) };
    const o = objekt(s, e.objektId);
    const v = (e.auto && e.ref ? regelVorschlag(sx, e.auto, heute(), e.ref) : null) || (e.anlass === 'wochenbericht' && o && /^wb:/.test(e.ref || '') ? berichtFuer(sx, o, e.an, heute()) : null);
    const text = v?.text || (b ? fuelleBaustein(b[neu].text, { c: mitFassung(c, neu), o, kanal: e.kanal, werte: { link: s.settings.bewertungsLink } }) : null);
    upd((n) => { const x = n.entwuerfe.find((y) => y.id === e.id); x.fassung = neu; x.fassungManuell = true; x.bausteinId = b?.[neu]?.id || ''; if (text) x.text = text; });
    if (text) onText?.(text);
    toast(`Auf ${neu === 'du' ? 'Du' : 'Sie'} umgestellt${v ? '' : text ? ', Text aus dem Baustein' : ''}`);
  };
  return (
    <div className="km-fassung">
      <span>Fassung: <b>{f === 'du' ? 'Du' : 'Sie'}</b> · PropStack-Baustein <span className="mono">{id || 'noch ohne ID'}</span>{b ? ` (${b.name})` : ''}{e.fassungManuell ? ' · von Hand gewählt' : ''}</span>
      {e.status === 'offen' && <Seg value={f} onChange={umschalten} options={FASSUNGEN} />}
    </div>
  );
}
