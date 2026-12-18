// Kleine SVG-Diagramme ohne Bibliothek. Farben: positiv #008FA3, negativ #C0662B (geprüft auf Farbsehschwäche),
// Summen in Tintenfarbe, Heatmaps einfarbig hell → dunkel.
import { useState } from 'react';
import { eur, num } from './ui.jsx';

export const POS = '#008FA3';
export const NEG = '#C0662B';
const INK = '#1D1D1B';
const GRID = '#E3E6E6';
const TXT = '#4A4A47';

// Einfarbige Rampe (Petrol) für Mengen: t in 0..1
export function rampe(t) {
  const a = [230, 244, 245], b = [11, 74, 81];
  const x = Math.max(0, Math.min(1, t));
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * x));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function Tip({ tip }) {
  if (!tip) return null;
  return <div style={{ position: 'absolute', left: tip.x, top: tip.y, transform: 'translate(-50%, -110%)', background: INK, color: '#fff', padding: '5px 9px', borderRadius: 6, fontSize: 12, pointerEvents: 'none', whiteSpace: 'nowrap', zIndex: 5 }}>{tip.text}</div>;
}

// Wasserfall: [{label, wert, summe?}]
export function Wasserfall({ teile, hoehe = 260 }) {
  const [tip, setTip] = useState(null);
  const W = 640, H = hoehe, L = 8, B = 46, T = 18;
  let lauf = 0;
  const balken = teile.map((t) => {
    if (t.summe) { const r = { ...t, von: 0, bis: t.wert }; lauf = t.wert; return r; }
    const r = { ...t, von: lauf, bis: lauf + t.wert }; lauf += t.wert; return r;
  });
  const max = Math.max(...balken.map((b) => Math.max(b.von, b.bis))) * 1.08;
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const bw = (W - L * 2) / balken.length;
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Herleitung als Wasserfall">
        {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={L} x2={W - L} y1={y(max * f / 1.08)} y2={y(max * f / 1.08)} stroke={GRID} strokeWidth="1" />)}
        <line x1={L} x2={W - L} y1={y(0)} y2={y(0)} stroke={TXT} strokeWidth="1" />
        {balken.map((b, i) => {
          const x = L + i * bw + 4; const top = y(Math.max(b.von, b.bis)); const h = Math.max(2, Math.abs(y(b.von) - y(b.bis)));
          const fill = b.summe ? INK : b.wert >= 0 ? POS : NEG;
          return (
            <g key={i} onMouseMove={(e) => { const r = e.currentTarget.ownerSVGElement.getBoundingClientRect(); setTip({ x: e.clientX - r.left, y: e.clientY - r.top, text: `${b.label}: ${b.wert >= 0 && !b.summe ? '+' : ''}${eur(b.wert)}` }); }} onMouseLeave={() => setTip(null)}>
              <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill="transparent" />
              <rect x={x} y={top} width={bw - 8} height={h} rx="3" fill={fill} />
              {i < balken.length - 1 && !balken[i + 1].summe && <line x1={x + bw - 8} x2={x + bw} y1={y(b.bis)} y2={y(b.bis)} stroke={TXT} strokeDasharray="2 2" />}
              <text x={x + (bw - 8) / 2} y={top - 4} textAnchor="middle" fontSize="10.5" fill={TXT}>{b.summe ? num(b.wert / 1000) + ' T' : (b.wert >= 0 ? '+' : '−') + num(Math.abs(b.wert) / 1000) + ' T'}</text>
              <text x={x + (bw - 8) / 2} y={H - B + 14} textAnchor="middle" fontSize="10.5" fill={TXT}>{b.kurz || b.label}</text>
            </g>
          );
        })}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

