import { useStore, kontakt, neuerEntwurf, personenVonObjekt } from '../store.jsx';
import { Btn, PageHead, Tag, Input } from '../ui.jsx';
import { heute } from '../seed.js';
import { tageZwischen, vorname } from '../lib/extras.js';
import { empfehlungText } from '../lib/texte.js';

const STATUS = { offen: ['', 'noch nicht gefragt'], gefragt: ['gelb', 'gefragt'], bewertet: ['gruen', 'Bewertung erhalten'], empfohlen: ['gruen', 'hat empfohlen'], nein: ['grau', 'möchte nicht'] };

// 8 · Empfehlungs- und Bewertungsmanagement: nach Abschluss um eine Google-Bewertung bitten, Empfehlungen festhalten
export default function Empfehlungen() {
  const { s, upd, toast, go } = useStore();
  const h = heute();
  const kandidaten = [];
  for (const o of s.objects.filter((x) => ['Notar', 'Verkauft'].includes(x.status))) {
    for (const p of personenVonObjekt(s, o).filter((x) => ['Eigentümer', 'Käufer'].includes(x.rolle))) {
      if (!kandidaten.some((k) => k.cid === p.contactId)) kandidaten.push({ cid: p.contactId, rolle: p.rolle, o });
    }
  }
  for (const cid of Object.keys(s.empfehlungen)) if (!kandidaten.some((k) => k.cid === cid)) kandidaten.push({ cid, rolle: kontakt(s, cid)?.typ, o: null });
  const setSt = (cid, status) => upd((n) => { n.empfehlungen[cid] = { ...(n.empfehlungen[cid] || {}), status, datum: h }; });
  const bitten = (k) => {
    const c = kontakt(s, k.cid);
    upd((n) => { neuerEntwurf(n, { auto: 'anlaesse', ref: `bewertung:${k.cid}:${h}`, kanal: 'WhatsApp', an: k.cid, objektId: k.o?.id || null, betreff: `Bitte um Bewertung (${c.name})`, text: empfehlungText({ c, o: k.o, rolle: k.rolle, link: n.settings.bewertungsLink }) }); n.empfehlungen[k.cid] = { status: 'gefragt', datum: h }; });
    toast('Bitte um Bewertung liegt als Entwurf unter „Freigaben“');
  };
  const herkunft = s.contacts.filter((c) => /empfehlung/i.test(c.quelle || ''));
  const zaehl = (st) => kandidaten.filter((k) => (s.empfehlungen[k.cid]?.status || 'offen') === st).length;
  return (
    <div className="page">
      <PageHead title="Empfehlungen und Bewertungen" sub="Nach Notar oder Übergabe um eine Google-Bewertung bitten. Neue Kontakte mit der Quelle „Empfehlung“ werden hier gezählt." />
      <div className="card row wrap small" style={{ gap: 8 }}>
        <b>Automatisch nach dem Notartermin:</b><Input type="number" min={0} style={{ width: 70 }} value={s.settings.bewertungNachTagen ?? 7} onChange={(v) => upd((n) => { n.settings.bewertungNachTagen = Math.max(0, Number(v) || 0); })} />
        <span>Tage danach liegt die Bitte um eine Google-Bewertung als Entwurf unter „Freigaben“, einmal je Partei.</span>
        <span className="tiny muted">{(s.autos || []).find((a) => a.key === 'bewertung')?.an === false ? 'Die Automation ist gerade ausgeschaltet.' : 'Automation „Bitte um Google-Bewertung“ ist an.'}</span>
      </div>
      <div className="g4">
        <div className="kpi"><span>Noch nicht gefragt</span><b>{zaehl('offen')}</b></div>
        <div className="kpi"><span>Gefragt</span><b>{zaehl('gefragt')}</b></div>
        <div className="kpi"><span>Bewertungen erhalten</span><b>{zaehl('bewertet') + zaehl('empfohlen')}</b></div>
        <div className="kpi"><span>Kontakte aus Empfehlung</span><b>{herkunft.length}</b></div>
      </div>
      <div className="card pad0"><table className="t"><thead><tr><th>Kontakt</th><th>Rolle</th><th>Objekt</th><th>Stand</th><th></th></tr></thead><tbody>
        {kandidaten.map((k) => { const c = kontakt(s, k.cid); const e = s.empfehlungen[k.cid] || { status: 'offen' }; const [farbe, text] = STATUS[e.status] || STATUS.offen; return (
          <tr key={k.cid}><td className="click" onClick={() => go('kontakte', k.cid)}><b>{c?.name}</b></td><td>{k.rolle}</td><td>{k.o ? `${k.o.id} (${k.o.status})` : '–'}</td>
            <td><Tag c={farbe}>{text}</Tag>{e.datum && e.status !== 'offen' ? <span className="tiny muted"> vor {tageZwischen(e.datum, h)} T.</span> : null}</td>
            <td className="right"><div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              {e.status === 'offen' && (s.entwuerfe || []).some((x) => /^bewertung/.test(x.ref || '') && x.an === k.cid && x.status === 'offen') ? <Btn sm onClick={() => go('freigaben')}>Entwurf liegt bereit</Btn>
                : e.status === 'offen' && <Btn sm p onClick={() => bitten(k)}>Um Bewertung bitten</Btn>}
              {e.status === 'gefragt' && <><Btn sm onClick={() => setSt(k.cid, 'bewertet')}>Bewertung da</Btn><Btn sm ghost onClick={() => setSt(k.cid, 'nein')}>möchte nicht</Btn></>}
              {['bewertet', 'gefragt'].includes(e.status) && <Btn sm ghost onClick={() => setSt(k.cid, 'empfohlen')}>hat empfohlen</Btn>}
            </div></td></tr>); })}
        {!kandidaten.length && <tr><td colSpan={5} className="empty">Noch keine abgeschlossenen Verkäufe</td></tr>}
      </tbody></table></div>
      {herkunft.length > 0 && <div className="card"><h2>Neue Kontakte aus Empfehlungen</h2>{herkunft.map((c) => <div key={c.id} className="li" onClick={() => go('kontakte', c.id)}><div className="grow"><div className="t">{c.name}</div><div className="small muted">{c.typ} · {c.notizen}</div></div></div>)}</div>}
    </div>
  );
}
