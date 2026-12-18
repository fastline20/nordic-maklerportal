# Bauplan Bereich Büro

Gruppe: Internes Portal · Stand: 2026-12-18 · Zähler: 0 echt, 4 prototyp, 0 im Bau, 2 offen

Gespiegelt in `docs/status.json` (Bereich `buero`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Der Teil, den Nele ungern macht: Rechnungen, Unterlagen für den Steuerberater, Fahrten und Datenschutz. Ziel ist, dass sie dafür nur noch prüft und weitergibt.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Rechnungen und DATEV-naher Export | `src/pages/Rechnungen.jsx`, `src/lib/datev.js` |
| Kilometerbuch | `src/pages/Fahrtenbuch.jsx`, `src/lib/kilometer.js`, `src/lib/geo.js` |
| Datenschutz-Grundlagen | `src/pages/Datenschutz.jsx`, `src/lib/datenschutz.js` |
| Urlaub und Vertretung | `src/pages/Vertretung.jsx` |
| Büro-Felder und Startlisten | `src/lib/buero.js` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Rechnungen und Export für den Steuerberater | prototyp | S4 | Kontenrahmen mit Steuerberater | DATEV-nahes CSV ohne EXTF-Kopfsatz, kein vollständiger DATEV-Import. |
| Kilometerbuch aus den Kalenderterminen | prototyp | S4 | Google-Konto | Entfernungen geschätzt (Luftlinie mal 1,3). |
| Datenschutz: Auftragsverarbeiter, Löschfristen | prototyp | S4 | Prüfung Datenschutzberatung | Fristen sind Vorschläge. |
| Urlaub und Vertretung mit Abwesenheitstexten | prototyp | S4 |  |  |
| Echte Strecken über einen Routendienst | offen | S4 |  |  |
| Vollständiger DATEV-Export oder Schnittstelle Steuerunterlagen | offen | S4 | Abstimmung Steuerberater |  |

## Als Nächstes

1. Kontenrahmen und Konten mit Neles Steuerberater abstimmen.
2. Löschfristen und Auftragsverarbeiter mit der Datenschutzberatung festlegen.

## Offene Entscheidungen

- DATEV Unternehmen online direkt oder Export als Datei an den Steuerberater?

## Risiken und Hinweise

- Kilometerbuch ist ohne Routendienst nur eine Schätzung und nicht finanzamtsfest.