// Histogramm mit Markierung des Bewertungsobjekts
export function Histogramm({ werte, marker, einheit = '€/m²', bins = 10, label = 'Bewertungsobjekt', simuliert }) {
  const [tip, setTip] = useState(null);
  if (!werte.length) return <div className="empty">Keine Werte</div>;
  const W = 520, H = 200, L = 34, B = 34, T = 22;
  const lo = Math.min(...werte, marker ?? Infinity), hi = Math.max(...werte, marker ?? -Infinity);
  const step = (hi - lo) / bins || 1;
  const counts = Array.from({ length: bins }, (_, i) => werte.filter((v) => v >= lo + i * step && (i === bins - 1 ? v <= hi : v < lo + (i + 1) * step)).length);
  const max = Math.max(...counts, 1);
  const bw = (W - L - 10) / bins;
  const x = (v) => L + ((v - lo) / (hi - lo || 1)) * (W - L - 10);
  const y = (c) => T + (H - T - B) * (1 - c / max);
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Verteilung der Vergleichspreise">
        {[0.5, 1].map((f) => <g key={f}><line x1={L} x2={W - 10} y1={y(max * f)} y2={y(max * f)} stroke={GRID} /><text x={L - 6} y={y(max * f) + 4} fontSize="10" textAnchor="end" fill={TXT}>{Math.round(max * f)}</text></g>)}
        {counts.map((c, i) => (
          <g key={i} onMouseMove={(e) => { const r = e.currentTarget.ownerSVGElement.getBoundingClientRect(); setTip({ x: e.clientX - r.left, y: e.clientY - r.top, text: `${num(lo + i * step)}–${num(lo + (i + 1) * step)} ${einheit}: ${c}` }); }} onMouseLeave={() => setTip(null)}>
            <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill="transparent" />
            {c > 0 && <rect x={L + i * bw + 1} y={y(c)} width={bw - 2} height={y(0) - y(c)} rx="3" fill={POS} opacity=".75" />}
          </g>
        ))}
        <line x1={L} x2={W - 10} y1={y(0)} y2={y(0)} stroke={TXT} />
        <text x={L} y={H - 12} fontSize="10" fill={TXT}>{num(lo)}</text>
        <text x={W - 10} y={H - 12} fontSize="10" fill={TXT} textAnchor="end">{num(hi)} {einheit}</text>
        {marker != null && <g><line x1={x(marker)} x2={x(marker)} y1={T - 6} y2={y(0)} stroke={INK} strokeWidth="2" /><text x={x(marker)} y={T - 9} fontSize="10.5" textAnchor="middle" fill={INK}>{label} {num(marker)}</text></g>}
        {simuliert && <text x={W - 10} y={T - 9} fontSize="10" textAnchor="end" fill={TXT}>Musterdaten</text>}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

// Tornado: [{label, minus, plus}]
export function Tornado({ zeilen }) {
  const W = 720, rowH = 34, L = 200, H = zeilen.length * rowH + 30;
  const max = Math.max(...zeilen.map((z) => Math.max(Math.abs(z.minus), Math.abs(z.plus))), 1);
  const mid = L + (W - L - 10) / 2; const half = (W - L - 10) / 2 - 86;
  const x = (v) => mid + (v / max) * half;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Sensitivität">
      <line x1={mid} x2={mid} y1={4} y2={H - 22} stroke={TXT} />
      {zeilen.map((z, i) => {
        const yy = 8 + i * rowH; const lo = Math.min(z.minus, z.plus), hi = Math.max(z.minus, z.plus);
        return (
          <g key={z.label}>
            <title>{`${z.label}: −10 % → ${eur(z.minus)}, +10 % → ${eur(z.plus)}`}</title>
            <text x={L - 10} y={yy + 17} fontSize="12.5" textAnchor="end" fill={INK}>{z.label}</text>
            {lo < 0 && <rect x={x(lo)} y={yy + 3} width={mid - x(lo) - 1} height={rowH - 10} rx="3" fill={NEG} />}
            {hi > 0 && <rect x={mid + 1} y={yy + 3} width={x(hi) - mid - 1} height={rowH - 10} rx="3" fill={POS} />}
            <text x={x(lo) - 6} y={yy + 17} fontSize="12" textAnchor="end" fill={TXT}>{lo < 0 ? '− ' + eur(Math.abs(lo)) : ''}</text>
            <text x={x(hi) + 6} y={yy + 17} fontSize="12" fill={TXT}>{hi > 0 ? '+ ' + eur(hi) : ''}</text>
          </g>
        );
      })}
      <text x={mid} y={H - 6} fontSize="10.5" textAnchor="middle" fill={TXT}>Änderung des Werts, wenn die Größe um 10 % sinkt (links) oder steigt (rechts)</text>
    </svg>
  );
}

