# Gesamtplan Nordic Maklerportal

Stand: 2026-12-18 · Quelle der Zahlen: `docs/status.json` · Übersichtsseite: `/entwicklung/`

## Programm

**Ziel.** Ein interner Arbeitsplatz für Nele König (Nordic Immobilien, Raum Nortorf, Rendsburg, Kiel, Eckernförde), der ihr den Alltag rund um PropStack abnimmt: Anfragen schnell beantworten, Unterlagen vor Ort vorausgefüllt, Eigentümer automatisch auf dem Laufenden halten, Büro und Steuerunterlagen ohne Doppelarbeit. Dazu die öffentliche Website nordicimmobilien.de als Anfang der Kernstrecke Besucher, Rechner, Anfrage, Termin, Auftrag.

**Leitplanken.**

- **PropStack bleibt führend.** Kontakte, Objekte, Suchprofile und Versand liegen in PropStack. Das Portal liest dort, ergänzt nur, was PropStack nicht kann (Nähe je Kontakt, Du/Sie, Titelbilder, Abgleich mit Begründung), und schreibt über die Schnittstelle zurück.
- **Die Assistentin arbeitet nur intern.** Sie hilft Nele, legt Entwürfe an und fragt vor jeder Änderung nach. Sie schreibt oder spricht nie selbst mit Kunden.
- **Nichts geht ungefragt raus.** Automationen erzeugen Entwürfe unter „Freigaben“. Automatisch geht nur, was Nele ausdrücklich so eingestellt hat.
- **Ehrlicher Status.** Was im Prototyp nicht echt gehen kann, wird sichtbar als Simulation gekennzeichnet.

## Rollen

| Rolle | Wer | Aufgabe |
| --- | --- | --- |
| Entscheidet und nimmt ab | Fast (FASTLINE) | Beauftragung, Prioritäten, Zugänge und Konten, Abnahme je Stufe |
| Programmleitung | Claude | Plan, Bau und Kontrolle: Baupläne, Umsetzung, Tests, Statuspflege |
| Fachliche Freigabe | Nele König (Kundin) | Fachliche Vorgaben, Texte in ihrem Ton, Rundgang und Feedback, Freigabe vor echtem Einsatz |

Rechtliche Texte (Einwilligungen, Maklerauftrag, Vollmacht) gibt zusätzlich die Datenschutz- und Rechtsberatung frei, beauftragt über Fast.

## Bereiche

Jeder Bereich hat einen eigenen Bauplan mit Feature-Tabelle, nächsten Schritten, offenen Entscheidungen und Risiken. Zähler: echt / prototyp / im Bau / offen.

| Gruppe | Bereich | Umfang | echt | prototyp | im Bau | offen |
| --- | --- | --- | --- | --- | --- | --- |
| Internes Portal | [Arbeit](../bereiche/arbeit.md) | Übersicht, Aufgaben, Anfragen, Kommunikation, Kalender, Freigaben, Textbausteine | 1 | 7 | 0 | 2 |
| Internes Portal | [Unterwegs](../bereiche/unterwegs.md) | Besichtigungen, Objektaufnahme, Unterlagen, Übergaben, Fristen und Notar, Unterschriften | 0 | 6 | 0 | 2 |
| Internes Portal | [Bestand](../bereiche/bestand.md) | Kontakte und Parteien, Suchkunden, Objekte, Vorgänge, Dateien | 0 | 5 | 0 | 1 |
| Internes Portal | [Wachstum](../bereiche/wachstum.md) | Akquise-Radar, Empfehlungen, Wiedervorlage Eigentümer, Mitbewerber, Ziele und Pipeline, Erfolg | 0 | 6 | 0 | 1 |
| Internes Portal | [Büro](../bereiche/buero.md) | Rechnungen und DATEV, Kilometerbuch, Datenschutz, Urlaub und Vertretung | 0 | 4 | 0 | 2 |
| Internes Portal | [Werkzeuge](../bereiche/werkzeuge.md) | Wertermittlung, Exposé-Studio, Finanzierung, Wissensbasis, KI-Lösungen | 3 | 5 | 0 | 1 |
| Internes Portal | [Assistentin](../bereiche/assistentin.md) | Chat und Sprache, Rückfrage vor Änderungen, WhatsApp, Cloud-Telefonie, Besichtigungsmodus | 0 | 3 | 0 | 3 |
| Internes Portal | [Plattform](../bereiche/plattform.md) | Login, Ansichten und Rollen, Rundgang und Feedback, PropStack-Anbindung, Datenhaltung, Automationen-Kern, Vercel-Funktionen, PWA | 1 | 6 | 0 | 3 |
| Nach außen | [Website](../bereiche/website.md) | nordicimmobilien.de: Wertrechner, Einwilligung, Standortseiten, Suchauftrag, Termin, Marktbericht | 0 | 8 | 0 | 3 |
| Nach außen | [Verkäufer](../bereiche/verkaeufer.md) | Verkäufer-Cockpit-Link und Wochenbericht für Eigentümer | 0 | 3 | 0 | 2 |
| | **Summe** | | **5** | **53** | **0** | **20** |

