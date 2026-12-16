import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { seed } from './seed.js';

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
  const [s, setS] = useState(() => laden() || seed());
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
  const reset = useCallback(() => { localStorage.removeItem(KEY); setS(seed()); toast('Musterdaten zurückgesetzt'); }, [toast]);

  return (
    <Ctx.Provider value={{ s, upd, toast, go, route, log, reset, modal, setModal }}>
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
