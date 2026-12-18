# Bauplan Bereich Werkzeuge

Gruppe: Internes Portal · Stand: 2026-12-18 · Zähler: 3 echt, 5 prototyp, 0 im Bau, 1 offen

Gespiegelt in `docs/status.json` (Bereich `werkzeuge`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Fachwerkzeuge für Nele als IHK-zertifizierte Wertermittlerin. Die Wertermittlung nutzt heute schon echte Karten, echte Infrastruktur und amtliche Marktwerte; der Rechenkern selbst ist eine nachvollziehbare Musterrechnung.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Wertermittlung (Rechenkern ImmoWertV, Ergebnisansicht) | `src/pages/Wertermittlung.jsx`, `src/lib/wert.js`, `src/pages/Karte.jsx` |
| Karten und Infrastruktur | `src/lib/geo.js` (basemap.de, OSM), `api/poi.js` (Overpass, 14 Tage zwischengespeichert) |
| Marktdaten | `src/lib/markt.js` (GMB 2024 Kreis Rendsburg-Eckernförde) |
| Exposé-Studio mit KI-Hilfen | `src/pages/Expose.jsx`, `src/lib/exposeKi.js` |
| Finanzierung | `src/pages/Finanzierung.jsx`, `src/lib/runde6.js` |
| Wissensbasis | `src/pages/Wissen.jsx`, Startliste in `src/lib/buero.js` |
| KI-Lösungen | `src/pages/KI.jsx` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Marktwert als nachvollziehbare Rechnung | prototyp | S4 | Fachliche Vorgaben Nele | Jede Zahl mit Formel und Quelle; Zustandsfaktoren sind Annahmen. |
| Hintergrundkarten basemap.de und OSM | echt |  |  | Amtliche Karte des BKG, Rückfall auf OSM. |
| Infrastruktur im Umkreis aus OpenStreetMap | echt |  |  | Über api/poi.js, nur Schleswig-Holstein, bis 3 km. |
| Amtliche Richtwerte und Preisindex (GMB 2024) | echt |  |  | Werte 2026 sind fortgeschrieben (Muster) bis zum neuen Bericht. |
| Vergleichswerte über Sprengnetter | offen | S4 | Sprengnetter-Zugang und Budget |  |
| Exposé-Studio mit KI-Hilfe in jedem Feld | prototyp | S3 | Claude-Anbindung | Heute regelbasiert; später schreibt Claude mit denselben Eingaben. |
| Nebenkosten und Finanzierung rechnen | prototyp | S4 |  |  |
| Wissensbasis für Nele und Assistentin | prototyp | S4 | Erste 20 Einträge von Nele |  |
| KI-Lösungen (Übersicht der Helfer) | prototyp | S3 | Claude-Anbindung |  |

## Als Nächstes

1. Fachliche Vorgaben von Nele für Zustandsfaktoren und Spanne einarbeiten (gleiche Zahlen in Portal und Website-Rechner).
2. Sprengnetter-Zugang klären und als zweite Quelle neben dem GMB anbinden (S4).
3. Neuen Grundstücksmarktbericht einpflegen, sobald er erscheint.

## Offene Entscheidungen

- Sprengnetter ja oder nein (Kosten gegen Nutzen)?
- Wie breit darf die Spanne im Website-Rechner sein, damit sie hilft und nicht festlegt?

## Risiken und Hinweise

- Die Wertermittlung ist eine Marktwerteinschätzung, kein Gutachten nach § 194 BauGB; so muss sie überall benannt sein.
- Overpass-Server antworten unter Last mit 429/504; der Zwischenspeicher fängt das ab, aber nicht beim ersten Abruf.
