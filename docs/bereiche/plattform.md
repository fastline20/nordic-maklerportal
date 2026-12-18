# Bauplan Bereich Plattform

Gruppe: Internes Portal · Stand: 2026-12-18 · Zähler: 1 echt, 6 prototyp, 0 im Bau, 3 offen

Gespiegelt in `docs/status.json` (Bereich `plattform`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Das Fundament unter allen Bereichen: Anmeldung, Rollen, Datenhaltung, die Verbindung zu PropStack und die Regeln der Automationen. Hier entscheidet sich, ob aus dem Prototyp ein echtes Werkzeug wird.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Login (Simulation mit Code) | `src/App.jsx` (Login) |
| Ansichten und Rollen | `src/lib/rollen.js`, `src/Rundgang.jsx` (AnsichtWahl, SeitenSchutz) |
| Rundgang und Feedback | `src/Rundgang.jsx`, `src/lib/feedback.js` |
| Zustand und Speicher | `src/store.jsx` (localStorage nordic-portal-v3), `src/seedExtras.js` (Migration) |
| Automationen-Kern | `src/lib/automationen.js`, `src/lib/nachfassen.js`, `src/lib/wochenbericht.js` |
| Vercel-Funktionen | `api/wetter.js`, `api/poi.js`, `vercel.json` |
| Installierbare Webapp | `src/pwa.jsx`, `public/manifest.webmanifest`, `public/sw.js` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Anmeldung mit zweitem Faktor (Simulation) | prototyp | S1 |  | Jeder sechsstellige Code geht. |
| Echte Konten und Anmeldung | offen | S1 | Datenhaltung Neon |  |
| Ansichten Nele, Vollständig, Mitarbeiterin | prototyp | S1 |  | Zähler in der Mitarbeiterinnen-Ansicht zählen noch alles. |
| Rundgang und Feedback je Seite | prototyp | S0 |  | Für Neles Durchsicht über Weihnachten. |
| PropStack-Anbindung lesend und schreibend | offen | S1 | Zweiter API-Schlüssel | S1 lesend, S2 schreibend. |
| Speicher im Browser mit Migration | prototyp |  |  | localStorage; nichts geht nach außen. |
| Datenhaltung in Neon (Postgres) | offen | S1 |  | Nur Zusatzdaten, PropStack bleibt führend. |
| Automationen-Kern: Regeln erzeugen nur Entwürfe | prototyp | S2 | PropStack-Anbindung | Läuft im Browser; im Echtbetrieb als geplante Vercel-Funktion. |
| Vercel-Funktionen (Wetter, Infrastruktur) | echt |  |  | Läuft live auf Vercel. |
| Installierbare Webapp fürs Handy | prototyp |  |  |  |

## Als Nächstes

1. Zweiten PropStack-API-Schlüssel einrichten und lesenden Zugriff bauen (S1).
2. Neon-Datenbank und echte Konten aufsetzen, Browser-Speicher bleibt als Demo-Modus.
3. Automationen als geplante Vercel-Funktion statt im Browser.

## Offene Entscheidungen

- Zusammenführen des Arbeitsbranches nach main (Fast).
- Welche Anmeldung: eigener Login mit Authenticator oder Google-Konto?

## Risiken und Hinweise

- Solange alles im Browser-Speicher liegt, keine echten Kundendaten in den Prototyp.
- Die Zusammenführung von vier parallel gebauten Zweigen am 18.12. hatte noch keinen zweiten Blick.
