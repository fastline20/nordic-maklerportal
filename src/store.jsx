import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { seed, heute } from './seed.js';
import { ergaenze } from './seedExtras.js';
import { ergaenzeBuero } from './lib/buero.js';
import { vorschlaege, AUTOMATIONEN, morgenbriefing } from './lib/automationen.js';
import { ergaenzeKomm } from './seedKomm.js';
import { bausteinFelder } from './lib/bausteine.js';
import { faelligeAutoVersand, jetztIso } from './lib/nachfassen.js';

const KEY = 'nordic-portal-v3';
const Ctx = createContext(null);

function laden() {
  try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch { /* leer */ }
  return null;
}

export const jetzt = () => {
  const d = new Date();
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
};
export const uid = (p = 'x') => p + Math.random().toString(36).slice(2, 8);

function parseHash() {
  const h = (location.hash || '#/uebersicht').slice(2).split('/');
  return { page: h[0] || 'uebersicht', id: h[1] ? decodeURIComponent(h[1]) : null, sub: h[2] ? decodeURIComponent(h[2]) : null };
}

export function StoreProvider({ children }) {
  const [s, setS] = useState(() => ergaenzeBuero(ergaenzeKomm(ergaenze(laden() || seed()))));
  const [toasts, setToasts] = useState([]);
  const [route, setRoute] = useState(parseHash);
  const [modal, setModal] = useState(null);
  const tm = useRef();

  useEffect(() => { clearTimeout(tm.current); tm.current = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* voll */ } }, 150); }, [s]);
  useEffect(() => { const f = () => setRoute(parseHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);

  const upd = useCallback((fn) => setS((prev) => { const n = structuredClone(prev); fn(n); return n; }), []);
  const toast = useCallback((text, aktion) => {
    const id = Math.random();
    setToasts((t) => [...t, { id, text, aktion }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), aktion ? 7000 : 3500);
  }, []);
  const go = useCallback((page, id, sub) => { location.hash = '#/' + [page, id, sub].filter(Boolean).map(encodeURIComponent).join('/'); }, []);
  const log = useCallback((text, ref) => upd((n) => { n.aktivitaeten.unshift({ t: jetzt(), text, ref }); n.aktivitaeten = n.aktivitaeten.slice(0, 200); }), [upd]);
  const reset = useCallback(() => { localStorage.removeItem(KEY); setS(ergaenzeBuero(ergaenzeKomm(ergaenze(seed())))); toast('Musterdaten zurückgesetzt'); }, [toast]);

  // Automationen: einmal am Tag je Regel beim Öffnen und alle 15 Minuten; Ergebnis sind Entwürfe zur Freigabe
  const automatikLauf = useCallback((nurKey, opt) => {
    let neu = 0;
    upd((n) => {
      const h = heute();
      for (const a of n.autos.filter((x) => x.an && AUTOMATIONEN.some((y) => y.key === x.key))) {
        if (nurKey ? a.key !== nurKey : n.autoLauf[a.key + ':stunde'] === h + ':' + new Date().getHours()) continue;
        if (a.key === 'briefing') {
          if ((nurKey || new Date().getHours() >= 7) && (nurKey || n.autoLauf.briefing !== h)) { n.chat.push({ from: 'bot', text: '☀ Morgenbriefing\n' + morgenbriefing(n, h).join('\n') }); n.autoLauf.briefing = h; neu++; }
          continue;
        }
        const v = vorschlaege(n, a.key, h, opt);
        for (const e of v) n.entwuerfe.unshift({ ...bausteinFelder(n, e), ...e, id: uid('ew'), erstellt: jetzt(), status: 'offen' });
        neu += v.length;
        n.autoLauf[a.key] = jetzt();
        n.autoLauf[a.key + ':stunde'] = h + ':' + new Date().getHours();
      }
      // was Nele auf „geht automatisch“ gestellt hat, wird zum Zeitpunkt simuliert versendet
      if (!nurKey || opt?.erzwingen) faelligeAutoVersand(n, jetztIso());
    });
    return neu;
  }, [upd]);
  useEffect(() => { const t0 = setTimeout(() => automatikLauf(), 800); const t = setInterval(() => automatikLauf(), 15 * 60000); return () => { clearTimeout(t0); clearInterval(t); }; }, [automatikLauf]);

  const freigeben = useCallback((id, text) => {
    upd((n) => {
      const e = n.entwuerfe.find((x) => x.id === id); if (!e || e.status !== 'offen') return;
      if (text != null) e.text = text;
      e.status = 'freigegeben'; e.freigegeben = jetzt();
      if (e.typ === 'aufgabe') {
        n.tasks.unshift({ id: uid('t'), titel: e.betreff, typ: 'allgemein', faellig: heute(), dringend: e.auto === 'fristen', objektId: e.objektId, contactId: null, vorgangId: n.deals.find((d) => d.objektId === e.objektId)?.id || null, quelle: 'Automatik', erledigt: false, ki: '', schritte: [{ l: e.text, d: false }], log: [{ t: jetzt(), who: 'Automatik', text: 'Aus ' + (AUTOMATIONEN.find((a) => a.key === e.auto)?.name || 'Automation') }] });
      } else if (e.kanal === 'Social') {
        // Social-Beitrag: im Prototyp nur protokolliert, im Echtbetrieb über Meta an Instagram und Facebook
      } else {
        let th = n.threads.find((t) => t.contactId === e.an);
        if (!th) { th = { id: uid('th'), contactId: e.an, ordner: 'Posteingang', ungelesen: false, objektId: e.objektId, nachrichten: [] }; n.threads.unshift(th); }
        th.nachrichten.push({ id: uid('n'), kanal: e.kanal, dir: 'out', zeit: jetzt(), text: (e.kanal === 'Mail' ? e.betreff + '\n\n' : '') + e.text, simuliert: true });
        if (e.aktion?.art === 'angebot') (n.angebote ||= []).push(e.aktion.contactId + ':' + e.aktion.objektId);
        if (e.aktion?.art === 'erinnerung') { const ev = n.events.find((x) => x.id === e.aktion.eventId); if (ev) ev.erinnert = true; }
        if (e.aktion?.art === 'signatur') { const sg = (n.signaturen || []).find((x) => x.id === e.aktion.id); if (sg && sg.status === 'angelegt') { sg.status = 'versendet'; sg.protokoll.push({ t: jetzt(), text: 'Einladung versendet (simuliert)' }); } }
        if (e.aktion?.art === 'bewertung') for (const cid of e.aktion.contactIds || []) (n.empfehlungen ||= {})[cid] = { status: 'gefragt', datum: heute() };
        if (e.anhang) th.nachrichten.at(-1).text += `\n\n📎 ${e.anhang}`;
        if (e.aktion?.art === 'rechnung') { const r = (n.rechnungen || []).find((x) => x.id === e.aktion.id); if (r && !r.versendet) r.versendet = heute(); }
      }
      n.aktivitaeten.unshift({ t: jetzt(), text: 'Freigegeben: ' + e.betreff + (e.typ === 'aufgabe' ? '' : ' (Versand simuliert)'), ref: e.an ? ['kommunikation', n.threads.find((t) => t.contactId === e.an)?.id] : null });
    });
  }, [upd]);
  const verwerfen = useCallback((id) => upd((n) => { const e = n.entwuerfe.find((x) => x.id === id); if (e) e.status = 'verworfen'; }), [upd]);

  return (
    <Ctx.Provider value={{ s, upd, toast, go, route, log, reset, modal, setModal, automatikLauf, freigeben, verwerfen }}>
      {children}
      <div className="toasts">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>{t.text}{t.aktion && <button onClick={() => { t.aktion.fn(); setToasts((x) => x.filter((y) => y.id !== t.id)); }}>{t.aktion.label}</button>}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useStore = () => useContext(Ctx);

// Nachschlagen
export const kontakt = (s, id) => s.contacts.find((c) => c.id === id);
export const objekt = (s, id) => s.objects.find((o) => o.id === id);
export const partei = (s, id) => s.parties.find((p) => p.id === id);
export const refName = (s, ref) => (ref?.startsWith('p') ? partei(s, ref)?.name : kontakt(s, ref)?.name) || ref;
export function personenVonObjekt(s, o) {
  const ids = [];
  for (const b of o.beteiligte || []) {
    if (b.ref.startsWith('p')) (partei(s, b.ref)?.members || []).forEach((m) => ids.push({ contactId: m.contactId, rolle: b.rolle }));
    else ids.push({ contactId: b.ref, rolle: b.rolle });
  }
  return ids;
}
export function parteienVonKontakt(s, cid) { return s.parties.filter((p) => p.members.some((m) => m.contactId === cid)); }
export function objekteVonKontakt(s, cid) {
  const ps = parteienVonKontakt(s, cid).map((p) => p.id);
  return s.objects.filter((o) => (o.beteiligte || []).some((b) => b.ref === cid || ps.includes(b.ref)));
}
// Entwurf zur Freigabe anlegen (alles, was nach außen ginge)
export function neuerEntwurf(n, e) { n.entwuerfe.unshift({ id: uid('ew'), erstellt: jetzt(), status: 'offen', ...bausteinFelder(n, e), ...e }); }
export const eigentuemerVon = (s, o) => personenVonObjekt(s, o).filter((x) => x.rolle === 'Eigentümer').map((x) => x.contactId);
export const kaeuferVon = (s, o) => personenVonObjekt(s, o).filter((x) => x.rolle === 'Käufer').map((x) => x.contactId);

// Ansicht „Mitarbeiterin“: Seiten darunter sehen einen gefilterten Stand (nur zugewiesene Objekte).
// Schreiben (upd) wirkt weiter auf den vollständigen Stand.
export function SichtStore({ filter, children }) {
  const v = useContext(Ctx);
  const s = useMemo(() => filter(v.s), [v.s, filter]);
  const wert = useMemo(() => (s === v.s ? v : { ...v, s }), [v, s]);
  return <Ctx.Provider value={wert}>{children}</Ctx.Provider>;
}
