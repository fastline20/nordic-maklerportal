# Nordic Maklerportal · Prototyp

Klickbarer Prototyp des internen Maklerportals für Nordic Immobilien GmbH. Nur Musterdaten, keine echten Kunden.

- `npm install`, `npm run dev`, `npm run build`, `npm test`
- Vite + React, Leaflet (OSM-Kacheln), Speicher im Browser (localStorage), Dateien per WebCrypto verschlüsselt (IndexedDB)
- Wertermittlung nach ImmoWertV 2021: `src/lib/wert.js` (Rechenkern), `src/lib/markt.js` (Musterdaten aus dem GMB-Stil)
- Ausgeliefert auf Vercel hinter der Vercel-Anmeldung (Projekt `nordic-maklerportal-prototyp`)

Git: nur `main` und ein Arbeitsbranch, Änderungen über Pull Requests.