// Linie mit Fadenkreuz: punkte [[x, y]]
export function Linie({ punkte, einheit = '', hoehe = 180, markX, xLabel = (v) => v, label = 'Preisindex' }) {
  const [hov, setHov] = useState(null);
  const W = 520, H = hoehe, L = 40, B = 26, T = 14, R = 14;
  const xs = punkte.map((p) => p[0]), ys = punkte.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) * 0.95, y1 = Math.max(...ys) * 1.03;
  const x = (v) => L + ((v - x0) / (x1 - x0 || 1)) * (W - L - R);
  const y = (v) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0 || 1));
  const d = punkte.map((p, i) => (i ? 'L' : 'M') + x(p[0]) + ' ' + y(p[1])).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label} onMouseLeave={() => setHov(null)}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; let best = 0; punkte.forEach((p, i) => { if (Math.abs(x(p[0]) - px) < Math.abs(x(punkte[best][0]) - px)) best = i; }); setHov(best); }}>
      {[0, 0.5, 1].map((f) => { const v = y0 + (y1 - y0) * f; return <g key={f}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={GRID} /><text x={L - 6} y={y(v) + 4} fontSize="10" textAnchor="end" fill={TXT}>{num(v)}</text></g>; })}
      {punkte.map((p, i) => <text key={p[0]} x={x(p[0])} y={H - 8} fontSize="10" textAnchor={punkte.length > 1 && i === punkte.length - 1 ? 'end' : 'middle'} fill={TXT}>{xLabel(p[0])}</text>)}
      {markX != null && <line x1={x(markX)} x2={x(markX)} y1={T} y2={H - B} stroke={TXT} strokeDasharray="3 3" />}
      <path d={d} fill="none" stroke={POS} strokeWidth="2" />
      {hov != null && <g><line x1={x(punkte[hov][0])} x2={x(punkte[hov][0])} y1={T} y2={H - B} stroke={TXT} /><circle cx={x(punkte[hov][0])} cy={y(punkte[hov][1])} r="5" fill={POS} stroke="#fff" strokeWidth="2" />
        <text x={Math.min(W - 70, x(punkte[hov][0]) + 6)} y={T + 10} fontSize="11" fill={INK}>{xLabel(punkte[hov][0])}: {num(punkte[hov][1], 1)}{einheit}</text></g>}
    </svg>
  );
}

// Schöne Achsenteilung für Euro-Beträge
function tickSchritt(span) {
  const roh = span / 4;
  const p = 10 ** Math.floor(Math.log10(roh));
  for (const f of [1, 2, 2.5, 5, 10]) if (roh <= f * p) return f * p;
  return 10 * p;
}
const pct = (v) => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toLocaleString('de-DE', { maximumFractionDigits: 0 }) + ' %';

