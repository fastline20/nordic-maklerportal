import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import { oeffnen } from './lib/tresor.js';
import { titelbildQuelle, musterUrl } from './lib/titelbild.js';

// Titelbild eines Objekts für Liste und Kopf. Im echten Portal kommt es aus den Objektbildern in PropStack.
export default function Titelbild({ o, hoehe = 110, hinweis = true, className = '' }) {
  const { s } = useStore();
  const q = titelbildQuelle(o, s.exposes);
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u; let aus = false;
    setUrl(null);
    if (q?.art === 'foto') oeffnen(q.id).then((b) => { if (b && !aus) { u = URL.createObjectURL(b); setUrl(u); } });
    return () => { aus = true; if (u) URL.revokeObjectURL(u); };
  }, [q?.art, q?.id]);
  const src = q?.art === 'foto' ? url || musterUrl(o) : musterUrl(o);
  return (
    <div className={'titelbild ' + className} style={{ height: hoehe }}>
      <img src={src} alt={`Titelbild ${o.titel}`} loading="lazy" />
      {hinweis && q?.art === 'muster' && <span className="tb-hinweis">Musterbild</span>}
    </div>
  );
}
