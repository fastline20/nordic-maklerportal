# Bauplan Bereich Wachstum

Gruppe: Internes Portal · Stand: 2026-12-18 · Zähler: 0 echt, 6 prototyp, 0 im Bau, 1 offen

Gespiegelt in `docs/status.json` (Bereich `wachstum`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Neue Aufträge gewinnen und sehen, was wirkt. Einwertungen ohne Auftrag werden nachgefasst, Empfehlungen gepflegt und der Weg von der Website bis zum Auftrag gemessen.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Akquise-Radar | `src/pages/Radar.jsx`, `src/lib/extras.js` |
| Empfehlungen | `src/pages/Empfehlungen.jsx` |
| Wiedervorlage Eigentümer mit Postkarten | `src/pages/Wiedervorlage.jsx`, `src/lib/wiedervorlage.js` |
| Mitbewerber | `src/pages/Mitbewerber.jsx`, `src/lib/runde6.js` |
| Ziele und Pipeline | `src/pages/Pipeline.jsx`, `src/lib/ziele.js`, `src/lib/runde6.js` |
| Erfolg (Website bis Auftrag) | `src/pages/Erfolg.jsx`, `src/lib/erfolg.js` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Akquise-Radar | prototyp | S4 |  | Musterdaten. |
| Empfehlungen mit Dank-Entwurf | prototyp | S2 | Mailversand über PropStack |  |
| Wiedervorlage Eigentümer: Postkarten nach 3, 6, 12 Monaten | prototyp | S2 | PropStack lesend | Übersicht anstehender Postkarten mit Druckfassung. |
| Mitbewerber-Beobachtung | prototyp | S4 |  | Von Hand gepflegte Musterwerte. |
| Ziel-Zähler und Provisionsprognose nach Phase | prototyp | S2 | PropStack lesend, Eigener Provisionssatz | Widget „Provisions-Prognose“ der Übersicht rechnet noch anders. |
| Erfolg: Website, Anfrage, Termin, Auftrag je Quelle | prototyp | S0 | Messung Website | Besuche und Rechner-Nutzungen sind Musterwerte. |
| Echte Besucherzahlen aus der Website-Statistik | offen | S0 | Einwilligung und Messung live |  |

## Als Nächstes

1. Provisionsprognose vereinheitlichen: ein Rechenweg (src/lib/ziele.js) für Widget, Pipeline und Jahresziel.
2. Erfolg an die echte Website-Messung anschließen, sobald Webflow und Einwilligung live sind (S0).

## Offene Entscheidungen

- Provision für beide Seiten (je 3,57 %) oder Neles eigener Satz als Grundlage der Prognose?
- Postkarten: Druck selbst oder über einen Dienstleister mit Versand?

## Risiken und Hinweise

- Zwei Rechenwege für die Provision führen zu unterschiedlichen Zahlen auf Übersicht und Pipeline.
