// Webapp: Service Worker anmelden und den Installationsdialog des Browsers bereithalten.
import { useEffect, useState } from 'react';

let aufschub = null; // beforeinstallprompt (Chrome, Edge, Android)
const hoerer = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aufschub = e; hoerer.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { aufschub = null; hoerer.forEach((f) => f()); });
}

export function swAnmelden() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* ohne Offline-Hülle weiter */ }); });
  }
}

export const istInstalliert = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
export const istIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function useInstallation() {
  const [, neu] = useState(0);
  useEffect(() => { const f = () => neu((x) => x + 1); hoerer.add(f); return () => hoerer.delete(f); }, []);
  return {
    installiert: istInstalliert(),
    kannDialog: !!aufschub,
    ios: istIOS(),
    installieren: async () => { if (!aufschub) return false; aufschub.prompt(); const r = await aufschub.userChoice; aufschub = null; neu((x) => x + 1); return r.outcome === 'accepted'; }
  };
}

// Knopf und Anleitung zum Installieren, je nach Gerät
export function InstallHinweis({ kompakt }) {
  const i = useInstallation();
  const [zeig, setZeig] = useState(false);
  if (i.installiert) return kompakt ? null : <p className="small" style={{ margin: 0 }}>Läuft bereits als App auf diesem Gerät.</p>;
  const text = i.ios ? 'In Safari unten auf das Teilen-Symbol tippen, dann „Zum Home-Bildschirm“ und „Hinzufügen“.' : 'Im Browsermenü (⋮) „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.';
  return (
    <div className="col" style={{ gap: 6 }}>
      <button className={kompakt ? 'nav' : 'btn p'} onClick={async () => { if (i.kannDialog) await i.installieren(); else setZeig(!zeig); }}>{kompakt && <span className="ic">⤓</span>}Als App installieren</button>
      {zeig && <div className="note small">{text}</div>}
    </div>
  );
}
