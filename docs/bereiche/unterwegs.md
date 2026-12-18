# Bauplan Bereich Unterwegs

Gruppe: Internes Portal · Stand: 2026-12-18 · Zähler: 0 echt, 6 prototyp, 0 im Bau, 2 offen

Gespiegelt in `docs/status.json` (Bereich `unterwegs`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Alles, was Nele mit Tablet oder Handy vor Ort braucht. Sie füllt heute Übergabeprotokoll, Vollmacht und Maklerauftrag von Hand aus; das Portal füllt vor und führt Schritt für Schritt durch.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Besichtigungen | `src/pages/Besichtigung.jsx` (Spracheingabe über den Browser) |
| Objektaufnahme (geführter Ablauf) | `src/pages/Aufnahme.jsx`, `src/lib/aufnahme.js` |
| Unterlagen vorausgefüllt | `src/pages/Unterlagen.jsx`, `src/lib/unterlagen.js` |
| Übergaben | `src/pages/Uebergabe.jsx` |
| Fristen und Notar | `src/pages/Abschluss.jsx`, Fristenwächter in `src/lib/nachfassen.js` und `src/lib/extras.js` |
| Unterschriften | `src/pages/Signatur.jsx` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Besichtigungen mit Notizen und Teilnehmerübernahme | prototyp | S2 | PropStack-Anbindung | Teilnehmer werden als Interessenten übernommen (im Browser-Speicher). |
| Objektaufnahme vor Ort, geführt fürs Tablet | prototyp | S2 | PropStack schreibend | Zwischenstand wird laufend gespeichert; am Ende entstehen Objekt und Standardaufgaben. |
| Maklerauftrag, Vollmacht, Übergabeprotokoll vorausgefüllt | prototyp | S2 | Rechtliche Prüfung der Mustertexte, Eigener Provisionssatz | Fehlende Angaben werden markiert und abgefragt. |
| Übergaben mit Zählerständen und Schlüsseln | prototyp | S2 |  | Musterdaten. |
| Fristen und Notar mit Nachhak-Text | prototyp | S2 | Mailversand über PropStack | Fristenwächter erzeugt Aufgaben und Entwürfe an die zuständige Stelle. |
| Unterschrift auf dem Tablet | prototyp | S2 |  | Einfache Unterschrift im Browser, keine qualifizierte Signatur. |
| Fertige Unterlagen als PDF in PropStack ablegen | offen | S2 | PropStack schreibend |  |
| Rechtssichere elektronische Signatur über einen Anbieter | offen | S4 | Anbieterwahl, Rechtliche Prüfung | Für Maklerauftrag und Vollmacht klären, welche Form reicht. |

## Als Nächstes

1. Mustertexte Maklerauftrag, Vollmacht und Übergabeprotokoll rechtlich prüfen lassen (Voraussetzung für echten Einsatz).
2. Neles eigenen Provisionssatz in den Firmendaten hinterlegen.
3. Ablage der fertigen PDFs in PropStack bauen, sobald schreibender Zugriff steht (S2).

## Offene Entscheidungen

- Welche Unterschriftsform reicht für Maklerauftrag und Vollmacht (einfach auf dem Tablet oder über einen Signaturanbieter)?
- Papier nur für ältere Kunden: soll das Portal dafür eine Druckfassung mit Leerfeldern anbieten?

## Risiken und Hinweise

- Unterlagen dürfen erst nach rechtlicher Prüfung mit echten Kunden genutzt werden.
- Offline vor Ort: heute hält nur der Browser-Speicher den Stand; mit echter Datenhaltung braucht es einen Abgleich nach Funkloch.
