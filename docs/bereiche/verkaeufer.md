# Bauplan Bereich Verkäufer

Gruppe: Nach außen · Stand: 2026-12-18 · Zähler: 0 echt, 3 prototyp, 0 im Bau, 2 offen

Gespiegelt in `docs/status.json` (Bereich `verkaeufer`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Eigentümer sehen jederzeit, wie der Verkauf läuft. Nele ist komplett transparent; der Wochenbericht geht freitags 12 Uhr raus, auch wenn sie in Norwegen ist.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Verkäufer-Cockpit | `src/pages/Cockpit.jsx` (ohne Menüpunkt, aus dem Objekt) |
| Wochenbericht | `src/pages/Wochenbericht.jsx`, `src/lib/wochenbericht.js` |
| Preisgespräch | `src/pages/Preisgespraech.jsx` (aus dem Objekt) |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Verkäufer-Cockpit je Objekt | prototyp | S2 | PropStack lesend | Ansicht im Portal; der Eigentümer-Link ist noch nicht echt. |
| Wochenbericht einstellbar, Standard Freitag 12 Uhr | prototyp | S2 | Mailversand über PropStack | Je Objekt: aus, Cockpit-Link, PDF oder WhatsApp-Text; mit Vorschau. |
| Preisgespräch mit Marktdaten | prototyp | S2 |  |  |
| Geschützter Cockpit-Link für Eigentümer | offen | S2 | Echte Konten, Datenhaltung Neon |  |
| Automatischer Versand des Wochenberichts | offen | S2 | Mailversand über PropStack, Automationen als Vercel-Funktion |  |

## Als Nächstes

1. Geschützten Link für Eigentümer bauen (eigene Adresse je Objekt, ablaufend), sobald Neon und Konten stehen.
2. Wochenbericht als geplante Vercel-Funktion über PropStack verschicken (S2).

## Offene Entscheidungen

- Was sieht der Eigentümer im Cockpit (Anfragen, Besichtigungen, Rückmeldungen wörtlich oder zusammengefasst)?

## Risiken und Hinweise

- Rückmeldungen von Interessenten enthalten personenbezogene Daten; im Cockpit nur zusammengefasst zeigen.
