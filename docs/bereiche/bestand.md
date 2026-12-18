# Bauplan Bereich Bestand

Gruppe: Internes Portal · Stand: 2026-12-18 · Zähler: 0 echt, 5 prototyp, 0 im Bau, 1 offen

Gespiegelt in `docs/status.json` (Bereich `bestand`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Die Stammdaten rund um Kontakte, Objekte und Vorgänge. PropStack bleibt führend; das Portal liest dort und ergänzt, was PropStack nicht kann (Nähe je Kontakt, Abgleich mit Begründung, Titelbilder).

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Kontakte und Parteien | `src/pages/Kontakte.jsx`, `src/lib/texte.js`, `src/lib/einwilligung.js` |
| Suchkunden und Abgleich | `src/pages/Suchkunden.jsx`, `src/lib/match.js` |
| Objekte mit Titelbild | `src/pages/Objekte.jsx`, `src/Titelbild.jsx`, `src/lib/titelbild.js` |
| Vorgänge | `src/pages/Vorgaenge.jsx` |
| Dateien (verschlüsselt im Browser) | `src/pages/Dateien.jsx`, `src/lib/tresor.js` |
| Musterdaten und Migration | `src/seed.js`, `src/seedExtras.js`, `src/store.jsx` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Kontakte mit Anrede, Du/Sie und Nähe | prototyp | S1 | PropStack lesend | Einwilligung je Kanal mit Datum, Quelle und Wortlaut. |
| Suchkunden-Abgleich mit Begründung | prototyp | S1 | PropStack lesend | Sammelversand ab 60 % nur mit gültiger Einwilligung und einem Freigabeschritt. |
| Objekte mit Titelbild und Vorschau | prototyp | S1 | PropStack lesend, Echte Fotos | Ohne Foto zeigt ein Musterbild Objektart und Lage. |
| Vorgänge von Anfrage bis Notar | prototyp | S1 | PropStack lesend |  |
| Dateiablage, verschlüsselt im Browser | prototyp | S1 | Datenhaltung Neon | AES-GCM im Browser; im Echtbetrieb serverseitig mit Schlüsselverwaltung. |
| Ergänzende Felder zurück nach PropStack schreiben | offen | S2 | PropStack schreibend | Was PropStack nicht kennt, bleibt im Portal (Neon). |

## Als Nächstes

1. Kontakte, Objekte und Suchprofile lesend aus PropStack holen (S1), Musterdaten bleiben als Demo-Modus.
2. Festlegen, welche Zusatzfelder (Nähe, Du/Sie, Glückwunsch-Einstellung) im Portal liegen und welche als PropStack-Merkmal.

## Offene Entscheidungen

- Du/Sie und Nähe als eigenes PropStack-Feld anlegen oder nur im Portal führen?

## Risiken und Hinweise

- Heute liegen alle Daten im Browser-Speicher (localStorage nordic-portal-v3): keine echten Kundendaten eintragen.
