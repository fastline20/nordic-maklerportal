import { useEffect, useState } from 'react';

export const eur = (v, d = 0) => (v == null || isNaN(v) ? '–' : Number(v).toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d }) + ' €');
export const num = (v, d = 0) => (v == null || isNaN(v) ? '–' : Number(v).toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d }));
export const tagLabel = (iso, opt = { weekday: 'short', day: '2-digit', month: '2-digit' }) => new Date(iso + 'T12:00:00').toLocaleDateString('de-DE', opt);
export const initials = (n = '') => n.replace(/^(Dr\.|Familie|Ehepaar)\s*/, '').split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
export const kb = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

export function Btn({ p, sm, ghost, danger, children, ...r }) {
  return <button className={'btn' + (p ? ' p' : '') + (sm ? ' sm' : '') + (ghost ? ' ghost' : '') + (danger ? ' danger' : '')} {...r}>{children}</button>;
}

export function Field({ label, children, hint }) {
  return <label className="field"><span>{label}</span>{children}{hint && <span className="tiny muted">{hint}</span>}</label>;
}

export function Input({ value, onChange, type = 'text', ...r }) {
  return <input className="in" type={type} value={value ?? ''} onChange={(e) => onChange(type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} {...r} />;
}

export function Select({ value, onChange, options, ...r }) {
  return (
    <select className="in" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...r}>
      {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
    </select>
  );
}

export function Area({ value, onChange, rows = 4, ...r }) {
  return <textarea className="in" rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...r} />;
}

export function Check({ checked, onChange, children }) {
  return <label className="chk"><input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />{children}</label>;
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [onClose]);
  return (
    <div className="ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-label={title}>
        <div className="mh"><h2 style={{ margin: 0 }}>{title}</h2><Btn ghost sm onClick={onClose} aria-label="Schließen">✕</Btn></div>
        <div className="mb">{children}</div>
        {footer && <div className="mf">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ text, onYes, onClose, yes = 'Löschen' }) {
  return <Modal title="Bitte bestätigen" onClose={onClose} footer={<><Btn onClick={onClose}>Abbrechen</Btn><Btn p onClick={() => { onYes(); onClose(); }}>{yes}</Btn></>}><p style={{ margin: 0 }}>{text}</p></Modal>;
}

export function Tabs({ tabs, value, onChange }) {
  return <div className="tabs">{tabs.map((t) => { const [k, l] = Array.isArray(t) ? t : [t, t]; return <button key={k} className={'tab' + (value === k ? ' on' : '')} onClick={() => onChange(k)}>{l}</button>; })}</div>;
}

export function Seg({ options, value, onChange }) {
  return <div className="seg">{options.map((o) => { const [k, l] = Array.isArray(o) ? o : [o, o]; return <button key={k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>; })}</div>;
}

export function Tag({ c, children }) { return <span className={'tag' + (c ? ' ' + c : '')}>{children}</span>; }

export function PageHead({ title, sub, children }) {
  return <div className="phead"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div><div className="row wrap">{children}</div></div>;
}

export function useForm(init) {
  const [f, setF] = useState(init);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  return [f, set, setF];
}

export const statusFarbe = (st) => ({ Akquise: 'gelb', Aufbereitung: 'grau', Vermarktung: '', Besichtigung: '', Reserviert: 'gruen', Notar: 'gruen', Verkauft: 'dark' }[st] ?? 'grau');
