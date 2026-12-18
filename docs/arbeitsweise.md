# Arbeitsweise

Wie am Nordic Maklerportal gearbeitet und der Stand gepflegt wird. Gilt für jede Änderung, egal ob klein oder groß.

## Status pflegen

Bei jeder Änderung, die ein Feature betrifft:

1. **`docs/status.json` anpassen.** Status (`echt`, `prototyp`, `im-bau`, `offen`), Stufe, Voraussetzungen und Notiz des Features. Neue Features bekommen eine id mit dem Bereich als Vorsilbe (z. B. `arbeit-mailversand`). Zähler werden nicht gepflegt, die Übersichtsseite rechnet sie aus `features`.
2. **Bauplan des Bereichs anpassen** (`docs/bereiche/<id>.md`): dieselbe Zeile in der Feature-Tabelle, die Zählerzeile oben, bei Bedarf „Als Nächstes“, offene Entscheidungen und Risiken. Bauplan und `status.json` zeigen immer dasselbe.
3. **Eintrag in `verlauf`** ganz oben (neueste zuerst): Datum und ein Satz, was sich geändert hat.
4. **„Wartet auf“ und „Zur Prüfung“ nachziehen:** Erledigtes entfernen, neue offene Punkte mit Rolle (`fast` oder `nele`), Frist, Marke und Dringlichkeit eintragen. Nur ein Punkt darf `kritisch` sein, wenn es wirklich um Schaden geht.
5. **`stand`** auf die aktuelle Ortszeit setzen, bei Bedarf `fokus` und `hinweise` (Branch, Commit, Live-Adresse).

Regeln für die Datei: gültiges JSON ohne Kommentare, Texte Deutsch, sachlich und kurz, keine Gedankenstriche als Satzzeichen, Datum als `YYYY-MM-DD`. `npm test` prüft mit `test/status.test.js`, dass die Datei lesbar ist, jeder Bereich einen Bauplan hat, nur erlaubte Status vorkommen und jede Zeile in „Wartet auf“ einer Rolle gehört.

Status ehrlich setzen: `echt` nur, wenn echte Daten oder Dienste dahinterstehen. Simuliertes bleibt `prototyp`, auch wenn es gut aussieht.

## Git

- Gearbeitet wird auf einem Arbeitsbranch (heute `claude/project-thread-apt9ip`; parallele Arbeiten in eigenen Worktrees und Branches, danach Zusammenführung).
- Laut Fast besteht kein Zwang zu Pull Requests. Ob und wann nach `main` zusammengeführt wird, entscheidet Fast.
- **Vor jedem Commit:** `npm test` und `npm run build` müssen grün sein.
- Kleine, sinnvolle Commits mit deutschen Commit-Messages. Am Ende jeder Message die vereinbarten Trailer (Co-Authored-By und Claude-Session).
- Ausgerollt wird nur auf ausdrückliche Freigabe von Fast.

## Feste Regeln im Code

- **Texte:** alle Texte Deutsch, persönlich, wie von Nele geschrieben. Keine Gender-Klammern, keine Antwortcodes („1 = komme“), keine Skalen in Texten nach außen. Alle ausgehenden Texte laufen über `src/lib/texte.js` (Anrede Du/Sie, Nähe je Kontakt).
- **Entwürfe unter Freigaben:** Automationen erzeugen nur Entwürfe (`neuerEntwurf` in `src/store.jsx`). Nichts geht ungefragt raus.
- **Keine Knöpfe ohne Funktion.** Was im Prototyp nicht echt gehen kann (PropStack-Schreiben, Mailversand, WhatsApp), wird sichtbar simuliert und als „Simulation“ gekennzeichnet.
- **Dringendes rot und oben** (`src/lib/aufgaben.js`).
- **Look:** Nordic-CI (Petrol #3FABB5 / #1F6F78, Nacht #0E1F22, Champagner #A88B5B, Papier #FAF8F4, Sand #EDE6DA, Poppins), Bausteine aus `src/ui.jsx` und `src/styles.css`.
- **Daten:** neue Felder brauchen eine Migration für alte Speicherstände (`src/seedExtras.js`). Keine echten Kundendaten in den Prototyp.
- **Logik testbar:** reine Logik in `src/lib/<thema>.js`, Tests in `test/<thema>.test.js`.
- **Parallel arbeiten:** bevorzugt neue Dateien; in gemeinsam genutzten Dateien (`App.jsx`, `store.jsx`, `seed.js`, `seedExtras.js`, `styles.css`, `Uebersicht.jsx`) nur kleine, abgegrenzte Ergänzungen.
