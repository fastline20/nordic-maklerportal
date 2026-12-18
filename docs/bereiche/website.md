# Bauplan Bereich Website

Gruppe: Nach außen · Stand: 2026-12-18 · Zähler: 0 echt, 8 prototyp, 0 im Bau, 3 offen

Gespiegelt in `docs/status.json` (Bereich `website`). Wer hier etwas ändert, ändert dort dasselbe und trägt es in `verlauf` ein (siehe `docs/arbeitsweise.md`).

## Zweck

Die öffentliche Website ist der Anfang der Kernstrecke: Besucher, Rechner, Anfrage, Termin, Auftrag. Heute ein HTML-Entwurf als Artefakt (https://claude.ai/artifact/QGvGsBeqTvNGPc4NF94vD9), gebaut wird später in Webflow.

## Seiten und Dateien im Code

| Teil | Dateien |
| --- | --- |
| Seiten des HTML-Entwurfs (Pfade im Website-Repo, nicht in diesem Repo) | `index.html`, `verkaufen.html`, `objekte.html`, `objekt.html`, `ueber-nele.html`, `kontakt.html`, `finanzierung.html` |
| Wertrechner mit Sofort-Spanne | `bewertung.html`, `rechner.html`, `js/rechner.js`, `js/richtwerte.js` (gleiche Richtwerte wie `src/lib/markt.js`), `test/richtwerte.test.mjs` |
| Einwilligung, Cookie-Banner, Messung | `js/einwilligung.js` (Consent Mode v2 vorbereitet), Nachladen in `js/site.js` |
| Standortseiten | `immobilienmakler-nortorf.html`, `-rendsburg.html`, `-kiel.html`, `-eckernfoerde.html`, `js/standort.js` |
| Suchauftrag und Termin | `suchauftrag.html`, `js/suchauftrag.js`, `termin.html`, `js/termin.js` |
| Marktbericht | `marktbericht.html` |
| Strukturierte Daten und KI-Lesbarkeit | JSON-LD in 10 Seiten, `data/schema.json`, `llms.txt`, `sitemap.xml`, `robots.txt` |
| Anfrage im Portal | Beispiel `data/anfrage-beispiel.json`; Gegenstück im Portal `src/lib/anfragen.js` |

## Features

| Feature | Status | Stufe | Voraussetzung | Notiz |
| --- | --- | --- | --- | --- |
| HTML-Entwurf aller Seiten | prototyp | S0 |  | Als Artefakt; Festnetznummer noch Platzhalter. |
| Wertrechner mit Sofort-Preisspanne | prototyp | S0 | Fachliche Vorgaben Nele | Rechnet mit amtlichen Richtwerten; Teilraum-Zuordnung und Zustandsfaktoren zur Prüfung. |
| Einwilligung, Cookie-Banner und Messung | prototyp | S0 | Freigabe der Texte durch Rechtsberatung | Consent Mode v2 vorbereitet, Standard verweigert. |
| Standortseiten Nortorf, Rendsburg, Kiel, Eckernförde | prototyp | S0 | Büroanschrift Nortorf |  |
| Suchauftrag hinterlegen | prototyp | S0 | Formular-Anbindung Website | Speichern simuliert; später Suchkunde mit Suchprofil in PropStack. |
| Termin online buchen | prototyp | S0 | Google-Konto | Freie Zeiten simuliert; später Free/Busy aus Google Kalender. |
| Marktbericht für die Region | prototyp | S0 |  | Zahlen aus dem GMB 2024. |
| Strukturierte Daten, llms.txt, Sitemap | prototyp | S0 | Domain bestätigen, Büroanschrift Nortorf |  |
| Formular-Anbindung an PropStack über Vercel-Funktion | offen | S0 | Zweiter API-Schlüssel, Freigabe der Texte durch Rechtsberatung | Geplant als /api/anfrage mit Bestätigungslink (Double-Opt-in). |
| Bau in Webflow und Livegang auf nordicimmobilien.de | offen | S0 | Domain bestätigen, Festnetznummer, Echte Fotos |  |
| Google-Unternehmensprofil verifiziert | offen | S0 | Büroanschrift Nortorf | Erste Verifizierung fehlgeschlagen. |

## Als Nächstes

1. Festnetznummer und Büroanschrift eintragen, dann Bau in Webflow nach Freigabe des Entwurfs (S0, Januar 2027).
2. Vercel-Funktion /api/anfrage bauen: Kontakt und Notiz in PropStack, Aufgabe für Nele, Bestätigungslink.
3. Einwilligungs- und Cookie-Texte rechtlich freigeben lassen, dann Messung scharf schalten.

## Offene Entscheidungen

- Domain nordicimmobilien.de bestätigen.
- Welche Statistik (Google Analytics mit Consent Mode oder eine cookielose Lösung)?

## Risiken und Hinweise

- Ohne verifiziertes Google-Profil fehlt der wichtigste lokale Kanal.
- KI-Bilder auf der Website wirken unecht; vor Livegang echte Fotos.
