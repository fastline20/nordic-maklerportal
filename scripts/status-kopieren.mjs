// Kopiert docs/status.json nach public/entwicklung/status.json (vor dem Build).
// Fehlt die Quelle, bleibt die vorhandene Beispieldatei stehen und der Build läuft weiter.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const wurzel = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const quelle = resolve(wurzel, 'docs/status.json');
const ziel = resolve(wurzel, 'public/entwicklung/status.json');

try {
  if (!existsSync(quelle)) {
    console.log('status-kopieren: docs/status.json fehlt, Beispieldatei bleibt.');
  } else {
    const text = readFileSync(quelle, 'utf8');
    JSON.parse(text); // nur gültiges JSON übernehmen
    mkdirSync(dirname(ziel), { recursive: true });
    writeFileSync(ziel, text);
    console.log('status-kopieren: docs/status.json übernommen.');
  }
} catch (err) {
  console.warn('status-kopieren: übersprungen (' + err.message + ').');
}