// Wertspanne: Verfahren auf einer Euro-Achse, Ergebnis und Spanne. werte: [{label, wert, gewicht}]
export function Wertspanne({ werte, von, bis, ergebnis }) {
  const W = 760, L = 178, R = 44, rowH = 40, T = 40, H = T + werte.length * rowH + 34;
  const alle = [...werte.map((w) => w.wert), von, bis];
  const step = tickSchritt(Math.max(...alle) - Math.min(...alle));
  const lo = Math.floor((Math.min(...alle) - step * 0.4) / step) * step, hi = Math.ceil((Math.max(...alle) + step * 0.4) / step) * step;
  const x = (v) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const ticks = []; for (let v = lo; v <= hi + 1; v += step) ticks.push(v);
  const yAchse = T + werte.length * rowH + 6;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Verfahren im Vergleich, Marktwert ${eur(ergebnis)}, Spanne ${eur(von)} bis ${eur(bis)}`}>
      {ticks.map((v) => <line key={v} x1={x(v)} x2={x(v)} y1={T - 6} y2={yAchse} stroke={GRID} />)}
      <rect x={x(von)} y={T - 6} width={x(bis) - x(von)} height={yAchse - T + 6} fill="#DDEFF0" rx="4" />
      <line x1={x(ergebnis)} x2={x(ergebnis)} y1={T - 10} y2={yAchse} stroke={INK} strokeWidth="2.5" />
      <text x={x(ergebnis)} y={T - 16} fontSize="12" textAnchor="middle" fill={INK} fontWeight="600">Marktwert {eur(ergebnis)}</text>
      <text x={x(von) + 4} y={yAchse - 6} fontSize="10.5" fill="#14555C">Spanne</text>
      {werte.map((w, i) => {
        const yy = T + i * rowH + rowH / 2; const abw = w.wert / ergebnis - 1; const rechts = x(w.wert) < W - 190;
        return (
          <g key={w.label}>
            <title>{`${w.label}: ${eur(w.wert)}, Gewicht ${w.gewicht} %, ${pct(abw)} zum Marktwert`}</title>
            <text x={10} y={yy - 2} fontSize="13" fill={INK} fontWeight="500">{w.label}</text>
            <text x={10} y={yy + 14} fontSize="11" fill={TXT}>Gewicht {w.gewicht} %</text>
            <line x1={L} x2={W - R} y1={yy} y2={yy} stroke={GRID} strokeDasharray="2 4" />
            <circle cx={x(w.wert)} cy={yy} r={w.gewicht ? 8 : 6} fill={w.gewicht ? POS : '#fff'} stroke={w.gewicht ? '#fff' : POS} strokeWidth="2.5" />
            <text x={rechts ? x(w.wert) + 14 : x(w.wert) - 14} y={yy + 4} fontSize="12.5" textAnchor={rechts ? 'start' : 'end'} fill={INK} fontWeight="600" stroke="#fff" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">{eur(w.wert)} <tspan fill={TXT} fontWeight="400" fontSize="11">{pct(abw)}</tspan></text>
          </g>
        );
      })}
      <line x1={L} x2={W - R} y1={yAchse} y2={yAchse} stroke={TXT} />
      {ticks.map((v) => <text key={v} x={x(v)} y={yAchse + 16} fontSize="11" textAnchor="middle" fill={TXT}>{num(v / 1000)} Tsd. €</text>)}
    </svg>
  );
}

// Wertbrücke: waagerechter Wasserfall mit voller Beschriftung. teile: [{label, wert, summe?, hinweis?}]
export function Bruecke({ teile }) {
  const [tip, setTip] = useState(null);
  const W = 760, L = 260, R = 120, rowH = 34, H = teile.length * rowH + 10;
  let lauf = 0;
  const zeilen = teile.map((t) => { if (t.summe) { lauf = t.wert; return { ...t, von: 0, bis: t.wert }; } const r = { ...t, von: lauf, bis: lauf + t.wert }; lauf += t.wert; return r; });
  const max = Math.max(...zeilen.map((z) => Math.max(z.von, z.bis))) * 1.02;
  const x = (v) => L + (v / max) * (W - L - R);
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Wertbrücke">
        {zeilen.map((z, i) => {
          const yy = 4 + i * rowH; const a = x(Math.min(z.von, z.bis)), b = x(Math.max(z.von, z.bis));
          const fill = z.summe ? INK : z.wert >= 0 ? POS : NEG;
          return (
            <g key={i} onMouseMove={(e) => { if (!z.hinweis) return; const r = e.currentTarget.ownerSVGElement.getBoundingClientRect(); setTip({ x: e.clientX - r.left, y: e.clientY - r.top, text: z.hinweis }); }} onMouseLeave={() => setTip(null)}>
              {z.summe && <rect x={0} y={yy - 2} width={W} height={rowH} fill="#F3F6F6" />}
              <text x={10} y={yy + rowH / 2 + 2} fontSize="12.5" fill={INK} fontWeight={z.summe ? 600 : 400}>{z.label}</text>
              <rect x={a} y={yy + 7} width={Math.max(2, b - a)} height={rowH - 16} rx="3" fill={fill} />
              {i < zeilen.length - 1 && <line x1={x(z.bis)} x2={x(z.bis)} y1={yy + rowH - 9} y2={yy + rowH + 7} stroke={TXT} strokeDasharray="2 2" />}
              <text x={W - 8} y={yy + rowH / 2 + 2} fontSize="12.5" textAnchor="end" fill={z.summe ? INK : z.wert >= 0 ? '#006E7D' : '#9A4A17'} fontWeight={z.summe ? 600 : 500}>{z.summe ? eur(z.wert) : (z.wert >= 0 ? '+ ' : '− ') + eur(Math.abs(z.wert))}</text>
            </g>
          );
        })}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

// Verfahrensvergleich als Punkte mit Spanne
export function Verfahren({ werte, von, bis, ergebnis }) {
  const W = 560, H = 40 + werte.length * 30;
  const all = [...werte.map((w) => w.wert), von, bis];
  const lo = Math.min(...all) * 0.95, hi = Math.max(...all) * 1.05;
  const x = (v) => 150 + ((v - lo) / (hi - lo)) * (W - 170);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Vergleich der Verfahren">
      <rect x={x(von)} y={6} width={x(bis) - x(von)} height={H - 30} fill="#E6F4F5" />
      <line x1={x(ergebnis)} x2={x(ergebnis)} y1={4} y2={H - 22} stroke={INK} strokeWidth="2" />
      {werte.map((w, i) => (
        <g key={w.label}>
          <title>{`${w.label}: ${eur(w.wert)} (Gewicht ${w.gewicht} %)`}</title>
          <text x={140} y={24 + i * 30} fontSize="11.5" textAnchor="end" fill={TXT}>{w.label} · {w.gewicht} %</text>
          <circle cx={x(w.wert)} cy={20 + i * 30} r={5 + w.gewicht / 12} fill={POS} stroke="#fff" strokeWidth="2" />
          <text x={x(w.wert) + 12 + w.gewicht / 12} y={24 + i * 30} fontSize="10.5" fill={TXT}>{num(w.wert / 1000)} T€</text>
        </g>
      ))}
      <text x={x(ergebnis)} y={H - 8} fontSize="10.5" textAnchor="middle" fill={INK}>Ergebnis {num(ergebnis / 1000)} T€ · Spanne {num(von / 1000)}–{num(bis / 1000)} T€</text>
    </svg>
  );
}
