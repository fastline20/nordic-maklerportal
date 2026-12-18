# Bauplan Bereich Arbeit

Gruppe: Internes Portal · Stand: 2026-12-18 · Zähler: 1 echt, 7 prototyp, 0 im Bau, 2 offen

Gespiegelt in `docs/status.json` (Bereich `arbeit`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Der tägliche Arbeitsplatz von Nele: was heute ansteht, was rein kommt und was auf ihre Freigabe wartet. Alles, was nach außen geht, entsteht hier als Entwurf und geht erst nach Neles Klick raus.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Übersicht (Widgets, Begrüßung, Schnellnotiz) | `src/pages/Uebersicht.jsx`, `src/pages/LeadWidgets.jsx`, `src/lib/dashboard.js`, `src/charts.jsx` |
| Wetter vom DWD | `api/wetter.js` (Vercel-Funktion, Bright Sky), Abruf in `src/pages/Uebersicht.jsx` |
| Aufgaben mit Dringlichkeit | `src/pages/Aufgaben.jsx`, `src/lib/aufgaben.js` |
| Anfragen und Antwortuhr | `src/pages/Anfragen.jsx`, `src/pages/AnfrageHinweis.jsx`, `src/lib/anfragen.js`, `src/seedLead.js` |
| Kommunikation | `src/pages/Kommunikation.jsx`, `src/seedKomm.js`, `src/lib/texte.js` |
| Kalender | `src/pages/Kalender.jsx` |
| Freigaben (Entwürfe der Automationen) | `src/pages/Automationen.jsx`, `src/lib/automationen.js`, neuerEntwurf in `src/store.jsx` |
| Textbausteine Du/Sie | `src/pages/Textbausteine.jsx` (ohne Menüpunkt, aus Kommunikation), `src/lib/bausteine.js` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| Übersicht mit Widgets für den Alltag | prototyp | S1 | PropStack lesend | Rechnet alles aus den Daten des Portals, heute Musterdaten. |
| Wetter für Besichtigungstage (DWD) | echt |  |  | Echte DWD-Vorhersage über api/wetter.js, eine Stunde zwischengespeichert. |
| Aufgaben, Dringendes rot und oben | prototyp | S1 | PropStack lesend | Aufgaben liegen im Browser-Speicher. |
| Website-Anfragen mit Antwortuhr | prototyp | S0 | Formular-Anbindung Website | Musteranfragen; Übernahme in Wertermittlung und PropStack ist simuliert. |
| Kommunikation mit Entwürfen je Kontakt | prototyp | S2 | Mailversand über PropStack | Texte über texte.js mit Anrede und Nähe je Kontakt; Versand simuliert. |
| Kalender mit Objekt, Teilnehmern und Vorbereitung | prototyp | S2 | Google-Konto | Termine sind Musterdaten. |
| Freigaben: alle Entwürfe an einem Ort | prototyp | S2 |  | Fassung Du/Sie im Entwurf umschaltbar; nichts geht ungefragt raus. |
| Textbausteine in Sie- und Du-Fassung | prototyp | S2 | PropStack-Bausteine anlegen | Je Anlass zwei Bausteine mit PropStack-Baustein-ID (heute Platzhalter). |
| Mailversand über PropStack-Bausteine | offen | S2 | PropStack-Anbindung, Zweiter API-Schlüssel | PropStack verschickt über die Schnittstelle nur mit Bausteinen (snippet_id). |
| Abgleich mit Google Kalender | offen | S2 | Google-Konto | Geplant alle 5 Minuten; Grundlage auch für Terminbuchung der Website. |

## Als Nächstes

1. Anfragen an die echte Formular-Anbindung der Website hängen (S0), damit die Antwortuhr mit echten Eingängen läuft.
2. Übersicht und Aufgaben auf PropStack lesend umstellen, sobald der zweite API-Schlüssel da ist (S1).
3. Textbausteine in PropStack anlegen (je Anlass Sie und Du) und die echten Baustein-IDs eintragen.

## Offene Entscheidungen

- Welche Entwürfe dürfen nach Neles Einstellung automatisch gehen (z. B. Erinnerung 24 Std. vorher), welche immer mit Freigabe?
- Wo wird die Arbeitszeit-Logik der Antwortuhr festgelegt (ein Werktag, Feiertage Schleswig-Holstein)?

## Risiken und Hinweise

- Die Übersicht grüßt auch in der Mitarbeiterinnen-Ansicht mit „Nele“ (siehe Zur Prüfung).
- Widget „Provisions-Prognose“ rechnet anders als Ziele und Pipeline (siehe Zur Prüfung).