Echt sind heute nur die Teile mit echten externen Daten: DWD-Wetter (`api/wetter.js`), OSM-Infrastruktur (`api/poi.js`), Karten von basemap.de, amtliche Werte des Grundstücksmarktberichts (`src/lib/markt.js`) und die Vercel-Funktionen selbst. Alles andere läuft mit Musterdaten im Browser.

## Stufenplan

| Stufe | Inhalt | Zeitraum | Stunden | Kern |
| --- | --- | --- | --- | --- |
| S0 | Website und Kernstrecke | Januar 2027 | 35 | Webflow-Bau, Formular-Anbindung an PropStack über Vercel-Funktion, Einwilligung und Messung, Anfragen mit Antwortuhr, Erfolg mit echten Besuchen |
| S1 | Echte Daten lesend | Februar 2027 | 45 | Zweiter PropStack-Schlüssel, Kontakte, Objekte, Suchprofile und Vorgänge lesend, Neon-Datenbank, echte Konten und Anmeldung |
| S2 | Alltag entlasten | März 2027 | 50 | Mailversand über PropStack-Bausteine (Du/Sie), Google Kalender, Automationen als geplante Funktion, Wochenbericht und Cockpit-Link, Unterlagen als PDF in PropStack |
| Prüfung | Gemeinsame Prüfung | Ende März 2027 | | Abnahme S0 bis S2 durch Fast und Nele, Entscheidung über S3 und S4 |
| S3 | Assistentin und Telefonie | ab April 2027 | 50 | Claude mit Werkzeugen (nur Entwürfe, Rückfrage vor Änderungen), WhatsApp Business, Cloud-Telefonie, Besichtigungsmodus echt |
| S4 | Büro und Fachliches | ab Mai 2027 | 30 | DATEV oder Steuerunterlagen-Schnittstelle, Routendienst fürs Kilometerbuch, Sprengnetter, Wissensbasis, E-Signatur |
| | **Summe** | | **ca. 210** | |

Jedes Feature in `docs/status.json` trägt seine Stufe. Features ohne Stufe sind entweder schon echt oder gehören zum Prototyp selbst (Speicher im Browser, PWA).

## Statuslogik

| Status | Bedeutung |
| --- | --- |
| `echt` | Läuft mit echten Daten oder echten externen Diensten, im Prototyp nutzbar. |
| `prototyp` | Gebaut und klickbar, aber mit Musterdaten oder sichtbar simuliert (Versand, PropStack-Schreiben, Anrufumleitung). |
| `im-bau` | Angefangen, aber noch nicht vollständig. Nur setzen, wenn wirklich Code dafür existiert. |
| `offen` | Geplant, noch nicht gebaut. |

Ein Feature wird erst `echt`, wenn es echte Daten nutzt und, wo nötig, die Freigaben aus „Zur Prüfung“ vorliegen.

## Wo der Status steht

- `docs/status.json`: die eine Quelle für die Übersichtsseite `/entwicklung/` (Organigramm, Bereiche, „Wartet auf Fast“, „Wartet auf Nele“, „Zur Prüfung“, Verlauf, Stufen). Format siehe Schema im Arbeitsauftrag; geprüft von `test/status.test.js`.
- `docs/bereiche/<id>.md`: die Baupläne je Bereich, spiegeln dieselben Features und Status.
- `docs/arbeitsweise.md`: wie Status, Git und die festen Regeln gepflegt werden.

## Termine

- 24.12.2026 bis 01.01.2027: Durchsicht der Arbeitsversion durch Nele über Weihnachten (Rundgang mit Feedback).
- 01.01.2027: Start Paket und Stufe S0 (sofern die Beauftragung bestätigt ist).
- 31.03.2027: gemeinsame Prüfung.
