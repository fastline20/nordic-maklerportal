import { useStore } from '../store.jsx';
import { Btn } from '../ui.jsx';
import { spanneText } from '../lib/anfragen.js';

// Hinweis in der Wertermittlung, wenn sie aus einer Website-Anfrage vorbefüllt wurde.
export function AnfrageHinweis({ o }) {
  const { s, go } = useStore();
  const a = (s.anfragen || []).find((x) => x.id === o.ausAnfrage);
  if (!a) return null;
  return (
    <div className="note lead-hinweis noprint">
      <span className="small">Vorbefüllt aus der Website-Anfrage von <b>{a.name}</b>: Art, Wohnfläche, Grundstück, Baujahr und Zustand laut Eigentümer. Online-Spanne {spanneText(a)}. Bodenrichtwert und Ausstattung vor Ort prüfen.</span>
      <Btn sm onClick={() => go('anfragen', a.id)}>Zur Anfrage</Btn>
    </div>
  );
}
