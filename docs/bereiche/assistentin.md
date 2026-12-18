# Bauplan Bereich Assistentin

Gruppe: Internes Portal · Stand: 2026-12-18 · Zähler: 0 echt, 3 prototyp, 0 im Bau, 3 offen

Gespiegelt in `docs/status.json` (Bereich `assistentin`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Die Assistentin arbeitet nur intern für Nele: sie beantwortet Fragen, legt Entwürfe an und fragt vor jeder Änderung nach. Sie spricht nie selbst mit Kunden.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Chat und Spracheingabe | `src/App.jsx` (Assistentin-Fenster, Web Speech API), `src/lib/assist.js` |
| Rückfrage vor Kontaktänderungen | `src/lib/kontaktAenderung.js` |
| Besichtigungsmodus | `src/BesichtigungsModus.jsx`, `src/lib/besichtigungsmodus.js` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Chat und Spracheingabe | prototyp | S3 | Claude-Anbindung | Regelbasiert; Spracheingabe über den Browser (Chrome, Safari). |
| Rückfrage „Soll ich das ändern?“ vor jeder Änderung | prototyp | S3 |  | Ändert erst nach Ja. |
| Besichtigungsmodus: Anrufe an Mailbox oder Vertretung | prototyp | S3 | Cloud-Telefonie | Schaltet sich über den Kalender; Umleitung simuliert. |
| Echte KI mit Werkzeugen (Claude Sonnet) | offen | S3 | Datenhaltung Neon, PropStack-Anbindung |  |
| WhatsApp Business für Entwürfe an Kunden | offen | S3 | Festnetznummer, Einwilligung je Kanal | Im Prototyp nur als Simulation sichtbar. |
| Cloud-Telefonie (RingCentral) | offen | S3 | Festnetznummer |  |

## Als Nächstes

1. Festnetznummer festlegen; davon hängen WhatsApp Business und Cloud-Telefonie ab.
2. Claude-Anbindung mit denselben Werkzeugen wie heute (nur Entwürfe, Rückfrage vor Änderungen) planen (S3).

## Offene Entscheidungen

- RingCentral oder ein anderer Cloud-Telefonie-Anbieter?
- Welche Werkzeuge darf die Assistentin im Echtbetrieb nutzen (lesen, Entwurf anlegen, Aufgabe anlegen)?

## Risiken und Hinweise

- WhatsApp braucht eine Einwilligung je Kanal; ohne sie dürfen keine Nachrichten raus.
